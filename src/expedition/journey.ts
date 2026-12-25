// The convoy's journey (2026-12-25, "goal and growth"): the biome regions (src/world/biomes.ts) are somewhere for the
// convoy to head for. It starts in the desert; each new region the convoy's head rolls into is the next stage, and
// every stage plays deeper (`journeyMetres` of depth added to danger, enemy levels and loot levels everywhere, by
// the convoy too), so later regions pay better and hit harder, and the passive tree is how you keep up. Ahead, the
// next region along the planned route and how far it is (the HUD and the radar's note). Survey pays for setting foot
// in a region first (src/progression/survey.ts), so scouting across a border before the convoy gets there pays.
// Pure: positions in, stage and events out. Ownership: host (the convoy's journey).
import type { Param } from "../core/tweaks";
import { BIOME_NAMES, type BiomeMap, type BiomeRegion } from "../world/biomes";

export const JOURNEY_GROUP = "Journey";
export const JOURNEY_DEFAULTS = {
  journeyMetres: 300,
  journeyScan: 9000,
  journeyScanStep: 150,
  journeyEnter: 400,
};
export type JourneyValues = typeof JOURNEY_DEFAULTS;
export const JOURNEY_PARAMS: Param[] = [
  { key: "journeyMetres", label: "Each stage plays deeper by (m)", min: 0, max: 1500, step: 10, group: JOURNEY_GROUP, tip: "Every region the convoy reaches after the first adds this much depth to danger, enemy levels and loot levels everywhere (150 m is about one item level)" },
  { key: "journeyScan", label: "Look ahead along the route (m)", min: 500, max: 20000, step: 100, group: JOURNEY_GROUP, tip: "How far ahead the next region is looked for" },
  { key: "journeyScanStep", label: "Look-ahead step (m)", min: 25, max: 1000, step: 25, group: JOURNEY_GROUP },
  { key: "journeyEnter", label: "Counts as reached after (m)", min: 0, max: 3000, step: 50, group: JOURNEY_GROUP, tip: "The convoy must roll this far into a region before it counts (a corner clipped on the way doesn't)" },
];

export interface RouteAhead { s: number; ahead(s: number, out?: { x: number; z: number; heading: number }): { x: number; z: number; heading: number } }
export type JourneyEvent = { type: "entered"; region: BiomeRegion; stage: number; best: boolean };

export const biomeName = (r: BiomeRegion) => BIOME_NAMES[r.kind] ?? "desert";

export class Journey {
  /** 1 in the first region; one more for each new region the convoy enters. */
  stage = 1;
  /** The furthest stage ever reached (saved by the glue). */
  best = 1;
  here: BiomeRegion | null = null;
  /** The next region along the route, and metres to it (null: none within journeyScan). */
  next: { region: BiomeRegion; dist: number } | null = null;
  readonly events: JourneyEvent[] = [];
  private seen = new Set<string>();
  /** A region the head is in but hasn't gone journeyEnter metres into yet, and where it came in. */
  private cand: { id: string; s: number } | null = null;
  private t = 0;
  private p = { x: 0, z: 0, heading: 0 };

  constructor(public v: JourneyValues, private map: () => BiomeMap | null) {}

  /** Depth every place gains at this stage. */
  get metres() { return (this.stage - 1) * this.v.journeyMetres; }

  /** Start over (the convoy back at the start). */
  reset() { this.stage = 1; this.here = null; this.next = null; this.seen.clear(); this.t = 0; this.cand = null; }

  /** Once a tick; looks at 1 Hz. */
  update(dt: number, route: RouteAhead) {
    const map = this.map();
    if (!map) { this.here = null; this.next = null; return; }
    if ((this.t -= dt) > 0 && this.here) return;
    this.t = 1;
    const head = route.ahead(route.s, this.p);
    const r = map.regionAt(head.x, head.z);
    // A new region counts once the head is journeyEnter metres in (the first one at once).
    if (this.here && r.id !== this.here.id) {
      if (!this.cand || this.cand.id !== r.id) this.cand = { id: r.id, s: route.s };
      if (route.s - this.cand.s < this.v.journeyEnter) { this.scan(map, route, this.here); return; }
    }
    this.cand = null;
    if (!this.here || r.id !== this.here.id) {
      if (!this.seen.has(r.id)) {
        const first = this.seen.size === 0;
        this.seen.add(r.id);
        if (!first) {
          this.stage++;
          const best = this.stage > this.best;
          if (best) this.best = this.stage;
          this.events.push({ type: "entered", region: r, stage: this.stage, best });
        }
      }
      this.here = r;
    }
    this.scan(map, route, r);
  }

  /** The next region along the route that the convoy will be journeyEnter metres into (corners clipped skipped). */
  private scan(map: BiomeMap, route: RouteAhead, here: BiomeRegion) {
    this.next = null;
    const step = Math.max(10, this.v.journeyScanStep), need = this.v.journeyEnter;
    let run: { region: BiomeRegion; d: number } | null = null;
    for (let d = step; d <= this.v.journeyScan + need; d += step) {
      const q = route.ahead(route.s + d, this.p);
      const n = map.regionAt(q.x, q.z);
      if (n.id === here.id || this.seen.has(n.id)) { run = null; continue; }
      if (!run || run.region.id !== n.id) run = { region: n, d };
      if (d - run.d >= need) { this.next = { region: run.region, dist: run.d }; return; }
    }
  }

  /** "the Ochre Sea (desert), stage 2 · next: the Grey Steps (rocky) in 3.4 km". */
  line(): string {
    if (!this.here) return "";
    const n = this.next;
    return `${this.here.name} (${biomeName(this.here)}), stage ${this.stage}${this.best > this.stage ? ` (best ${this.best})` : ""}` +
      (n ? ` · next: ${n.region.name} (${biomeName(n.region)}) in ${(n.dist / 1000).toFixed(1)} km` : "");
  }
}
