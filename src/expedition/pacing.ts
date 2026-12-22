// The pacing of a trip (pure; host state): one place that decides when the next group may come at the mech, so fights
// arrive as waves with room to strip, loot and repair between them. Before it, every source ran its own clock: roaming
// packs, raids, war band columns and bandit lances all heard the same gunfire and landed in the same half minute
// (headless runs 2026-12-22: three war bands, a three-mech raid and a robot pack inside 50 s, after a quiet minute).
//
// - load: how much is on the mech now, in points (a scrapper 1, a vehicle 5, a mech 40). The glue measures it.
// - Groups hunting the mech ask admit(id, points) when they are about to close. One is let in if it fits under the room
//   (paceRoom, more with danger), or by itself when little is going on however big it is, and never two in one breath
//   (paceGap). The rest hold off at a distance, following, their dust in sight.
// - A fight that got heavy ends in a breather (longer after a heavier one, shorter deep out) in which nobody is let in.
// - Too long with nothing on the mech (paceQuiet): bored() says so once, and the glue sends the nearest pack.
// - Nobody waits for ever: after paceHoldMax of refusals the next one asking comes in, so leaving one robot alive
//   doesn't switch the desert off.
// Things the player brought on himself skip all this: camps he walks into, salvage heat, the pad's beacon, fortresses.
import type { Param } from "../core/tweaks";
import { scaled } from "./depth";

export const PACE_DEFAULTS = {
  paceOn: 1,
  paceRoom: 60,
  paceRoomFar: 2.2,
  paceGap: 12,
  paceStart: 20,
  paceHeavy: 30,
  paceBreather: 12,
  paceBreatherBig: 28,
  paceBreatherFar: 0.5,
  paceHoldMax: 75,
  paceQuiet: 50,
  paceStandoff: 60,
  paceNear: 130,
};
export type PaceValues = typeof PACE_DEFAULTS;
export const PACE_GROUP = "Pacing of fights";
const G = PACE_GROUP;
export const PACE_PARAMS: Param[] = [
  { key: "paceOn", label: "Fights come in waves (0/1)", min: 0, max: 1, step: 1, group: G, tip: "0: every pack, raid, war band and lance comes on its own clock, as before 2026-12-22" },
  { key: "paceRoom", label: "Room for enemies at once (points)", min: 10, max: 400, step: 5, group: G, tip: "A scrapper counts 1, a cutter 3, an excavator 10, a vehicle 5, a mech 40. Another group joins the fight only if it fits; one bigger than the room comes by itself" },
  { key: "paceRoomFar", label: "Room × at full depth", min: 1, max: 6, step: 0.1, group: G },
  { key: "paceGap", label: "Least time between groups (s)", min: 0, max: 60, step: 1, group: G, tip: "Shorter deep out" },
  { key: "paceStart", label: "Nobody comes for (s after the drop)", min: 0, max: 120, step: 1, group: G },
  { key: "paceHeavy", label: "A heavy fight from (points)", min: 5, max: 200, step: 5, group: G, tip: "A fight that reached this earns a breather when it is over" },
  { key: "paceBreather", label: "Breather after a heavy fight (s)", min: 0, max: 90, step: 1, group: G },
  { key: "paceBreatherBig", label: "Breather after a full one (s)", min: 0, max: 120, step: 1, group: G, tip: "After a fight that filled the room" },
  { key: "paceBreatherFar", label: "Breather × at full depth", min: 0, max: 2, step: 0.05, group: G },
  { key: "paceHoldMax", label: "Groups hold off at most (s)", min: 10, max: 300, step: 5, group: G, tip: "Past this the next one comes in whatever else is going on" },
  { key: "paceQuiet", label: "Longest quiet (s)", min: 0, max: 300, step: 5, group: G, tip: "Nothing near for this long out past the convoy's guns: the nearest pack is sent. Shorter deep out. 0: never" },
  { key: "paceStandoff", label: "Groups hold off this far past their range (m)", min: 10, max: 200, step: 5, group: G },
  { key: "paceNear", label: "Counts as on you within (m)", min: 40, max: 300, step: 5, group: G },
];

/** Asks whether a group of this many points may close with the mech now. */
export type Gate = (id: string, points: number) => boolean;
/** Points a group is worth before it is on the field. */
export const POINTS = { small: 1, mid: 3, big: 10, vehicle: 5, mech: 40 } as const;

/** A group that isn't let in comes in anyway this close (share of its range): the mech walked into it. */
export const WALKED_IN = 0.65;

export type PaceEvent = { type: "clear"; peak: number; lasted: number; breather: number };

export class Pacing {
  /** Points on the mech now (the glue's measure). */
  load = 0;
  /** The present fight's heaviest moment and how long it has lasted (s); 0 when there is none. */
  peak = 0;
  fightFor = 0;
  /** Seconds of breather left. */
  breather = 0;
  quiet = 0;
  events: PaceEvent[] = [];
  private danger = 0;
  private gap = 0;
  private held = 0;
  private asked = false;
  private lull = 0;
  /** Let in and still on their way: points and seconds left to turn up. */
  private coming = new Map<string, { points: number; t: number }>();
  constructor(public v: PaceValues) {}

  reset() {
    this.load = this.peak = this.fightFor = this.breather = this.quiet = this.gap = this.held = this.lull = 0;
    this.asked = false; this.coming.clear(); this.events.length = 0;
  }

  get room() { return this.v.paceRoom * scaled(this.v.paceRoomFar, this.danger); }
  /** Points let in that haven't arrived. */
  get due() { let n = 0; for (const c of this.coming.values()) n += c.points; return n; }

  /** One tick: what is on the mech now, how dangerous it is here, whether it is out past the convoy's guns. */
  update(dt: number, load: number, danger: number, out: boolean) {
    const v = this.v;
    this.load = load; this.danger = Math.max(0, danger);
    if (!out) { if (this.fightFor || this.breather || this.quiet || this.coming.size) { const e = this.events; this.reset(); this.events = e; } this.gap = v.paceStart; return; }
    this.gap = Math.max(0, this.gap - dt);
    this.breather = Math.max(0, this.breather - dt);
    for (const [id, c] of this.coming) if ((c.t -= dt) <= 0) this.coming.delete(id);
    this.held = this.asked ? this.held + dt : 0;
    this.asked = false;
    // A fight: from the first few points until it has been down to a remnant for 2 s.
    this.quiet = load < 2 && !this.coming.size ? this.quiet + dt : 0;
    if (load >= 4 || this.fightFor > 0) {
      this.fightFor += dt;
      this.peak = Math.max(this.peak, load);
      this.lull = load < Math.max(2, this.peak * 0.1) ? this.lull + dt : 0;
      if (this.lull > 2) {
        const heavy = this.peak >= v.paceHeavy, k = Math.min(1, (this.peak - v.paceHeavy) / Math.max(1, this.room - v.paceHeavy));
        if (heavy) {
          this.breather = (v.paceBreather + (v.paceBreatherBig - v.paceBreather) * k) * Math.max(0, scaled(v.paceBreatherFar, Math.min(1, this.danger)));
          this.events.push({ type: "clear", peak: this.peak, lasted: this.fightFor - this.lull, breather: this.breather });
        }
        this.peak = this.fightFor = this.lull = 0;
      }
    }
  }

  /** May this group close now? Once let in, always yes until it has arrived. */
  readonly admit: Gate = (id, points) => {
    const v = this.v;
    if (v.paceOn <= 0 || this.coming.has(id)) return true;
    this.asked = true;
    if (this.held < v.paceHoldMax) {
      if (this.breather > 0 || this.gap > 0) return false;
      const on = this.load + this.due;
      if (on > this.room * 0.2 && on + points > this.room) return false;
    }
    this.coming.set(id, { points, t: 40 });
    this.gap = v.paceGap / (1 + this.danger);
    this.held = 0;
    return true;
  };

  /** A group let in is on the field: it counts in the load from here (it takes a moment to be near). */
  arrived(id: string) { const c = this.coming.get(id); if (c) c.t = Math.min(c.t, 8); }

  /** True once each time it has been quiet too long. */
  bored(): boolean {
    const v = this.v;
    if (v.paceOn <= 0 || v.paceQuiet <= 0 || this.quiet < v.paceQuiet / (1 + 0.5 * this.danger) || this.breather > 0) return false;
    this.quiet = 0;
    return true;
  }

  get line() {
    return `pacing: ${Math.round(this.load)} of ${Math.round(this.room)} points on you${this.due ? ` (+${Math.round(this.due)} coming)` : ""}${this.breather > 0 ? `, breather ${this.breather.toFixed(0)} s` : ""}${this.held > 0 ? `, groups held ${this.held.toFixed(0)} s` : ""}`;
  }
}
