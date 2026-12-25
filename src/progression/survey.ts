// Survey (docs/proposal-progression.md, Keith 2026-10-28: a separate progression currency "earned by exploring",
// never scrap; name open, default Survey): what the passive tree is bought with. Earned out on the sand by
//   - new ground: every `surveyCell` square first walked into, worth more the deeper its ring;
//   - the deepest ring reached in a run (once a run per ring);
//   - a POI's first strip (by its size);
//   - a new biome region first set foot in (biomeRegion in the glue; once ever).
// Like scrap, a run's survey is at risk: banked when the crane (or a pad's quadcopter) has the mech, lost with a
// recall, a wreck or a dead pilot; the ground it came from isn't marked surveyed until it's banked, so a lost run can
// be walked again. Pure: the glue feeds positions, depths and finds. Ownership: the player's own (saved with the bay).
import type { Param } from "../core/tweaks";

export const SURVEY_GROUP = "Survey: earning";
export const SURVEY_DEFAULTS = {
  surveyCell: 200,
  surveyNear: 1, surveyOut: 2, surveyDeep: 4, surveyFar: 7,
  surveyRingOut: 5, surveyRingDeep: 15, surveyRingFar: 40,
  surveyPoiSmall: 3, surveyPoiMid: 10, surveyPoiBig: 30,
  surveyBiome: 60,
};
export type SurveyValues = typeof SURVEY_DEFAULTS;
const G = SURVEY_GROUP;
export const SURVEY_PARAMS: Param[] = [
  { key: "surveyCell", label: "Ground square (m)", min: 50, max: 1000, step: 10, group: G, tip: "New ground pays once per square this wide, the first time you walk into it" },
  { key: "surveyNear", label: "New ground, Near ring", min: 0, max: 20, step: 0.5, group: G },
  { key: "surveyOut", label: "New ground, Out ring", min: 0, max: 20, step: 0.5, group: G },
  { key: "surveyDeep", label: "New ground, Deep ring", min: 0, max: 40, step: 0.5, group: G },
  { key: "surveyFar", label: "New ground, Far ring", min: 0, max: 60, step: 0.5, group: G },
  { key: "surveyRingOut", label: "First into Out this run", min: 0, max: 100, step: 1, group: G },
  { key: "surveyRingDeep", label: "First into Deep this run", min: 0, max: 200, step: 1, group: G },
  { key: "surveyRingFar", label: "First into Far this run", min: 0, max: 400, step: 1, group: G },
  { key: "surveyPoiSmall", label: "POI first stripped, small", min: 0, max: 100, step: 1, group: G, tip: "Tiers 1-2" },
  { key: "surveyPoiMid", label: "POI first stripped, tier 3", min: 0, max: 200, step: 1, group: G },
  { key: "surveyPoiBig", label: "POI first stripped, fortress or hub", min: 0, max: 400, step: 1, group: G },
  { key: "surveyBiome", label: "New biome region reached", min: 0, max: 500, step: 5, group: G },
];

export type SurveyEvent = { type: "gain"; amount: number; why: string } | { type: "banked"; amount: number } | { type: "lost"; amount: number };

/** Rings by index: 0 Near, 1 Out, 2 Deep, 3 Far (src/expedition/depth.ts ringOf). */
export const RING_NAMES = ["Near", "Out", "Deep", "Far"] as const;
const MAX_KEPT = 60000;

export class Survey {
  /** Banked survey, to spend on the tree. */
  banked = 0;
  /** Earned this run, at risk until banked. */
  pending = 0;
  /** × every gain (the tree's survey nodes). */
  gainMul = 1;
  readonly events: SurveyEvent[] = [];
  /** Banked ground squares, first-stripped POIs and reached biome regions (saved). */
  private cells = new Set<string>();
  private pois = new Set<string>();
  private regions = new Set<string>();
  // This run's, not yet banked.
  private runCells = new Set<string>();
  private runPois = new Set<string>();
  private runRegions = new Set<string>();
  private runRing = 0;
  private out = false;

  constructor(public v: SurveyValues) {}

  get cellCount() { return this.cells.size; }

  private gain(base: number, why: string) {
    const n = base * this.gainMul;
    if (n <= 0) return;
    this.pending += n;
    this.events.push({ type: "gain", amount: n, why });
  }

  /** Once a tick while out on the sand (the mech or the pilot on foot). `ring` 0..3. */
  step(x: number, z: number, ring: number) {
    if (!this.out) { this.out = true; this.runRing = 0; }
    const c = this.v.surveyCell, key = `${Math.floor(x / c)},${Math.floor(z / c)}`;
    if (!this.cells.has(key) && !this.runCells.has(key)) {
      this.runCells.add(key);
      const v = this.v;
      this.gain([v.surveyNear, v.surveyOut, v.surveyDeep, v.surveyFar][Math.max(0, Math.min(3, ring))], "new ground");
    }
    while (ring > this.runRing) {
      this.runRing++;
      const v = this.v;
      this.gain([0, v.surveyRingOut, v.surveyRingDeep, v.surveyRingFar][Math.min(3, this.runRing)], `first into ${RING_NAMES[Math.min(3, this.runRing)]}`);
    }
  }

  /** A POI's spot stripped. `level` 0: tiers 1-2, 1: tier 3, 2: fortresses and hubs (the POI id's first field). */
  poi(id: string, level: number) {
    if (!this.out || this.pois.has(id) || this.runPois.has(id)) return;
    this.runPois.add(id);
    const v = this.v;
    this.gain([v.surveyPoiSmall, v.surveyPoiMid, v.surveyPoiBig][Math.max(0, Math.min(2, level))], "new site stripped");
  }

  /** Set foot in a biome region (its stable id). */
  region(id: string, name: string) {
    if (!this.out || this.regions.has(id) || this.runRegions.has(id)) return;
    this.runRegions.add(id);
    this.gain(this.v.surveyBiome, `reached the ${name}`);
  }
  hasRegion(id: string) { return this.regions.has(id) || this.runRegions.has(id); }

  /** The run is over: banked (crane, pad) or lost (recall, wreck, dead pilot). */
  settle(banked: boolean) {
    if (!this.out) return;
    this.out = false;
    const n = Math.floor(this.pending);
    if (banked) {
      this.banked += n;
      for (const k of this.runCells) this.cells.add(k);
      for (const k of this.runPois) this.pois.add(k);
      for (const k of this.runRegions) this.regions.add(k);
      if (this.cells.size > MAX_KEPT) this.cells = new Set([...this.cells].slice(-MAX_KEPT));
      this.events.push({ type: "banked", amount: n });
    } else if (n > 0) this.events.push({ type: "lost", amount: n });
    this.pending = 0;
    this.runCells.clear(); this.runPois.clear(); this.runRegions.clear();
  }

  /** Forget the ground (a new world: Restart with another seed). */
  forgetGround() { this.cells.clear(); this.pois.clear(); this.regions.clear(); }

  toJson() { return { banked: this.banked, cells: [...this.cells], pois: [...this.pois], regions: [...this.regions] }; }
  load(raw: unknown) {
    const r = raw as { banked?: unknown; cells?: unknown; pois?: unknown; regions?: unknown } | null;
    this.banked = 0; this.cells.clear(); this.pois.clear(); this.regions.clear();
    if (!r || typeof r !== "object") return;
    if (typeof r.banked === "number" && r.banked > 0) this.banked = Math.floor(r.banked);
    const strs = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : []);
    for (const k of strs(r.cells)) this.cells.add(k);
    for (const k of strs(r.pois)) this.pois.add(k);
    for (const k of strs(r.regions)) this.regions.add(k);
  }
}
