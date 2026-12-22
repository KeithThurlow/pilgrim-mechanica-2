// Fortress lab (Keith 2026-10-31, docs/proposal-fortresses.md): one bandit fortress (or a manufacturing hub) ahead of
// the mech on its levelled pad. Rings of sand-and-wreck wall nothing walks up; steel gates the only ways in, each with
// health; a garrison per yard (sentries on the walls, the rest at posts in the yard) that wakes a yard at a time;
// salvage in every yard and the vault in the keep (E to strip). Blow a gate, fight through the yard, on to the next.
//
// Flags: ?kind=fortress|hub, ?seed=N (the layout), ?ring=N (start in yard N with the gates out to it down),
// ?gates=open (every gate down from the start), ?near (start just outside the outer wall), plus the combat-lab flags
// (?manual, ?zoom, ?dt, ?flat, ?left= ?right= ?k1-3= for the weapons). Shift+< or Shift+> puts it all back up. The demo (until you
// take over) shoots the nearest gate down from 30 m and walks in.
import "../../src/core/lab.css";
import { combatLab, type CombatLab } from "../../src/game/combatLab";
import { POI_DEFAULTS, POI_PARAMS, PoiField, type PoiKind, type PoiPlacement } from "../../src/world/pois";
import { PoiPads, rawGround } from "../../src/world/poiPads";
import { addModifier } from "../../src/world/modifiers";
import { SiegeWalls } from "../../src/pois/fortressGround";
import { ringR, ringSpan } from "../../src/pois/fortress";
import { SITE_DEFAULTS, KIND_PARAMS, buildSite } from "../../src/pois/kinds";
import { KIT_DEFAULTS, KIT_GROUP, KIT_PARAMS, setKitLook } from "../../src/look/siegeKit";
import { PoiDraw } from "../../src/pois/poiDraw";
import { SalvageSim, SALVAGE_DEFAULTS, SALVAGE_PARAMS } from "../../src/pois/salvage";
import { SalvageDraw, SALVAGE_FX_DEFAULTS, SALVAGE_FX_PARAMS } from "../../src/pois/salvageDraw";
import { SalvageHud } from "../../src/pois/salvageHud";
import { Fortresses, FORT_LIFE_DEFAULTS, FORT_LIFE_PARAMS } from "../../src/expedition/fortresses";
import type { GateState } from "../../src/pois/gates";
import { mechOwner } from "../../src/game/registerOwners";
import { INFANTRY_DEFAULTS, INFANTRY_PARAMS } from "../../src/combat/infantry";
import { BANDIT_LOOK_DEFAULTS, BANDIT_LOOK_PARAMS } from "../../src/combat/infantryDraw";
import { loadBanditVat } from "../../src/combat/banditVat";
import { BodyContact } from "../../src/game/bodyContact";
import { Hubs, HUB_LIFE_DEFAULTS, HUB_LIFE_PARAMS } from "../../src/expedition/hubs";
import type { FabState } from "../../src/pois/fabricators";
import { SwarmCamps, SWARM_CAMP_DEFAULTS } from "../../src/expedition/swarmCamps";
import { CampField, CAMP_DEFAULTS } from "../../src/expedition/camps";
import { LANCE_DEFAULTS } from "../../src/expedition/lances";
import { ROBOT_DEFAULTS } from "../../src/combat/robots";
import { ROBOT_TEAR_DEFAULTS } from "../../src/combat/robotTearFx";

const params = new URLSearchParams(location.search);
const KIND: PoiKind = params.get("kind") === "hub" ? "hub" : "fortress";
const SEED = Number(params.get("seed") ?? 3) >>> 0;
/** The fortress's centre: straight ahead, its outer wall a little past the wake distance. */
const CZ = 250;

const LAB_DEFAULTS = { ...KIT_DEFAULTS, ...LANCE_DEFAULTS, ...POI_DEFAULTS, ...SITE_DEFAULTS, ...SALVAGE_DEFAULTS, ...SALVAGE_FX_DEFAULTS, ...FORT_LIFE_DEFAULTS, ...INFANTRY_DEFAULTS, ...BANDIT_LOOK_DEFAULTS, ...HUB_LIFE_DEFAULTS, ...SWARM_CAMP_DEFAULTS, ...CAMP_DEFAULTS, ...ROBOT_DEFAULTS, ...ROBOT_TEAR_DEFAULTS, campChance: 0 };
const LAYOUT_KEYS = new Set([...KIND_PARAMS.fortress, ...KIND_PARAMS.hub, ...POI_PARAMS].map((p) => p.key));

let pois!: PoiField;
let walls!: SiegeWalls;
let pads!: PoiPads;
let place!: PoiPlacement;
let drawn: PoiDraw | null = null;
let forts: Fortresses | null = null;
let hubs: Hubs | null = null;
/** The gate the demo is shooting (up here: the demo runs while the lab is still loading). */
let demoGate: GateState | null = null;
let swarms: SwarmCamps | null = null;
let salvageDraw: SalvageDraw | null = null;

const lab: CombatLab<typeof LAB_DEFAULTS> = await combatLab<typeof LAB_DEFAULTS>({
  id: "fortress-lab",
  title: KIND === "hub" ? "Manufacturing hub" : "Bandit fortress",
  defaults: LAB_DEFAULTS,
  params: [...KIT_PARAMS, ...KIND_PARAMS.fortress, ...KIND_PARAMS.hub, ...FORT_LIFE_PARAMS, ...HUB_LIFE_PARAMS, ...POI_PARAMS.filter((p) => p.group === "Pads"), ...SALVAGE_PARAMS, ...SALVAGE_FX_PARAMS, ...INFANTRY_PARAMS, ...BANDIT_LOOK_PARAMS],
  topics: [
    { id: "fortress", label: "Fortress", groups: ["Fortress: layout", "Fortress: walls", "Fortress: salvage", "Fortress: gates", "Fortress: spawners", "Fortress: towers", "Fortress: garrison", "Fortress: waves", "Fortress: mechs", "Fortress: warlord", KIT_GROUP, "Pads"] },
    { id: "hub", label: "Manufacturing hub", groups: ["Manufacturing hub: layout", "Manufacturing hub: salvage", "Manufacturing hub: fabricators", "Manufacturing hub: production", "Manufacturing hub: boss", KIT_GROUP, "Pads"] },
    { id: "bandits", label: "Bandits", groups: ["Fortress: garrison", "Bandits", "Bandits: guns", "Bandits: morale", "Bandits: stomp & bodies", "Bandits: dodge", "Bandits: look"] },
    { id: "salvage", label: "Salvage", groups: ["Salvage", "Salvage: look"] },
  ],
  selectables: [
    { topic: KIND === "hub" ? "hub" : "fortress", label: KIND === "hub" ? "Hub walls and towers" : "Walls and yards", objects: () => drawn?.meshes ?? [] },
    { topic: "hub", label: "Fabricators", objects: () => hubs?.draw.meshes() ?? [] },
    { topic: "fortress", label: "Gates", objects: () => forts?.gatesDraw.meshes() ?? [] },
    { topic: "fortress", label: "Spawner shacks", objects: () => forts?.spawnersDraw.meshes() ?? [] },
    { topic: "fortress", label: "Lookout towers", objects: () => forts?.towersDraw.meshes() ?? [] },
    { topic: "fortress", label: "Bandit mechs", objects: () => forts?.mechs.objects() ?? [] },
    { topic: "bandits", label: "Garrison", objects: () => forts ? [forts.draw.group] : [] },
    { topic: "salvage", label: "Salvage spots", objects: () => salvageDraw?.objects() ?? [] },
  ],
  actions: [{ label: "Put it back up (Shift+< / Shift+>)", onClick: () => restart() }],
  report: () => ({ kind: KIND, seed: SEED, scrap: salvage.scrap, gatesDown: [...walls.down] }),
  setup: (field, V) => {
    // Only the hand-placed one: nothing generated (the chances off on the field's own copy).
    pois = new PoiField({ ...V, poiChance: 0, bigChance: 0 }, rawGround(field));
    pads = new PoiPads(pois);
    addModifier(field, pads);
    walls = new SiegeWalls(pois, V);
    addModifier(field, walls);
    placeIt(V);
  },
  onChange: (k) => { if (k.startsWith("kit")) setKitLook(V); if (LAYOUT_KEYS.has(k)) rebuild(); },
  // The demo: stand off the nearest standing gate and shoot it down, then walk in through the gap (null: the shared demo).
  demo: () => gateDemo(),
});
const { V, field, bf, player, arsenal } = lab;

function placeIt(v: typeof V) {
  pois.v = { ...v, poiChance: 0, bigChance: 0 };
  pois.extra.length = 0;
  place = pois.placeAt(`lab:${KIND}`, KIND, 0, CZ, 0.4, SEED * 7919 + 13);
  pois.extra.push(place);
  pads.reindex();
  walls.reset();
}

// ---- the site: walls' wreckage, yards, salvage ----
const salvage = new SalvageSim(V);
const sd = new SalvageDraw(salvage, bf, V);
salvageDraw = sd;
lab.app.scene.add(sd.group);
const hud = new SalvageHud(salvage);
salvage.onDone = (s) => { sd.burst(s); if (s.label === "core") hubs?.summon(s.poi, player.sim.pelvis); };
salvage.onBanked = (s) => hud.banked(s);
salvage.onNoise = (x, z, r) => { sd.pulse(x, z); forts?.noise(x, z, r); };
function buildIt() {
  if (drawn) { salvage.remove(place.id); drawn.dispose(); }
  const site = buildSite(place, V);
  drawn = new PoiDraw(site, field);
  lab.app.scene.add(drawn.group);
  salvage.add(site);
}

// ---- the garrison and the gates ----
const vat = await loadBanditVat().catch((e) => { console.warn("bandit bake not loaded, boxes instead:", e); return null; });
forts = new Fortresses(V, field, bf, lab.app.scene, walls, player, vat, () => [place],
  (x0, z0, x1, z1) => lab.streamer.rebuildArea(x0, z0, x1, z1));
const F = forts;
bf.register.add(F.target);
// The bandit mechs (src/expedition/fortMechs.ts): one in the outer yard, one in the middle, the warlord and its
// flankers in the keep, each the duel lab's rival brain on a rolled loadout (level 1 here: the lab has no bay).
F.mechs.setup = { look: lab.toon, loadBody: () => lab.loadRampart(), threat: () => ({ arsenal, wv: V }) };
bf.register.add(mechOwner("fortress mechs", () => F.mechs.list()));
F.mechs.onEvent = (e) => { if (e.role === "boss") { warlordKills++; lab.shake(0.8); } else { mechKills++; lab.shake(0.5); } };
// A hub's fabricators, building robots into a swarm of their own (no camps here).
swarms = new SwarmCamps(V, field, bf, lab.app.scene, new CampField(V), player, () => false);
const S = swarms;
bf.register.add(S.target);
hubs = new Hubs(V, field, bf, lab.app.scene, walls, S, () => [place]);
const H = hubs;
let fabsDown = 0, batches = 0, boss = "-";
H.onEvent = (e) => { if (e.type === "fabDown") { fabsDown++; lab.shake(0.6); } if (e.type === "hubBatch") batches++; if (e.type === "hubBossUp") { boss = "out"; lab.shake(0.5); } if (e.type === "hubBossDown") boss = "down"; };
const contact = new BodyContact(player, bf);
player.onDash = (x, z, dx, dz) => { F.dashed(x, z, dx, dz, V.dashShoveRadius, V.dashShove, V.dashShoveDamage); };
let downs = 0, warlordKills = 0, mechKills = 0;
F.onGate = (e) => { if (e.type === "gateDown") { downs++; lab.shake(0.6); } };

function rebuild() {
  placeIt(V);
  buildIt();
  startPose();
}
function restart() {
  for (const s of salvage.spots) { s.progress = 0; s.done = false; }
  for (const sec of salvage.sections) sec.banked = false;
  startPose();
}

/** Where the mech starts: ?ring=N inside yard N (gates out to it down), ?near at the outer wall, else well outside. */
function startPose() {
  // Everything back up, then the gates the flags ask for down before the garrison and the gates stream in.
  F.reset();
  hubs?.reset();
  swarms?.reset();
  const L = walls.layout(place), rings = L.rings;
  const ringN = params.has("ring") ? Math.max(0, Math.min(rings.length - 1, Number(params.get("ring")))) : -1;
  if (params.get("gates") === "open") for (const r of rings) for (const g of r.gates) walls.down.add(g.id);
  for (let k = 0; k < ringN + 1 && k < rings.length; k++) for (const g of rings[k].gates) walls.down.add(g.id);
  lab.streamer.rebuildAll();
  player.reset(0, 0, 0);
  F.update(0, false);
  hubs?.update(0, false, player.sim.pelvis);
  if (ringN >= 0) {
    // Just inside the first gate of ring N, facing in.
    const g = rings[ringN].gates[0], d = ringR(rings[ringN], g.a) - ringSpan(rings[ringN]) - 4;
    const x = place.x + Math.sin(g.a) * d, z = place.z + Math.cos(g.a) * d;
    player.reset(x, z, g.a + Math.PI);
  } else if (params.has("near")) {
    const g = rings[0].gates[0], d = ringR(rings[0], g.a) + 25;
    player.reset(place.x + Math.sin(g.a) * d, place.z + Math.cos(g.a) * d, g.a + Math.PI);
  } else player.reset(0, 0, 0);
}

setKitLook(V);
buildIt();
startPose();

/** Shoot the nearest standing gate from about 30 m, both guns; once it's down, walk through toward the centre. */
function gateDemo() {
  if (!forts) return null;
  const p = player.sim.pelvis;
  if (KIND === "hub") return fabDemo();
  if (!demoGate || demoGate.down) {
    demoGate = null;
    let bd = Infinity;
    for (const s of forts.gates.list) if (!s.down) { const d = Math.hypot(s.gate.x - p.x, s.gate.z - p.z); if (d < bd) { bd = d; demoGate = s; } }
    if (demoGate && bd > 120) demoGate = null;
  }
  const g = demoGate;
  if (!g) {
    const dx = place.x - p.x, dz = place.z - p.z, d = Math.hypot(dx, dz) || 1;
    return { cmd: { x: dx / d, z: dz / d, sprint: false }, aim: null, trigger: false };
  }
  // Stand on the gate's outer side (the side the mech is on), 30 m off.
  const ux = Math.sin(g.gate.a), uz = Math.cos(g.gate.a), side = Math.sign((p.x - g.gate.x) * ux + (p.z - g.gate.z) * uz) || 1;
  const sx = g.gate.x + ux * side * 30, sz = g.gate.z + uz * side * 30;
  const dx = sx - p.x, dz = sz - p.z, d = Math.hypot(dx, dz);
  const cmd = d > 3 ? { x: dx / d, z: dz / d, sprint: false } : { x: 0, z: 0, sprint: false };
  return { cmd, aim: { x: g.gate.x, y: g.floor + g.ring.h * 0.45, z: g.gate.z }, trigger: [d < 12, d < 12] as const };
}

/** The hub: shoot the nearest standing fabricator from about 35 m off. */
function fabDemo() {
  const p = player.sim.pelvis, H = hubs;
  if (!H) return null;
  let f: FabState | null = null, bd = Infinity;
  for (const s of H.fabs.list) if (!s.down) { const d = Math.hypot(s.fab.x - p.x, s.fab.z - p.z); if (d < bd) { bd = d; f = s; } }
  if (!f) {
    // Towers down: fight the boss when it comes out, backing off to 40 m.
    const g = swarms?.group(`${place.id}/boss`);
    if (!g || g.n <= 0) return { cmd: { x: 0, z: 0, sprint: false }, aim: null, trigger: false };
    const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz) || 1, go = Math.max(-1, Math.min(1, (d - 40) / 6));
    return { cmd: { x: (dx / d) * go, z: (dz / d) * go, sprint: false }, aim: { x: g.x, y: field.height(g.x, g.z) + 4, z: g.z }, trigger: [d < 70, d < 70] as const };
  }
  const dx = f.fab.x - p.x, dz = f.fab.z - p.z, d = Math.hypot(dx, dz) || 1;
  const go = Math.max(-1, Math.min(1, (d - 35) / 6));
  return { cmd: { x: (dx / d) * go, z: (dz / d) * go, sprint: false }, aim: { x: f.fab.x, y: f.floor + V.hubFabH * 0.5, z: f.fab.z }, trigger: [d < 60, d < 60] as const };
}

addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.code === "KeyE") eHeld = true;
  if ((e.code === "Comma" || e.code === "Period") && !e.repeat && e.shiftKey) restart();
});
addEventListener("keyup", (e) => { if (e.code === "KeyE") eHeld = false; });
addEventListener("blur", () => { eHeld = false; });
let eHeld = false;

lab.onFrame((dt) => {
  const p = player.sim.pelvis;
  salvage.update(dt, p.x, p.z, eHeld && player.alive && !lab.demoOn());
  sd.update(dt, lab.app.camera, p.x, p.z);
  hud.update(dt);
  F.mechReach = contact.body.reach;
  contact.step(dt);
  F.sw.dodge(contact.threats(arsenal, bf.shells, V));
  contact.infantry(F.sw, F.target);
  F.update(dt, player.alive, lab.prey(p.x, p.z));
  contact.robots(S.sw, S.target);
  S.update(dt, player.alive, lab.prey(p.x, p.z));
  H.update(dt, player.alive, p);
  const f = F.live.get(place.id);
  const yards = f ? f.yards.map((y, k) => `${["outer", "inner", "keep"][f.yards.length === 2 && k === 1 ? 2 : k]} ${F.aliveIn(place.id, k)} ${y.state}`).join(" · ") : "not streamed";
  const gates = F.gates.list.map((s) => (s.down ? "down" : Math.round(s.hp))).join(" / ");
  if (KIND === "hub") {
    const h = H.live.get(place.id);
    lab.hud("fortress", `hub seed ${SEED} · ${h ? (h.awake ? "awake" : "asleep") : "not streamed"} · fabricators ${H.fabs.list.map((s) => (s.down ? "down" : Math.round(s.hp))).join(" / ")} (${fabsDown} down${H.isDead(place.id) ? ", hub dead" : ""}) · robots from it ${H.robotsFrom(place.id)} (${batches} batches) · boss ${boss} · swarm ${S.sw.count} · scrap ${salvage.scrap} · shift+< or shift+>: put it back up`);
    return;
  }
  lab.hud("fortress", `${KIND} seed ${SEED} · ${yards} · gates ${gates} (${downs} blown) · spawners ${F.spawners.list.filter((s) => !s.down).length}/${F.spawners.list.length} up${F.spawners.list.some((s) => s.want > 0) ? " (pouring)" : ""} · towers ${F.towers.list.filter((s) => !s.down).length}/${F.towers.list.length} up · mechs ${F.mechs.live().map((m) => `${m.post.role === "boss" ? "W" : m.post.role === "flank" ? "f" : "y" + m.post.yard} ${Math.round(m.unit.health)}`).join(", ") || "-"}${mechKills || warlordKills ? ` (${mechKills} down, warlord ${warlordKills})` : ""} · scrap ${salvage.scrap} · shift+< or shift+>: put it back up`);
});
