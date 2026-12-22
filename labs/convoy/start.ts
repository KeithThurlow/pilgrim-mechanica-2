// Where a page load puts you: the game's start flags (?out, ?siege, ?fortress=200...; docs/lab-flags.md). Each start is one
// entry in STARTS, run in order on a convoy that has just been put down with the mech beside it. A new start flag is a
// new entry here and a line in docs/lab-flags.md; field: true says that it leaves the mech out on the sand.
import { QUEST_FLAGS } from "../../src/quests/questLoop";
import type { Lair } from "../../src/quests/hvt";
import { MechUnit } from "../../src/game/mechUnit";
import { ConvoyRoute } from "../../src/convoy/route";
import { Convoy } from "../../src/convoy/platform";
import { Crane } from "../../src/convoy/crane";
import { CraneCarry } from "../../src/convoy/carry";
import { Airlift } from "../../src/convoy/airlift";
import { deckLayout } from "../../src/convoy/deck";
import { ExpeditionLoop } from "../../src/expedition/loop";
import { ConvoyWalkways, platformFrame, deckPlane } from "../../src/convoy/walkways";
import { OnFoot } from "../../src/pilot/onFoot";
import { rollLoot } from "../../src/items/generate";
import { itemName } from "../../src/expedition/drops";
import type { ConvoyValues } from "./values";
export interface StartWorld {
  V: ConvoyValues; params: URLSearchParams; loop: ExpeditionLoop; route: ConvoyRoute; convoy: Convoy; carry: CraneCarry; cranes: Crane[];
  airlift: Airlift; player: MechUnit; foot: OnFoot; ways: ConvoyWalkways;
  /** The page drops items (?drop=rarity). */
  drops: boolean;
}
interface Start {
  flags: string[];
  /** Out on the sand: ?onfoot stands beside the mech there, and there is a little scrap at risk (scrap: false: none). */
  field?: boolean;
  scrap?: false;
  place?(g: StartWorld, p: MechBay): void;
}

type MechBay = Convoy["bay"];
interface Spot { x: number; z: number }
const nearestTo = (p: Spot) => (a: Spot, b: Spot) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z);

/** The mech on the sand `back` metres short of `to`, on the line from the convoy, facing it. */
function shortOf(g: StartWorld, p: Spot, to: Spot, back: number): Spot {
  const d = Math.hypot(to.x - p.x, to.z - p.z) || 1;
  const x = to.x - ((to.x - p.x) / d) * back, z = to.z - ((to.z - p.z) / d) * back;
  g.player.reset(x, z, Math.atan2(to.x - x, to.z - z));
  g.carry.armed = true;
  return { x, z };
}
/** A point that far along the convoy's heading from the mech. */
const aheadOf = (g: StartWorld, p: MechBay, m: number): Spot => ({ x: g.player.sim.pos.x + Math.sin(p.heading) * m, z: g.player.sim.pos.z + Math.cos(p.heading) * m });
const num = (g: StartWorld, flag: string, otherwise: number) => Number(g.params.get(flag)) || otherwise;
/** Clear of the road (nothing spawns on it). */
const offRoad = (g: StartWorld) => (q: Spot) => g.route.corridor(q.x, q.z) <= 0;

const STARTS: Start[] = [
  { flags: ["aboard"], place: (g) => g.carry.putAboard(g.player.sim) },
  // On the helipad, with enough in the bank to fly.
  { flags: ["heli"], place(g) {
    g.carry.putAboard(g.player.sim, g.cranes[0], g.airlift.padLocal());
    if (!g.params.has("bank") && g.loop.exp.bank.scrap < 500) g.loop.exp.bank.scrap = 500;
  } },
  { flags: ["deploy"], place(g) { g.carry.putAboard(g.player.sim); g.carry.deploy(g.player.sim, 1); } },
  // Into the left parking bay, settling there.
  { flags: ["park"], place(g, p) { g.carry.putAboard(g.player.sim); parkInBay(g, p); } },
  // Just after the crane lets go; with a rarity, out in the field where items drop.
  { flags: ["drop"], place(g, p) { if (g.drops) outInField(g, p); else g.carry.dropBeside(g.player.sim, 1); } },
  // Hanging from the crane out over the sand beside the bay, as if just picked up.
  { flags: ["hang"], place(g, p) {
    const w = p.toWorld(16, 0, g.V.craneMount + 6);
    g.player.reset(w.x, w.z, p.heading);
    g.carry.grab(g.player.sim);
  } },
  // Out in the field: 280 m off, 850 m (?far) or ?depth=metres.
  { flags: ["out", "far", "lowfuel", "depth"], field: true, place: outInField },
  { flags: ["quest"], field: true, scrap: false, place: outInField },
  // Marks the mech as out on the sand for ?onfoot, where it stands anyway.
  { flags: ["field"], field: true, scrap: false },
  // That close to the nearest extraction pad, pickups bought.
  { flags: ["pad"], field: true, place(g, p) {
    const pad = g.loop.pads.nearest(p.x, p.z, 6000);
    if (!pad) return;
    shortOf(g, p, pad, num(g, "pad", 60));
    const u = g.loop.unlocks;
    if (!u.has("pickup")) { u.levels.pickup = 1; u.rev++; }
  } },
  // Just outside the wake range of the nearest swarm camp.
  { flags: ["nearcamp"], field: true, place(g, p) {
    const c = g.loop.camps.campsNear(p.x, p.z, 2500).filter(offRoad(g)).sort(nearestTo(p))[0];
    if (c) shortOf(g, p, c, num(g, "nearcamp", g.V.campWake + 15));
  } },
  // That close to the nearest salvage site with a crusher grazing on it.
  { flags: ["crusher"], field: true, place(g, p) {
    const c = g.loop.crushers.nearestSite(p.x, p.z, 2500);
    if (c) shortOf(g, p, c, num(g, "crusher", 45 + c.reach));
  } },
  // Just outside the nearest bandit camp's wake range; ?clash: further back, with a robot pack walking into the camp from
  // beside its far side, so the two meet well out of view.
  { flags: ["banditcamp", "clash"], field: true, place(g, p) {
    const c = g.loop.bandits.campsNear(p.x, p.z, 3000).filter(offRoad(g)).sort(nearestTo(p))[0];
    if (!c) return;
    const clash = g.params.has("clash"), back = clash ? 330 : num(g, "banditcamp", g.V.banditWake + 15), at = shortOf(g, p, c, back);
    if (clash) g.loop.threats.spawnPack(c.x + ((c.x - at.x) / back) * 70, c.z + ((c.z - at.z) / back) * 70, 14, { x: c.x, z: c.z });
  } },
  // That far from the nearest bandit fortress or manufacturing hub.
  ...(["fortress", "hub"] as const).map((kind): Start => ({ flags: [kind], field: true, place(g, p) {
    const R = 9000, f = g.loop.sites.poisIn(p.x - R, p.z - R, p.x + R, p.z + R).filter((q) => q.kind === kind).sort(nearestTo(p))[0];
    if (f) shortOf(g, p, f, num(g, kind, 150));
    else console.warn(`no ${kind} within ${R} m`);
  } })),
  // A war band column hunting the mech from a few hundred metres off (6 vehicles: a party bus and a turret truck at the back).
  { flags: ["warband"], field: true, place(g, p) {
    const at = aheadOf(g, p, 260), m = g.player.sim.pos;
    g.loop.columns.place(at.x, at.z, Math.max(1, num(g, "warband", 6)), m.x, m.z, 0.7);
    g.carry.armed = true;
  } },
  // A bandit mech lance hunting the mech (Keith 2026-11-14).
  { flags: ["lance"], field: true, place(g, p) {
    const at = aheadOf(g, p, 200);
    g.loop.lances.place(at.x, at.z, Math.max(1, num(g, "lance", 2)), g.player.sim.pos, 0.3);
    g.carry.armed = true;
  } },
  // Bandit mechs put down 25 m ahead and destroyed at once: their hulks to salvage (Keith 2026-11-16).
  { flags: ["hulk"], field: true, place(g, p) {
    const at = aheadOf(g, p, 25);
    g.loop.lances.place(at.x, at.z, Math.max(1, num(g, "hulk", 1)), g.player.sim.pos, 0.3);
    g.loop.fieldMechs.killOnPut = true;
    g.carry.armed = true;
  } },
  // Beside the workshop car, a robot pack coming from 200 m off that side, for the convoy's defence (Keith 2026-11-01).
  { flags: ["siege"], field: true, place(g) {
    const car = g.convoy.platforms[Math.min(1, g.convoy.platforms.length - 1)], w = car.toWorld(30, 0, 0), at = car.toWorld(200, 0, 30);
    g.player.reset(w.x, w.z, car.heading + Math.PI / 2);
    g.carry.armed = false;
    g.loop.swarms.addGroup("siege", Math.max(1, num(g, "siege", 40)), at.x, at.z, { mid: g.V.robotMidShare + 0.1, big: g.V.robotBigShare + 0.03, bigMin: 1 });
  } },
];

function outInField(g: StartWorld, p: MechBay) {
  const far = g.params.has("far"), w = p.toWorld(g.params.has("depth") ? num(g, "depth", 1000) : far ? 850 : 280, 0, far ? 120 : 60);
  g.player.reset(w.x, w.z, p.heading + Math.PI / 2);
  g.carry.armed = true;
}
function parkInBay(g: StartWorld, p: MechBay) {
  const b = deckLayout(p, g.V).spots[0], w = p.toWorld(b.x, 0, b.z);
  g.player.sim.reset(w.x, w.z, p.heading);
  g.carry.togglePark(g.player.sim);
}

/** ?hvt[=metres|now]: that close (60 m) to the nearest high value target's lair, one kill short of drawing it out. */
function placeAtLair(g: StartWorld, p: MechBay): Lair | null {
  const q = g.loop.quests;
  const lairs = [
    ...g.loop.camps.campsNear(p.x, p.z, 4000).map((c) => q.lairs.at({ id: c.id, x: c.x, z: c.z, faction: "robot" })),
    ...g.loop.bandits.campsNear(p.x, p.z, 4000).map((c) => q.lairs.at({ id: c.id, x: c.x, z: c.z, faction: "bandit" })),
  ].filter((l) => !!l).filter(offRoad(g)).sort(nearestTo(p));
  const l = lairs[0];
  if (!l) return null;
  shortOf(g, p, l, num(g, "hvt", 60));
  l.kills = Math.max(0, l.need - 1);
  return l;
}

/**
 * Put the mech (and the pilot) where the page's flags say, launch the expedition and fill what it carries. launching:
 * called just before the launch. True: the pilot starts on foot
 * by a mech on the sand (the crane mustn't come for it).
 */
export function placeStart(g: StartWorld, launching: () => void): boolean {
  const { params, loop, carry, player, foot, ways, convoy } = g, p = convoy.bay, sim = player.sim;
  const asked = (s: Start) => s.flags.some((f) => params.has(f));
  for (const s of STARTS) if (asked(s)) s.place?.(g, p);
  const lair = params.has("hvt") ? placeAtLair(g, p) : null;
  const field = params.has("hvt") || STARTS.some((s) => s.field && asked(s));

  launching();
  loop.exp.launch();
  // ?hvt=now: it's already coming. ?quest=<kind>: that contract taken; with ?hvt a bounty is on that lair.
  if (lair && params.get("hvt") === "now") loop.quests.killed(lair.cull, lair.x, lair.z);
  const quest = QUEST_FLAGS.find((k) => k === params.get("quest"));
  if (quest) loop.quests.force(quest, true, lair);

  if (STARTS.some((s) => s.field && s.scrap !== false && asked(s))) loop.exp.add({ kind: "scrap", amount: 34, label: "Debris field" });
  if (params.has("pad")) loop.exp.add({ kind: "scrap", amount: num(g, "loot", 400), label: "Supply pod" });
  if (params.has("loot")) loop.exp.add({ kind: "scrap", amount: num(g, "loot", 50), label: "Supply pod" });
  // The run's threat level (runThreat.ts) set that high (m of depth) from the start, e.g. ?out&runthreat=1500.
  if (params.has("runthreat")) loop.runThreat.set(num(g, "runthreat", 1500));
  // ?items=N: N random items at risk (for the banking count-in and the loss).
  for (let k = 0; k < num(g, "items", 0); k++) { const item = rollLoot(9001 + k * 7919, g.V, undefined, 1 + (k % 4) * 3); loop.exp.add({ kind: "item", item, label: itemName(item) }); }
  // ?lowfuel turns fuel on (it is off by default, Keith 2026-11-01) and leaves little in the pack.
  if (params.has("lowfuel")) { g.V.fuelOn = 1; loop.fuel.left = num(g, "lowfuel", 150); }
  if (carry.state !== "walking") loop.exp.state = "aboard";

  foot.reset();
  if (!params.has("onfoot")) return false;
  // ?onfoot: beside the mech, on the sand for a field start, else parked in the left bay.
  if (field) carry.armed = false;
  else {
    if (!carry.onDeck) carry.putAboard(sim);
    loop.exp.state = "aboard";
    parkInBay(g, p);
  }
  ways.update();
  foot.startOut();
  // ?pilotat=N,x,z: on car N at local (x, z); ?pilotat=bN,t: on footbridge N, share t of the way across.
  const at = (params.get("pilotat") ?? "").split(",").map((s) => s.trim());
  if (at[0]?.startsWith("b")) {
    const s = ways.spans[Number(at[0].slice(1)) || 0], t = Number(at[1] ?? 0.5);
    if (s) foot.sim.place(s.a.x + (s.b.x - s.a.x) * t, s.a.y + (s.b.y - s.a.y) * t + 0.1, s.a.z + (s.b.z - s.a.z) * t, Math.atan2(s.b.x - s.a.x, s.b.z - s.a.z));
  } else if (at.length === 3) {
    const car = convoy.platforms[Number(at[0])] ?? p, w = platformFrame(car).toWorld(Number(at[1]), Number(at[2]), { x: 0, z: 0 });
    foot.sim.place(w.x, deckPlane(car, w.x, w.z) + 3.2, w.z, car.heading + Math.PI);
  }
  return field;
}
