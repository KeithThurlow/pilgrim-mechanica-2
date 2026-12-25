// The convoy's journey through the biome regions (src/expedition/journey.ts), headless, on the game's values: the
// convoy starts in the desert, rolls into new regions along its route (each one a stage, never counted twice), the
// next region is seen ahead before the convoy gets there, and the road the convoy lays stays drivable in every biome
// (no step on the road's centre line steeper than the plough can climb). Prints where the stages fall.
import { DuneField, TERRAIN_DEFAULTS } from "../src/world/terrain";
import { ConvoyRoute, ROUTE_DEFAULTS } from "../src/convoy/route";
import { BIOME_DEFAULTS, BIOME_NAMES } from "../src/world/biomes";
import { ROCK_DEFAULTS } from "../src/world/rock";
import { SHALLOWS_DEFAULTS } from "../src/world/shallows";
import { Journey, JOURNEY_DEFAULTS } from "../src/expedition/journey";

const fails: string[] = [];
const must = (ok: boolean, what: string) => { if (!ok) fails.push(what); };
const V = { ...TERRAIN_DEFAULTS, ...ROUTE_DEFAULTS, ...BIOME_DEFAULTS, ...ROCK_DEFAULTS, ...SHALLOWS_DEFAULTS, ...JOURNEY_DEFAULTS, biomeStartDesert: 1 };
const field = new DuneField(V);
const route = new ConvoyRoute(V, 0, 0);
field.modifier = route;
route.ground = field;
const j = new Journey(V, () => field.biomes);
must(field.biomes!.regionAt(0, 0).kind === 0, "the start region is desert");

const KM = Number(process.env.JOURNEY_KM ?? 30);
const stages: string[] = [];
let foreseen = -1, worstSlope = 0, worstAt = "", kinds = new Set<number>();
const dt = 1;
let prevStage = 1;
for (let t = 0; route.s < KM * 1000; t += dt) {
  route.s += V.convoySpeed * dt * 40; // fast forward: 40× the convoy's speed, laid as it goes
  route.update(0);
  j.update(1.01, route);
  if (j.next && foreseen < 0) foreseen = j.next.dist;
  if (j.stage !== prevStage) {
    must(j.stage === prevStage + 1, "stages go up one at a time");
    stages.push(`${(route.s / 1000).toFixed(1)} km: stage ${j.stage}, ${j.here!.name} (${BIOME_NAMES[j.here!.kind]})`);
    prevStage = j.stage;
  }
  if (j.here) kinds.add(j.here.kind);
  // The road's centre line just behind the blade: the slope over one route step.
  const s = route.s - 20, a = route.pointAt(s), b = route.pointAt(s + 8);
  const slope = Math.abs(field.height(b.x, b.z) - field.height(a.x, a.z)) / 8;
  if (slope > worstSlope) { worstSlope = slope; worstAt = `${(s / 1000).toFixed(2)} km in ${BIOME_NAMES[field.biomes!.regionAt(a.x, a.z).kind]}`; }
}
must(j.stage >= 3, `at least two new regions in ${KM} km (stage ${j.stage})`);
must(foreseen > 0, "the next region is seen ahead");
const deg = (Math.atan(worstSlope) * 180) / Math.PI;
must(deg < 20, `the road stays drivable (steepest ${deg.toFixed(1)} deg at ${worstAt})`);
const verbose = process.argv.includes("--verbose");
if (verbose || fails.length) console.log(`journey over ${KM} km: ${stages.join(" · ")}; biomes seen ${[...kinds].map((k) => BIOME_NAMES[k]).join(", ")}; steepest road ${deg.toFixed(1)} deg (${worstAt})`);
if (fails.length) { console.error("journey-check FAILED:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("journey-check ok");
