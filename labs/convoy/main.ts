// Convoy lab (Keith 2026-10-24, docs/proposal-convoy.md): the convoy village rolling over the dunes, laying a
// flattened road that stays behind it; the player's Rampart on twin-stick walks alongside. Walk into the crane's range
// and it picks the mech up (swinging on its rope) and sets it on the deck; walk about the moving deck, park in a bay
// (E, again to stand), or stand on a launch pad by the crane and it lifts you out and down beside the convoy at its
// speed (G launches from where you stand). Until you take over, a demo walks in, is picked up, parks, stands, walks
// to a launch pad, is launched, walks off and comes back.
// The convoy runs as a train (Keith 2026-10-24): platforms in a line with gaps the mech walks through, footbridges
// between them high enough to walk under, crawler tracks on the big ones leaving ruts and dust, pipe runs, vehicles
// tied down on the motor pool and escorts driving alongside.
// The expedition loop (docs/proposal-expedition.md) runs on top: POIs and swarm camps out in the sand, E strips
// salvage onto the at-risk list, the crane's pick-up banks it, hold X (or running out of fuel) recovers the mech and
// loses it, a destroyed mech loses it too; the radar (big in the convoy's range, the mech's own past it), the arrow
// home to the return point, fuel and the home estimate (src/expedition/).
// Flags: ?manual (no demo), ?aboard (start on the deck), ?deploy (start on the deck and launch at once), ?park (start
// parked), ?hang (start hanging from the crane over the sand), ?drop (just let go over the sand, falling), ?threat (a
// marker circling the train for the turrets to track), ?zoom=metres, ?dt=0.033, ?flat, ?watch=N (the camera
// follows car N, 0 the lead; ?watch=gapN the gap ahead of car N; ?watch=eN escort N); expedition: ?out (start out in the
// field, 280 m off the convoy, with some scrap at risk), ?far (850 m out, past the range edge), ?lowfuel[=seconds]
// (start out with little fuel left), ?depth=metres (start out that far off the road, for the depth rings), ?loot=N (that much scrap at risk), ?nearcamp[=metres] (just outside the nearest swarm camp, or that far from it), ?crusher[=metres] (that close to the nearest salvage site a crusher grazes on); factions: ?banditcamp[=metres] (just outside the nearest bandit camp), ?clash (a robot pack on its way into the nearest bandit camp, both out of your sight: watch the radar flicker, then the wreckage), ?warband (a war band column a few hundred metres ahead, hunting you); ?fortress[=metres] / ?hub[=metres] (that far from the nearest bandit fortress or manufacturing hub, 150 m by default).
// The plough (Keith 2026-10-26): a giant bulldozer at the very front cuts the road and throws the sand into berms;
// ?watch=plough follows its blade, ?crest[=metres] starts with the blade that far (18 m) short of a big dune crest.
// The page's parts: values.ts (every tuning value, slider and topic), start.ts (where the start flags put you), demo.ts (the
// demo's driving), pickables.ts (what hold-V selects); here the wiring and the tick.
import { canvasRect } from "../../src/core/canvasRect";
import { hitStop } from "../../src/game/hitStop";
import { energyHud, reactorHud } from "../../src/ui/energyBar";
import { isEnergy } from "../../src/weapons/energy/energySim";
import "../../src/core/lab.css";
import * as THREE from "three/webgpu";
import { createApp } from "../../src/core/app";
import { installReport } from "../../src/core/report";
import { Selector } from "../../src/core/select";
import { tweakPanel } from "../../src/core/tweaks";
import { Keys, typing } from "../../src/core/input";
import { IsoCamera } from "../../src/core/isoCamera";
import { DuneField, TERRAIN_PARAMS } from "../../src/world/terrain";
import { PATCH_PAD, TerrainStreamer } from "../../src/world/chunks";
import { CraterLayer } from "../../src/world/craters";
import { DeathPhysics, initPhysics } from "../../src/physics/deaths";
import { DeadDraw } from "../../src/physics/deadDraw";
import { robotModel, ROBOT_DEAD_CAPS } from "../../src/combat/robotModels";
import { DesertLook } from "../../src/world/look";
import { type Aim, type Trigger } from "../../src/mech/upper";
import type { MoveCommand } from "../../src/mech/walker";
import { LEG_TYPES } from "../../src/mech/legTypes";
import { RampartBody, mechLegType } from "../../src/mech/rampart";
import { ToonLook } from "../../src/look/toon";
import { Battlefield } from "../../src/game/battlefield";
import { MechUnit } from "../../src/game/mechUnit";
import { loadoutLevel } from "../../src/combat/rivalKit";
import { ConvoyRoute } from "../../src/convoy/route";
import { Convoy } from "../../src/convoy/platform";
import { Crane } from "../../src/convoy/crane";
import { CraneCarry } from "../../src/convoy/carry";
import { Airlift, type AirliftCommand } from "../../src/convoy/airlift";
import { AirliftDraw } from "../../src/convoy/airliftDraw";
import { AirliftHud } from "../../src/convoy/airliftHud";
import { MECH_PUSH_R } from "../../src/convoy/deck";
import { PlatformBody } from "../../src/convoy/platformBody";
import { CraneBody } from "../../src/convoy/craneBody";
import { bridgeSpans, type Span } from "../../src/convoy/train";
import { ConvoySound } from "../../src/convoy/convoySound";
import { ConvoyTrail } from "../../src/convoy/trail";
import { EscortGroup } from "../../src/convoy/escort";
import { EscortBodies } from "../../src/convoy/escortBody";
import { escortsRemote } from "../../src/sim/escortsRemote";
import { BridgeBody } from "../../src/convoy/bridgeBody";
import { Defence } from "../../src/convoy/defence";
import { DefenceBody } from "../../src/convoy/defenceBody";
import { ConvoyGuns } from "../../src/convoy/guard";
import { Guardians } from "../../src/convoy/guardians";
import { DeckMechs } from "../../src/convoy/deckMechs";
import { Summons } from "../../src/summon/summons";
import { applyGear } from "../../src/summon/gear";
import { SummonKeys } from "../../src/summon/summonKeys";
import { SummonPrey } from "../../src/summon/aggro";
import type { Resolved } from "../../src/items/loadout";
import { PloughBody } from "../../src/convoy/ploughBody";
import { PloughFx } from "../../src/convoy/ploughFx";
import { PLOUGH_BASE_LENGTH, BLADE_AHEAD } from "../../src/convoy/plough";
import { WAKE_PARAMS } from "../../src/convoy/wake";
import { ExpeditionLoop } from "../../src/expedition/loop";
import { GroundRecorder } from "../../src/sim/groundEvents";
import { runBench } from "../../src/core/bench";
import { SwarmCamps } from "../../src/expedition/swarmCamps";
import { BanditCamps } from "../../src/expedition/humans";
import { SimHost, workerWanted } from "../../src/sim/host";
import { GroundGrid } from "../../src/world/groundGrid";
import { POI_PARAMS } from "../../src/world/pois";
import { SITE_PARAMS } from "../../src/pois/kinds";
import { CAMP_PARAMS } from "../../src/expedition/camps";
import { BANDIT_PARAMS } from "../../src/expedition/banditCamps";
import { COLUMN_PARAMS } from "../../src/expedition/warColumns";
import { FACTION_PARAMS } from "../../src/game/factions";
import { loadBanditVat } from "../../src/combat/banditVat";
import { Costs } from "../../src/core/costs";
import { enemiesOf, type Lock } from "../../src/game/targeting";
import { mechOwner } from "../../src/game/registerOwners";
import { MouseButtons, SoftAim, CameraShake, fitArsenal } from "../../src/game/playerAim";
import { ReloadHud } from "../../src/ui/reloadHud";
import { HealthBars } from "../../src/ui/healthBars";
import { BIG, DOWN } from "../../src/combat/robots";
import { WALK_LEGS } from "../../src/combat/robotLegs";
import { loadoutFor, pickFromParams, type Pick } from "../../src/items/weaponPick";
import { Walkable } from "../../src/world/walkable";
import { ConvoyWalkways } from "../../src/convoy/walkways";
import { OnFoot } from "../../src/pilot/onFoot";
import { bayScreen, loadBay, saveBay, saveOnLeave, type BayState } from "../../src/ui/bay";
import { convoyShop } from "../../src/ui/convoyShop";
import { setupProgress } from "./progress";
import { BIOME_PARAMS } from "../../src/world/biomes";
import { ROCK_PARAMS } from "../../src/world/rock";
import { SHALLOWS_PARAMS } from "../../src/world/shallows";
import { vitalsHud } from "../../src/ui/vitalsHud";
import { mechDollHud, partsFromHull } from "../../src/ui/mechDoll";
import { inventoryScreen } from "../../src/ui/inventory";
import { KitControl, addRepairSounds } from "../../src/game/repairUse";
import { AbilityControl } from "../../src/abilities/abilityUse";
import { resolve, SLOTS, type SlotId } from "../../src/items/loadout";
import { newBag, addTo, bagCells } from "../../src/items/cargo";
import { cargoCapacity, cargoSizing } from "../../src/items/cargoSpace";
import { makeItem } from "../../src/items/generate";
import { RARITIES, type Rarity } from "../../src/items/rarity";
import { itemName } from "../../src/expedition/drops";
import { applyLoadout } from "../../src/game/loadoutApply";
import { V, DEFAULTS, PARAMS, TOPICS } from "./values";
import { convoyDemo } from "./demo";
import { pickables } from "./pickables";
import { placeStart } from "./start";

const app = await createApp(document.getElementById("view")!);
const { scene, camera, params } = app;
const canvas = app.renderer.domElement;
// ?biome=desert|rocky|shallows: that biome everywhere (biomeOnly), set before the ground is built; ?biome=mix the map.
{ const b = params.get("biome"); if (b) V.biomeOnly = ({ mix: -1, desert: 0, rocky: 1, shallows: 2 } as Record<string, number>)[b] ?? -1; }
// World: dunes with the convoy's road in them.
const toon = new ToonLook(V);
const field = new DuneField(V);
if (params.has("flat")) { field.v = { ...V, height: 0, swell: 0, bumps: 0 }; field.update(); }
const route = new ConvoyRoute(V, 0, 0);
field.modifier = route;
// The ground read back from a grid of exact heights (src/world/groundGrid.ts; Performance > Ground read from a grid,
// ?groundgrid=0: every read worked out). Every ground change below is announced to it.
const groundGrid = new GroundGrid(field);
const gridOff = params.get("groundgrid") === "0";
const streamer = new TerrainStreamer(field, V);
scene.add(streamer.group);
// As the plough's blade advances, the ground behind it changes in small boxes: patched in place a few per frame
// under a time budget (the craters' way), nearest first is not needed as they come in order behind the blade.
const patchQueue: [number, number, number, number][] = [];
// Craters re-read their hardness as the road is cut (none on the road), so the patch covers both.
// Each box is padded as patchArea pads it, then cut into strips PATCH_STRIP m across (perf, Keith 2026-11-06: one box
// could take 5 ms on his PC, well over the budget), patched with no more padding: the same vertices, done once each.
const PATCH_STRIP = 4;
let deathsRef: DeathPhysics | null = null, escortsRef: EscortGroup | null = null;
route.onChange = (x0, z0, x1, z1) => {
  groundGrid.invalidate(x0, z0, x1, z1);
  craters.invalidate(x0, z0, x1, z1);
  deathsRef?.groundChanged(x0, z0, x1, z1); // the plough's cut under the death physics' floor
  escortsRef?.invalidate(x0, z0, x1, z1); // and under the escorts' planning copy
  const a = x0 - PATCH_PAD, b = x1 + PATCH_PAD, c = z0 - PATCH_PAD, d = z1 + PATCH_PAD, eps = 1e-4;
  if (b - a >= d - c) for (let s = a; s <= b; s += PATCH_STRIP) patchQueue.push([s, c, Math.min(b, s + PATCH_STRIP - eps), d]);
  else for (let s = c; s <= d; s += PATCH_STRIP) patchQueue.push([a, s, b, Math.min(d, s + PATCH_STRIP - eps)]);
};
let patchMs = 0, patchVerts = 0;
function patchSome(budgetMs: number) {
  const t0 = performance.now();
  patchVerts = 0;
  while (patchQueue.length && (patchVerts === 0 || performance.now() - t0 < budgetMs)) {
    const b = patchQueue.shift()!;
    patchVerts += streamer.patchArea(b[0], b[1], b[2], b[3], 0);
  }
  patchMs = performance.now() - t0;
}
const look = new DesertLook(scene, app.renderer, V);
const bf = new Battlefield(field, V, camera);
// Ruts and prints as dents on a fine patch (Keith 2026-10-25).
if (!app.params.has("norender")) bf.useDents(app.renderer, streamer);
else bf.useLookGround(streamer);
scene.add(bf.group);
// Blast craters as real ground, as in the combat labs (Keith 2026-11-01: the labs' work in the convoy): the big walkers'
// pulse and beam trenches, shells and rockets dent the sand (never the road: it is hard). Changed ground is queued and
// patched once a frame after the battlefield digs (flushGround); the road's own patches go through patchSome.
const craters = new CraterLayer(V, field);
field.dents = craters;
bf.craters = craters;
// The sim worker (docs/proposal-simworker.md; ?noworker: none): from here every change to the ground is recorded and
// replayed into the worker's own copy of it (src/sim/groundEvents.ts), checked against this one every frame.
const groundRec = workerWanted() ? new GroundRecorder({ V, field, route, craters, routeAt: [0, 0] }) : null;
// The dead go to the death physics (ragdolls, wrecks; src/physics/deaths.ts), as in the combat labs.
await initPhysics();
const deaths = new DeathPhysics(V, field);
deathsRef = deaths;
const deadDraw = new DeadDraw(deaths, robotModel, ROBOT_DEAD_CAPS);
scene.add(deadDraw.group);
let craterPatches = 0;
const groundChanged = (x0: number, z0: number, x1: number, z1: number) => { groundGrid.invalidate(x0, z0, x1, z1); streamer.queuePatch(x0, z0, x1, z1); craterPatches++; deaths.groundChanged(x0, z0, x1, z1); escortsRef?.invalidate(x0, z0, x1, z1); };
const flushGround = () => { if (craterPatches) { streamer.flushPatches(); craterPatches = 0; } };
bf.onGround = groundChanged;

// The convoy, its cranes (one per mech bay: the lead's and the rear one's), and their stand-in bodies.
const convoy = new Convoy(route, V, field);
// The sim worker keeps its own copy of the convoy (its calls recorded from before the first reset), for the escorts.
groundRec?.convoy(convoy);
convoy.reset(0, 0);
const cranes = convoy.bays.map((b) => new Crane(V, b));
const carry = new CraneCarry(V, cranes, field);
// The helipad on the lead bay (Keith 2026-11-01): hold H on it, a quadcopter flies the mech out, the bank pays as it
// flies, H again drops it (src/convoy/airlift.ts).
const airlift = new Airlift(V, convoy.bays[0], field);
const airliftDraw = new AirliftDraw(scene);
const airliftHud = new AirliftHud();
/** ?heli[=metres]: start on the helipad (bank at least 500); with metres, the quadcopter is called and flies that far out to the left, then drops. */
const heliOut = params.has("heli") ? Number(params.get("heli")) || 0 : 0;
const bodies = convoy.platforms.map((p) => new PlatformBody(p, p.spec.kind === "bay" ? V : null, V, convoy.platforms));
for (const b of bodies) { b.update(); scene.add(b.root); }
const craneBodies = cranes.map((c) => new CraneBody(c, bodies[convoy.platforms.indexOf(c.platform)]));
for (const c of craneBodies) scene.add(c.group);
// Footbridges between the cars, escorts alongside, and the ruts and dust they all leave.
const bridges = new BridgeBody();
scene.add(bridges.group);
let spans: Span[] = [];
const escorts = new EscortGroup(V, convoy, field);
escortsRef = escorts;
// With the sim worker the escorts drive there (step 3): this group only shows the worker's snapshots, a frame late.
if (groundRec) escorts.remote = escortsRemote(groundRec);
const escortBodies = new EscortBodies(escorts);
scene.add(escortBodies.group);
const trail = new ConvoyTrail(V, bf, field);
// Turrets on the cars (no enemies here: they sweep, or track the ?threat marker; the fire hook is left for combat).
const defence = new Defence(V, convoy.platforms);
const defenceBody = new DefenceBody(defence);
scene.add(defenceBody.group);
// The plough at the front and the sand it throws.
const ploughBody = new PloughBody(convoy.plough);
scene.add(ploughBody.root);
const ploughFx = new PloughFx(V, convoy.plough, bf, field);
const threatOn = params.has("threat");
const threatMark = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshBasicMaterial({ color: 0xff4030, toneMapped: false }));
threatMark.visible = threatOn;
scene.add(threatMark);

// The player's Rampart.
const body = await RampartBody.load(toon);
Object.assign(V, LEG_TYPES[mechLegType()].values, body.legValues());
Object.assign(DEFAULTS, LEG_TYPES[mechLegType()].values, body.legValues());
scene.add(body.root);
look.lights.track(body.root);
look.lights.ground = field; look.lights.camera = camera;
// Night lights: the bay terminals' lamp masts light the decks.
look.lights.addLamps(() => bodies.flatMap((b) => b.terminalMeshes().filter((m) => (m as THREE.Mesh).geometry?.type === "SphereGeometry")));
const player = new MechUnit(bf, V, body, toon, 1, 0, true);
// Each gun's magazine round the cursor; enemies' health bars (Keith 2026-10-31).
const reloadHud = new ReloadHud();
const healthBars = new HealthBars(scene, camera, () => bf.targets, player.team, V, bf.rules.world);
bf.targets.push(player);
bf.fx.own = player.sim.pos; // the effects budget keeps the local player's at full
const sim = player.sim;
// The expedition: POIs, salvage and swarm camps out in the sand, the at-risk list, fuel, the radar and the HUD.
const banditVat = await loadBanditVat().catch((e) => { console.warn("bandit bake not loaded, boxes instead:", e); return null; });
const loop = new ExpeditionLoop(V, field, bf, scene, camera, route, convoy, carry, player, { vat: banditVat, groundChanged: (x0, z0, x1, z1) => { groundGrid.invalidate(x0, z0, x1, z1); streamer.rebuildArea(x0, z0, x1, z1); deaths.groundChanged(x0, z0, x1, z1); escorts.invalidate(x0, z0, x1, z1); }, deaths });
const simHost = groundRec ? new SimHost(V, groundRec, route, (x, z) => field.heightExact(x, z)) : null;
if (simHost) app.hud.set("sim", () => simHost.line());
app.hud.set("ground grid", () => { const g = groundGrid.takeStats(); return field.grid ? `ground grid: ${g.reads} reads and ${g.made} heights worked out since this line was last read (${g.reads ? ((100 * g.made) / g.reads).toFixed(0) : 0}%)` : "ground grid: off (every read worked out)"; });
if (simHost) { simHost.terrain(streamer); if (bf.patch) simHost.detail(bf.patch); simHost.escorts(escorts, convoy); simHost.robots(loop.swarms.sw, SwarmCamps.SEED); simHost.infantry(loop.banditCamps.sw, 0, BanditCamps.SEED); simHost.deaths(deaths); }
// The convoy fights back (Keith 2026-11-01): the turrets and escorts fire (src/convoy/guard.ts), guardian mechs walk
// beside the cars (src/convoy/guardians.ts; bodies load in the background), and enemies steer out of the safe zone
// (src/convoy/safeZone.ts, in the loop).
const convoyGuns = new ConvoyGuns(bf, V, defence, escorts, escortBodies);
const guardians = new Guardians(bf, V, scene, toon, convoy, () => RampartBody.load(toon));
escorts.mechs = guardians.spots;
// Mechs carried knelt on the motor pool (src/convoy/deckMechs.ts; bodies load in the background).
const deckMechs = new DeckMechs(convoy, V, bf.field, scene, toon, () => RampartBody.load(toon));
// The summoner's units (Keith 2026-11-02): what the fitted summoner gear brings out (a replica bay on the pack, drone
// racks and swarm hives on the shoulders; ?summoner fits all three). Out on the sand they're with you (replicas built
// one at a time); picked up by the convoy they're dismissed (drones and the swarm at once, the replicas walk on a
// while), and summoned again once you're back on the sand. A swarm hive's key (1 or 2) throws the swarm and calls it
// back.
const summons = new Summons(bf, scene, V, field, player, enemiesOf(player.team), deaths, { look: toon });
const summonKeys = new SummonKeys(summons);
(window as unknown as { __summons: unknown }).__summons = { summons, bf, player };
// Enemies out there turn on your summons when they're nearer (src/summon/aggro.ts); replicas walk round the cars.
loop.summonPrey = new SummonPrey(summons, V);
if (summons.replicas) summons.replicas.blockers = (x, z, r) => {
  let px = x, pz = z, moved = false;
  for (const p of convoy.platforms) { const o = p.pushOut(px, pz, r); if (o) { px = o.x; pz = o.z; moved = true; } }
  const o = convoy.plough.pushOut(px, pz, r);
  if (o) { px = o.x; pz = o.z; moved = true; }
  return moved ? { x: px, z: pz } : null;
};
// For poking at from the console: window.__defence (the guns' shot counts, the guardians, the safe zone).
(window as unknown as { __defence: unknown }).__defence = { guns: convoyGuns, guardians, zone: loop.zone, defence };
/** Recovered or lost: back on the lead bay's set-down pad, repaired. */
function homeAboard() {
  carry.state = "walking"; carry.phase = ""; carry.attached = false; carry.armed = true; carry.ground.onDeck = false;
  const p = convoy.bays[0];
  player.reset(p.x, p.z, p.heading);
  carry.putAboard(sim, cranes[0]);
  airlift.reset();
  for (const c of cranes) c.calm();
  // The pilot (killed on foot, or out when the mech was lost) is back in the cockpit.
  foot.reset();
  streamer.fill(sim.pos.x, sim.pos.z);
}
loop.onHome = homeAboard;
// Targets for the soft lock and the weapons: every robot out there (asleep ones too: shooting one wakes its camp).
// They're in the battlefield's register (src/game/register.ts) with the player's mech, rebuilt once a tick.
bf.register.add(mechOwner("player", () => [player]));
loop.register(bf.register);
const enemies = enemiesOf(player.team);
// The player's weapons as in the combat labs (src/game/playerAim.ts): the arsenal, camera shake, blasts.
const shaker = new CameraShake();
// Striders in the field shake the camera (their slam, strike and footfalls).
loop.striders.sf.shake = (k) => shaker.add(k);
const { arsenal, draw: arsenalDraw } = fitArsenal(bf, player, V, toon, scene, enemies, shaker);
// The bandits may dive out of the mech's telegraphed shots (Keith 2026-10-31, src/game/bodyContact.ts).
loop.threatSource = { arsenal, wv: V };
// High value targets get their own Rampart (loaded on the first summon) and see the player's weapons for dodging.
loop.quests.setup({ look: toon, loadBody: () => RampartBody.load(toon), threat: () => loop.threatSource, summons: { values: V, deaths } });
// Fortress mechs (src/expedition/fortMechs.ts): a Rampart each, loaded when a fortress streams in; items rolled
// relative to the bay's loadout level, as the duel lab's rival.
loop.setupFortMechs({ look: toon, loadBody: () => RampartBody.load(toon), threat: () => loop.threatSource, summons: { values: V, deaths }, playerLevel: () => loadoutLevel(bayState.loadout) });
// For poking at from the console: window.__quests (the board, lairs, the HVT, the cable).
(window as unknown as { __quests: unknown }).__quests = loop.quests;
(window as unknown as { __loop: unknown }).__loop = loop;
(window as unknown as { __carry: unknown }).__carry = carry;
// No sand prints or dust from footfalls on the steel deck (they'd be left hanging in the air as it rolls on).
{
  const fall = sim.onFootfall, lift = sim.onLiftOff;
  sim.onFootfall = (f, k) => { if (!carry.ground.onDeck) fall?.(f, k); };
  sim.onLiftOff = (f, k) => { if (!carry.ground.onDeck) lift?.(f, k); };
}

// A launch drop lands heavily: the mech's own landing (src/game/mechUnit.ts) throws the sand, prints the feet and
// bangs; the drop adds a burst between the feet, a scuffed crater and a camera shake. Any other hard landing (off a
// dune crest) shakes the camera too.
carry.onTouchdown = (x, y, z, speed) => {
  const k = Math.min(1.6, speed / 7.7);
  const pv = carry.platform.vel;
  bf.dust.stomp(x, y, z, 2.4 * k, pv.x, pv.z);
  // A big strike (k >= 2) always leaves a dent.
  bf.marks.crater(x, z, Math.max(2, 5 * k));
  shaker.add(V.craneLandShake * k);
};
player.onLanding = (l) => { shaker.add(V.craneLandShake * Math.min(1.6, l.impact / 7.7)); };
// Destroyed mechs (yours, guardians, rivals) fall in the death physics; their slams shake the camera by how near they are.
bf.deaths = deaths;
bf.onThud = (at, k) => shaker.add(0.25 * k * Math.max(0, 1 - Math.hypot(at.x - player.sim.pos.x, at.z - player.sim.pos.z) / 60));
// Each sprinting footfall: a small shake (sprintShake).
player.onSprintStep = (k) => shaker.add(V.sprintShake * Math.min(1.5, k));

const iso = new IsoCamera(camera, canvas, V);
const keys = new Keys();
// The pilot on foot (docs/proposal-pilot.md): hold F to hop out (parked in a bay, or anywhere on the sand) and back
// in by the mech; he walks the sand and the convoy's decks, stairs and footbridges (the walkways ride the cars).
const walkable = new Walkable(field);
const ways = new ConvoyWalkways(convoy, walkable, V);
ways.update();
const foot = await OnFoot.create(V, walkable, player, iso, bf, scene);
// Your vitals and repair kits on Q (src/ui/vitalsHud.ts, src/game/repairUse.ts; Keith 2026-10-31).
const vitals = vitalsHud(V);
const kitCtl = new KitControl(player, foot, bf.sfx);
// Abilities on keys 3 and 4 and their heal zones (src/abilities/); a zone on a deck sits on the deck.
player.uid = "player";
const abilityCtl = new AbilityControl(player, foot, scene, (x, z) => walkable.floorBelow(x, z, sim.pelvis.y + 2).y, bf.sfx);
addRepairSounds(bf.sfx, () => V.kitSound);
const convoySound = new ConvoySound(bf.sfx, V);
foot.showHealth = false;
/** Was the crane armed when the pilot got out on the sand (it mustn't come for the empty mech; restored on getting in). */
let armedWhenOut = true;
// The bay screen (src/ui/bay.ts): opened at a bay terminal on foot (E), B anywhere as a lab shortcut.
const BAY_KEY = "pm2:convoy-lab:bay";
// ?drop=rarity[,level] (Keith 2026-10-28): start out on the sand and drop an item of that rarity (and level) ahead of the
// mech, again every few seconds; ?drop=all[,level] drops one of each rarity in turn. A bare ?drop is still the crane's drop.
const itemDrops: { rarity: Rarity; level?: number }[] = (() => {
  const [r, l] = (params.get("drop") ?? "").split(","), level = l ? Number(l) : undefined;
  if (r === "all") return RARITIES.map((rarity) => ({ rarity, level }));
  return (RARITIES as readonly string[]).includes(r) ? [{ rarity: r as Rarity, level }] : [];
})();
let dropT = 1.2, dropK = 0, bankedSeen = 0;
// A fresh bay fits the default mech (Keith 2026-10-30): a minigun on each hull mount, the missile pod on shoulder 1 and
// a belt feed on shoulder 2 (its key overdrives the right gun), the power pack; ?left= ?right= ?k1= ?k2= ?k3= (as in
// the weapons lab) fit those instead.
const kit: Pick = { left: "minigun", right: "minigun", k1: "missiles", k2: "beltfeed", k3: "pack" };
const kitFlagged = pickFromParams(kit, params);
const bayState: BayState = (!params.has("fresh") && loadBay(BAY_KEY)) || { loadout: loadoutFor(kit), stash: newBag(), cargo: newBag(), seed: (Date.now() % 1e9) | 1 };
if (kitFlagged) bayState.loadout = loadoutFor(kit);
// The Breaker sword (Keith 2026-11-01: the labs' work in the convoy): one goes into the stash once, saved or fresh, so it
// can be fitted to an arm in the bay (B: a held slot) without waiting for a drop.
{
  const GIVEN = "pm2:convoy-lab:sword-given";
  const has = [...Object.values(bayState.loadout), ...bayState.stash.items].some((it) => it?.base === "sword-light");
  if (!has && (params.has("fresh") || !localStorage.getItem(GIVEN))) {
    addTo(bayState.stash, makeItem("sword-light", "rare", "starter-sword"));
    localStorage.setItem(GIVEN, "1");
    saveBay(BAY_KEY, bayState);
  }
}
// What the convoy has banked and bought comes back from the save; ?unlock=all buys everything, ?bank=N sets the scrap.
loop.unlocks.load(bayState.unlocks);
loop.exp.bank.scrap = bayState.scrap ?? 0;
if (params.get("unlock") === "all") loop.unlocks.unlockAll();
if (params.has("bank")) loop.exp.bank.scrap = Number(params.get("bank")) || 0;
let savedScrap = loop.exp.bank.scrap;
function persist() {
  bayState.scrap = Math.floor(loop.exp.bank.scrap);
  bayState.unlocks = { ...loop.unlocks.levels };
  bayState.progress = progress.toJson();
  savedScrap = loop.exp.bank.scrap;
  saveBay(BAY_KEY, bayState);
}
saveOnLeave(persist);
let fitted: Resolved | null = null;
// The passive tree and survey (labs/convoy/progress.ts): T opens the tree; what it owns goes into every refit.
const progress = setupProgress({ V, loop, bayState, params, route, field, refit: () => { refit(); panel?.refresh(); }, save: () => persist() });
function refit() {
  const r = progress.apply(resolve(bayState.loadout, V));
  fitted = r;
  // Summoner gear (Keith 2026-11-02): the pack's replicas, the shoulders' drones and swarm.
  applyGear(V, r);
  bayState.cargo.capacity = cargoCapacity(V, r.cargoRackRows);
  loop.exp.capacity = V.cargoLimit ? bayState.cargo.capacity : Infinity;
  applyLoadout(player, r);
  // The sensor's seekers (its radar range already went into V.mechRadar through the loadout's values).
  loop.seeker.setModes(r.seekers);
  persist();
}
refit();
// The pickup card compares with what is fitted.
loop.loot.hud.fitted = () => Object.values(bayState.loadout);
// Tab cycles the sensor's seeker mode (shown on the radar and in the expedition HUD).
// Tab while driving with an enemy under the cursor: the target lock (or let go of it; src/game/targetLock.ts); Tab with
// nothing to lock still cycles the seeker.
let tabPressed = false;
addEventListener("keydown", (e) => { if (e.code === "Tab" && !bay.isOpen && !e.repeat) { e.preventDefault(); tabPressed = true; } });
// ?seek=scrap|wreck|rare|legendary: start on that mode if the sensor has it.
for (let i = 0; params.get("seek") && i < loop.seeker.modes.length && loop.seeker.mode !== params.get("seek"); i++) loop.seeker.cycle();
const bay = bayScreen({ state: bayState, tuning: V, onChange: () => { refit(); panel.refresh(); }, onOpen: () => inventory.close() });
// The inventory with the mech doll (Keith 2026-11-01): I anywhere, or a click on the HUD doll at the bottom right. Out in
// the field its cargo is the at-risk list (with the cargo limit); aboard, the bay's cargo list rides out at the launch.
const inventory = inventoryScreen({ state: bayState, tuning: V, exp: loop.exp, compactLevel: () => loop.unlocks.level("compactor"), scrapValueMul: () => loop.exp.scrapValueMul, onChange: () => { refit(); panel.refresh(); }, openBay: () => bay.open(), onOpen: () => bay.close(),
  bankScrap: (n) => { loop.exp.bank.scrap += n; persist(); shop.refresh(); } });
const doll = mechDollHud(V, () => inventory.toggle());
/** The bay's cargo list goes out with the mech: it joins the at-risk list at the launch; once out, it's off the list. */
function syncCarry() {
  if (loop.exp.state === "aboard") loop.exp.carryOut = bayState.cargo.items.map((item) => ({ kind: "item" as const, item, label: itemName(item) }));
  else if (bayState.cargo.items.length && bayState.cargo.items.some((i) => loop.exp.atRisk.some((l) => l.kind === "item" && l.item === i))) {
    bayState.cargo.items = bayState.cargo.items.filter((i) => !loop.exp.atRisk.some((l) => l.kind === "item" && l.item === i));
    persist();
  }
}
// The convoy's unlock shop: beside the bay screen at the terminal (U shows it on its own). Radar range and crane speed
// scale the sliders' values (kept as `base`, so a slider moved by hand is still the base).
const shop = convoyShop({
  unlocks: loop.unlocks, tuning: V, bank: loop.exp.bank, onChange: () => { applyUnlocks(); persist(); },
  // Repair kits (Keith 2026-10-31): they never refill by themselves; bought here, found in salvage.
  supplies: [{
    label: "Repair kit", tip: "Q in the mech: repairs part of the hull over a moment. On foot, hold Q beside the mech.",
    have: () => player.kits.count, max: () => V.kitMax, price: () => V.kitPrice,
    buy: () => { if (player.kits.count >= V.kitMax || loop.exp.bank.scrap < V.kitPrice) return false; loop.exp.bank.scrap -= V.kitPrice; player.kits.restock(1); return true; },
  }],
});
addEventListener("keydown", (e) => { if (e.code === "KeyU" && !e.repeat) shop.toggle(); });
const UNLOCK_RADAR_KEYS = ["convoyRadar"] as const;
const UNLOCK_CRANE_KEYS = ["craneSlew", "craneSlewAccel", "craneLuff", "craneLuffAccel", "craneHoist", "craneHoistAccel"] as const;
const unlockBase: Record<string, number> = {};
let appliedRadar = 1, appliedCrane = 1;
function applyUnlocks() {
  const rm = loop.unlocks.mul(V, "radar"), cm = loop.unlocks.mul(V, "crane");
  const Vk = V as unknown as Record<string, number>;
  for (const k of UNLOCK_RADAR_KEYS) { unlockBase[k] ??= Vk[k] / appliedRadar; Vk[k] = unlockBase[k] * rm; }
  for (const k of UNLOCK_CRANE_KEYS) { unlockBase[k] ??= Vk[k] / appliedCrane; Vk[k] = unlockBase[k] * cm; }
  appliedRadar = rm; appliedCrane = cm;
  loop.exp.scrapValueMul = loop.unlocks.mul(V, "compactor");
  panel?.refresh();
}
const terminals: ReturnType<typeof ways.terminals> = [];
let auto = !params.has("manual") && !params.has("onfoot") && !params.has("pad") && !params.has("heli");
/** ?heli=metres flies itself out once (WASD takes over). */
let heliAuto = heliOut > 0;
// Left click fires the left side's weapon, right click the right side's (both can be held); keys 1-3 the shoulder
// weapons; only while driving the mech (F is hold to hop out and back in, Keith 2026-10-26).
const buttons = new MouseButtons(canvas, () => { auto = false; });
let deployAsked = false, parkAsked = false;
// E held strips salvage out on the sand (E pressed still parks aboard); X held calls a recovery (Keith 2026-10-31: Q is the repair kit).
let eHeld = false, xHeld = false;
addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.code === "KeyE") { eHeld = true; auto = false; }
  if (e.code === "KeyX") { xHeld = true; auto = false; }
});
addEventListener("keyup", (e) => { if (e.code === "KeyE") eHeld = false; if (e.code === "KeyX") xHeld = false; });
addEventListener("blur", () => { eHeld = false; xHeld = false; });
// Space: dash the way WASD points (Keith 2026-10-25: the dash in every lab), on charges; keep holding to carry on into
// the sprint out on the sand (Keith 2026-10-26).
let dashPressed = false, spaceDown = false;
addEventListener("keydown", (e) => {
  if (e.code !== "Space" || e.repeat || typing(e)) return;
  e.preventDefault();
  dashPressed = true;
  spaceDown = true;
  auto = false;
});
addEventListener("keyup", (e) => { if (e.code === "Space") spaceDown = false; });
addEventListener("blur", () => { spaceDown = false; });
addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.repeat) return;
  if (e.code === "KeyG") { deployAsked = true; auto = false; }
  if (e.code === "KeyE") { parkAsked = true; auto = false; }
});

/** Start over: convoy at the origin, mech off to its left (or in the bay). */
function restart() {
  groundGrid.clear();
  loop.restart(0, 0);
  convoy.reset(0, 0);
  progress.reset();
  groundGrid.clear();
  patchQueue.length = 0;
  // ?crest[=metres]: the convoy clock moved on until the blade is that far short of a big dune crest.
  if (params.has("crest")) {
    const short = Number(params.get("crest")) || 18;
    let best = -1, at = 0;
    for (let tries = 0; tries < 30 && best < 260; tries++) {
      for (let s = route.blade + 20; s < route.end - V.bermCarry - 10; s += 2) {
        const c = route.wake.cutAt(s);
        if (c > best) { best = c; at = s; }
      }
      if (best < 260) { convoy.jump(route.s + 100); groundGrid.clear(); }
    }
    convoy.jump(route.s + (at - short - route.blade));
    groundGrid.clear();
  }
  escorts.reset();
  guardians.reset();
  for (const c of cranes) c.place();
  craters.clear();
  streamer.rebuildAll();
  const p = convoy.bay, at = p.toWorld(32, 0, V.craneMount + 25);
  carry.state = "walking"; carry.phase = ""; carry.attached = false; carry.armed = true; carry.ground.onDeck = false;
  player.reset(at.x, at.z, p.heading);
  for (const c of cranes) c.calm();
  airlift.reset();
  // Where the flags put the mech and the pilot (start.ts).
  if (placeStart({ V, params, loop, route, convoy, carry, cranes, airlift, player, foot, ways, drops: itemDrops.length > 0 }, syncCarry)) armedWhenOut = true;
  if (params.has("bay")) bay.open();
  // ?inv[=slot]: the inventory open (on that slot).
  if (params.has("inv")) { inventory.open(); const sl = params.get("inv") as SlotId; if ((SLOTS as readonly string[]).includes(sl)) inventory.select(sl); }
}

const roadKeys = new Set(["routeHalfWidth", "trainLanes", "trainLaneSide", "routeBlend", "routeLift", "routeRough", ...WAKE_PARAMS.filter((p) => p.onRelease).map((p) => p.key)]);
const shapeKeys = new Set([...TERRAIN_PARAMS, ...BIOME_PARAMS, ...ROCK_PARAMS, ...SHALLOWS_PARAMS].map((p) => p.key).concat(["chunkSize", "segments"]));
let selector: Selector | null = null;
let picking = false;
const panel = tweakPanel({
  id: "convoy-lab",
  title: "Convoy",
  tuck: true,
  params: PARAMS,
  values: V,
  defaults: DEFAULTS,
  actions: [
    { label: "Demo", onClick: () => { auto = !auto; }, active: () => auto },
    { label: "Launch (G)", onClick: () => { deployAsked = true; auto = false; } },
    { label: "Park (E)", onClick: () => { parkAsked = true; auto = false; } },
    { label: "Bay (B)", onClick: () => (bay.isOpen ? bay.close() : bay.open()), active: () => bay.isOpen },
    { label: "Tree (T)", onClick: () => progress.screen.toggle(), active: () => progress.screen.isOpen },
    { label: "Restart", onClick: () => restart() },
  ],
  topics: TOPICS,
  onFocus: () => { if (!picking) selector?.clear(); },
  onChange: (k) => {
    // A slider the unlocks scale: what was set is the new base (the shown value stays base × the unlock's step).
    if ((UNLOCK_RADAR_KEYS as readonly string[]).includes(k)) unlockBase[k] = (V as unknown as Record<string, number>)[k] / appliedRadar;
    if ((UNLOCK_CRANE_KEYS as readonly string[]).includes(k)) unlockBase[k] = (V as unknown as Record<string, number>)[k] / appliedCrane;
    groundGrid.clear();
    if (shapeKeys.has(k)) { field.update(); route.wake.clear(); streamer.rebuildAll(); }
    // The road reindexes itself (and works its berms out again) on its next step; the chunks need building again.
    if (roadKeys.has(k)) { route.wake.clear(); streamer.rebuildAll(); }
    // POI placement and the dunes under it: placed again (pads rebuilt with the chunks); camps placed again.
    if (shapeKeys.has(k) || POI_PARAMS.some((p) => p.key === k) || SITE_PARAMS.some((p) => p.key === k)) { loop.rebuild("sites"); streamer.rebuildAll(); }
    if (CAMP_PARAMS.some((p) => p.key === k) || BANDIT_PARAMS.some((p) => p.key === k) || COLUMN_PARAMS.some((p) => p.key === k) || FACTION_PARAMS.some((p) => p.key === k)) loop.rebuild("camps");
  },
});
applyUnlocks();
const regions = body.regions();
selector = new Selector(app, {
  items: pickables({ foot, bodies, look, loop, airliftDraw, defenceBody, guardians, craneBodies, bridges, escortBodies, deckMechs, ploughBody, regions, arsenal }),
  ground: { topic: "road", label: "Road and dunes", field },
  sky: { topic: "light", label: "Light and sky" },
  onPick: (topic) => { picking = true; panel.focus(topic); picking = false; },
});
const sel = selector;
installReport(app, "convoy", V, () => ({ selected: sel.selection, topic: panel.focused, mech: carry.label, pilot: `${foot.mount.state}${foot.sim.alive ? "" : " (dead)"} on ${foot.sim.on?.name ?? "the sand"}`, crane: carry.phase, convoyS: Math.round(route.s), expedition: loop.exp.state, fuel: Math.round(loop.fuel.left), home: Math.round(loop.home.eta), atRisk: loop.exp.scrapAtRisk, banked: loop.exp.bank.scrap }));
Object.assign(V, body.legValues());
panel.refresh();

const softAim = new SoftAim(scene, camera, canvas, field);

field.update();
restart();
/** What the camera follows: the mech, or (?watch=) a car, the gap ahead of a car, or an escort. */
const watch = params.get("watch");
function focus(out: THREE.Vector3) {
  if (watch === "plough") {
    const w = convoy.plough.toWorld(0, 0, PLOUGH_BASE_LENGTH / 2 + BLADE_AHEAD);
    return out.set(w.x, field.height(w.x, w.z), w.z);
  }
  const m = watch?.match(/^(gap|e)?(\d+)$/);
  if (m) {
    const i = Number(m[2]);
    if (m[1] === "e" && escorts.list[i]) return out.copy(escorts.list[i].sim.pos);
    const p = convoy.platforms[Math.min(i, convoy.platforms.length - 1)];
    if (m[1] === "gap" && p.follows >= 0) {
      const q = convoy.platforms[p.follows], a = q.toWorld(0, 0, -q.spec.length / 2), b = p.toWorld(0, 0, p.spec.length / 2);
      return out.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    }
    return out.set(p.x, p.y + p.deck, p.z);
  }
  return foot.focus(out) ?? out.set(sim.pelvis.x, sim.pelvis.y - 1.2, sim.pelvis.z);
}
const follow = focus(new THREE.Vector3());
iso.snap(follow);
if (params.has("zoom")) iso.setDistance(Number(params.get("zoom")));
const stick = new THREE.Vector3(), shoulder = new THREE.Vector3();
let clock = 0;

const demoCmd = convoyDemo({ V, params, carry, player, loop });

const costs = new Costs();
bf.costs = costs;
// For shots: ?bigclose[=metres] puts an excavator that far ahead of the mech with the cursor held on one of its
// buckets and both guns firing (the lock should take its chassis); ?raid sends a raid at once.
const bigClose = params.has("bigclose");
if (bigClose) {
  const h = sim.heading, d = Number(params.get("bigclose")) || 8;
  loop.swarms.addGroup("test:big", 1, sim.pos.x + Math.sin(h) * d, sim.pos.z + Math.cos(h) * d, { mid: 0, big: 1 });
}
if (params.has("raid")) loop.threats.raidNow = true;
const footPt = new THREE.Vector3();
function holdOnBucket() {
  const sw = loop.swarms.sw;
  for (let i = 0; i < sw.hi; i++) {
    if (sw.kind[i] !== BIG || sw.state[i] >= DOWN) continue;
    const r = canvasRect(canvas), f = i * WALK_LEGS + 1;
    footPt.set(sw.footX[f], sw.footY[f], sw.footZ[f]).project(camera);
    buttons.mouse = { x: r.left + (footPt.x + 1) / 2 * r.width, y: r.top + (1 - footPt.y) / 2 * r.height };
    buttons.left = buttons.right = true;
    return;
  }
}

/** ?nocull: the convoy's cosmetic parts posed every frame even off the screen (perf comparison). */
const noCull = params.has("nocull");
/** ?holdf=seconds: F held from the start (headless shots of getting out). */
const holdF = Number(params.get("holdf") ?? 0);
// ?bench: the same scene played with the sim worker and with ?noworker, measured, side by side (src/core/bench.ts).
runBench(app.hud, [{ label: "worker", flag: "" }, { label: "noworker", flag: "noworker" }]);
app.onTick((rawDt) => {
  // The ground grid: on or off by its slider, its heights aged by the tick.
  field.grid = V.groundGrid > 0.5 && !gridOff ? groundGrid : null;
  groundGrid.ttl = Math.max(1, Math.round(V.groundGridTtl / Math.max(1e-3, rawDt)));
  groundGrid.tick();
  if (bigClose) holdOnBucket();
  // A heavy melee hit slows the fight a moment (src/game/hitStop.ts).
  const dt = rawDt * hitStop.dtScale(rawDt);
  clock += dt;
  costs.begin();
  bf.register.rebuild();
  costs.mark("register");
  keys.move(camera, stick);
  if (keys.has("KeyR")) player.upper.resupply();
  const fHeld = keys.has("KeyF") || clock < holdF;
  if (stick.lengthSq() > 0 || fHeld) auto = false;
  let cmd: MoveCommand = { x: 0, z: 0, sprint: false };
  let aim: Aim | null = null, cursor: Aim | null = null, pointer: Aim | null = null, shotAt: Aim | null = null;
  let trigger: Trigger = false;
  let lock: Lock | null = null;
  // Shoulder weapon keys 1-4: hold to paint, release to fire.
  let held: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  // Out of the mech (getting out, on foot, getting in): WASD walks the pilot; the mech stands where it was left and
  // its weapons don't fire.
  const driving = foot.driving;
  player.piloted = driving;
  if (auto) { cmd = demoCmd(dt); aim = cursor = loop.demoAim; trigger = loop.demoTrigger; }
  else if (driving) {
    if (stick.lengthSq() > 0) cmd = { x: stick.x, z: stick.z, sprint: keys.sprint };
    // Soft lock as in the combat labs: the enemy under the cursor (a tall walker by its body, or the sand among its
    // feet), else the one nearest the line of fire; led by its motion, the rounds straight at it.
    let change: string | null = null;
    ({ cursor, pointer, aim, shotAt, lock, change } = softAim.pick(buttons.mouse, bf.register, enemies, sim.pos, V, tabPressed));
    if (tabPressed && !change) loop.seeker.cycle();
    tabPressed = false;
    trigger = [buttons.left, buttons.right];
    held = [keys.has("Digit1"), keys.has("Digit2"), keys.has("Digit3"), keys.has("Digit4")];
  }
  if (tabPressed) { tabPressed = false; loop.seeker.cycle(); }
  if (!driving) softAim.release();
  // Weapons work only out on the sand (not on the deck, hanging or parked).
  // Clamped in the pickup's cradle: no driving, no guns.
  if (loop.padCall.clamped) { cmd = { x: 0, z: 0, sprint: false }; trigger = false; }
  // Towing a hulk (src/quests/tow.ts): slower, no sprint, no dash.
  if (loop.quests.noSprint) { const k = loop.quests.moveScale; cmd = { x: cmd.x * k, z: cmd.z * k, sprint: false }; dashPressed = false; }
  if (sel.active || (carry.state !== "walking" && carry.state !== "inRange")) { trigger = false; held = [false, false, false, false]; }
  player.keys = held;
  player.clickAim = !auto;
  player.cursor = cursor ? (player.cursor ?? new THREE.Vector3()).set(cursor.x, field.height(cursor.x, cursor.z), cursor.z) : null;
  player.lock = lock?.target ?? null;
  if (deployAsked) {
    deployAsked = false;
    // Over the side the aim is on (left if no aim).
    const p = convoy.bay;
    const side = aim ? (p.toLocal(aim.x, aim.z).x >= 0 ? 1 : -1) : 1;
    if (driving) carry.deploy(sim, side);
  }
  // E: parks or stands the mech while driving; on foot, uses a bay terminal within reach.
  ways.terminals(terminals);
  const fp = foot.sim.pos;
  const term = foot.walking ? terminals.find((t) => Math.hypot(t.x - fp.x, t.z - fp.z) < V.pilotTerminalReach && Math.abs(t.y - fp.y) < 1.5) : undefined;
  if (parkAsked) {
    parkAsked = false;
    if (driving) carry.togglePark(sim);
    else if (term) { if (bay.isOpen) bay.close(); else bay.open(); }
  }
  // Holding F: where may the pilot get out? On the sand anywhere; aboard, only parked in a bay (F there parks it first).
  const onSandNow = carry.state === "walking" || carry.state === "inRange";
  const aboardNow = carry.state === "aboard" || carry.state === "parked";
  let blockOut: string | null = null;
  if (carry.state === "aboard") blockOut = carry.spot?.kind === "park" ? null : "walk into a parking bay first";
  else if (carry.state === "parked") blockOut = carry.phase === "rise" ? "the mech is standing up" : null;
  else if (!onSandNow) blockOut = carry.state === "landing" ? "keep pace first" : carry.state === "airlifted" ? "the quadcopter has the mech" : "the crane has the mech";
  else if (player.dash.active) blockOut = "mid-dash";
  else if (player.bound.on) blockOut = "mid-sprint";

  // Convoy, crane and carry at 120 Hz; the walker steps once for the frame (it substeps itself) unless held.
  const sub = Math.max(1, Math.ceil(dt * 120));
  let out: MoveCommand | null = cmd;
  // Escorts steer round the mech when it's on the sand (not on the deck or hanging from the crane).
  const mechOnSand = carry.ground.onDeck || carry.attached ? null : sim.pos;
  // The helipad's quadcopter: H calls it on the pad and drops the mech in the air; WASD steers it (?heli=m: flown out).
  const heliCmd: AirliftCommand = heliOut > 0 && heliAuto ? Airlift.autopilot(airlift, heliOut, { x: Math.cos(convoy.bays[0].heading), z: -Math.sin(convoy.bays[0].heading) })
    : { x: stick.x, z: stick.z, call: keys.has("KeyH") && !bay.isOpen && !sel.active };
  for (let i = 0; i < sub; i++) {
    convoy.update(dt / sub);
    out = carry.update(dt / sub, sim, cmd);
    if (airlift.step(dt / sub, sim, carry, heliCmd, loop.exp.bank, driving)) out = null;
    costs.mark("convoy");
    // The pilot rides and walks the walkways as they are after this step's move.
    ways.update();
    foot.walk(dt / sub, stick, keys.sprint, ways.pushOut.bind(ways));
    costs.mark("pilot");
    escorts.update(dt / sub, mechOnSand);
    costs.mark("escorts");
    if (!escorts.remote) for (const e of escorts.list) trail.car(e, e.sim, e.moved, e.kind === "technical" ? 0.45 : 0.6);
    costs.mark("trail");
  }
  // From the worker: the ground moved under each escort since the last snapshot, once a frame.
  if (escorts.remote) for (const e of escorts.list) { trail.car(e, e.sim, e.moved, e.kind === "technical" ? 0.45 : 0.6); e.moved = 0; }
  trail.update(convoy.platforms);
  costs.mark("trail");
  // The crawler tracks heard from the nearest car (Keith 2026-11-05).
  convoySound.update(convoy.platforms, convoy.bay.speed, foot.mount.onFoot ? foot.sim.pos : sim.pelvis);
  // ?threat: a marker circling the train 60 m out, for the turrets to track (and shoot at).
  if (threatOn) {
    const mid = convoy.platforms[Math.floor(convoy.platforms.length / 2)], a = clock * 0.15;
    threatMark.position.set(mid.x + Math.sin(a) * 60, mid.y + 6, mid.z + Math.cos(a) * 60);
  }
  // The convoy's turrets, escort guns and guardians all pick from the same list of threats near the train.
  const threats = threatOn ? [threatMark.position] : loop.turretThreats(96);
  costs.mark("turret threats");
  defence.target(threats);
  defence.update(dt);
  costs.mark("turrets");
  convoyGuns.target(threats);
  convoyGuns.update(dt);
  costs.mark("escort guns");
  guardians.update(dt, threats);
  costs.mark("guardians");
  // A mech walking on the deck rides it: the platform's motion this frame first, then its own step, kept on the deck.
  carry.ride(sim);
  if (out) {
    // Dash only while the mech walks free (on the sand or the deck), not hanging, parked, falling or in the forced follow.
    const free = driving && (carry.state === "walking" || carry.state === "inRange" || carry.state === "pickup" || carry.state === "aboard" || carry.state === "launching");
    if (dashPressed && free) {
      // With no keys held, dash the way the legs face.
      if (stick.lengthSq() > 0.01) player.tryDash(stick.x, stick.z);
      else player.tryDash(Math.sin(sim.heading), Math.cos(sim.heading));
    }
    // The sprint on the sand, and on the deck when its sides are open (Keith 2026-10-31: sprint off the side); the crane's
    // states keep the mech at a walk.
    player.dashHold = spaceDown && !auto && free && !loop.quests.noSprint && (carry.state === "walking" || carry.state === "inRange" || (carry.state === "aboard" && V.deckOpenSides > 0.5));
    player.step(dt, out, aim, trigger, shotAt ?? aim);
    carry.keep(sim);
    // (Not while falling: a mech that walked off a side starts inside the footprint and flies clear of it by itself.)
    if (!carry.ground.onDeck && carry.state !== "falling" && V.convoyPush > 0.5) {
      for (const p of convoy.platforms) { const o = p.pushOut(sim.pos.x, sim.pos.z, MECH_PUSH_R); if (o) { sim.pos.x = o.x; sim.pos.z = o.z; } }
      const o = convoy.plough.pushOut(sim.pos.x, sim.pos.z, MECH_PUSH_R);
      if (o) { sim.pos.x = o.x; sim.pos.z = o.z; }
    }
  } else {
    // Held by the crane or parked: the guns still track the aim, the body is posed from the hold.
    body.shoulderLine(shoulder);
    player.upper.update(dt, sim.heading, shoulder, aim, false);
    body.update(sim, player.upper);
  }

  dashPressed = false;
  costs.mark("mech");

  // The summons: with you on the sand, dismissed aboard (src/summon/summons.ts).
  // Counts and build times come from the fitted gear (over any saved slider).
  if (fitted) applyGear(V, fitted);
  summons.setActive(carry.state === "walking" || carry.state === "inRange");
  // A swarm hive's key sends and recalls the swarm, a drone rack's is a drone strike (src/summon/summonKeys.ts).
  { const can = driving && !bay.isOpen; summonKeys.update(fitted, keys.has("Digit1") && can, keys.has("Digit2") && can); }
  summons.update(dt);
  if (V.repCount || V.droneCount || V.swarmCount) app.hud.set("summons", () => summons.hud());
  costs.mark("summons");

  // Getting out and in: the mount, the field kneel or the bay's park, the crane kept off an empty mech on the sand.
  const kitPrompt = kitCtl.update(dt, keys.has("KeyQ") && !bay.isOpen, auto);
  abilityCtl.update(dt, keys.has("Digit3") && !bay.isOpen, keys.has("Digit4") && !bay.isOpen, auto);
  const termPrompt = term ? `Press <b>E</b>: bay terminal (fit parts, stash)${bay.isOpen ? " · open" : ""}` : "";
  const prompt = [termPrompt, kitPrompt].filter(Boolean).join("<br>");
  foot.update(dt, { hold: fHeld && !auto, stick, run: keys.sprint, blockOut, knelt: aboardNow ? carry.settled : undefined, prompt, walkHere: false, pushOut: ways.pushOut.bind(ways) });
  if (foot.event === "kneel" && carry.state === "aboard") carry.togglePark(sim);
  if (foot.event === "kneel" && onSandNow) armedWhenOut = carry.armed;
  if (foot.event === "in") {
    if (carry.state === "parked" && carry.phase === "settle") carry.togglePark(sim);
    if (carry.state === "walking") carry.armed = armedWhenOut;
  }
  if (!foot.driving && onSandNow) { carry.armed = false; if (carry.state === "inRange") carry.state = "walking"; }
  // Killed where no expedition ends it (aboard): back in the cockpit after a moment.
  if (!foot.sim.alive && foot.deadFor > 3 && loop.exp.state !== "lost") homeAboard();
  costs.mark("pilot");
  // (Cars well off the screen skip their tracks and their knelt mechs; ?nocull: everything every frame.)
  const view = noCull ? undefined : bf.view;
  for (const b of bodies) b.update(view);
  deckMechs.update(view);
  for (const c of craneBodies) c.update();
  spans = bridgeSpans(convoy.platforms, V, spans);
  bridges.update(spans, dt);
  escortBodies.update();
  defenceBody.update();
  ploughBody.update();
  ploughFx.update(dt);
  costs.mark("convoy bodies");
  // The ground behind the plough's blade, patched in place under a small budget.
  patchSome(1.5);
  costs.mark("plough patch");

  softAim.draw(driving ? pointer ?? cursor : null, lock, player.upper.onTarget && (!player.gunsOff || player.armsFree[0] || player.armsFree[1]));
  reloadHud.update(buttons.mouse, player.upper, driving && player.alive);
  healthBars.update(rawDt);

  // The battlefield's sim tick here; its effects and drawing once per drawn frame (onFrame below; architecture stage 6a).
  bf.tick(dt, look);
  arsenalDraw.update();
  app.hud.set("weapons", () => arsenal.controls().join(" · "));
  // The expedition: POIs and salvage, swarm camps (the robot sim), fuel, the way home, the radar and its HUD.
  loop.update(dt, {
    eHeld, recallHeld: xHeld, jHeld: keys.has("KeyJ"), demo: auto, mark: (st) => costs.mark(st), canvas, night: look.night,
    pilot: foot.mount.onFoot ? {
      onFoot: true, alive: foot.sim.alive, x: fp.x, z: fp.z, prey: (x, z) => foot.quarry.pick(x, z), notice: V.pilotNotice,
      reach: V.pilotReach, rate: V.pilotStripRate, noise: V.pilotStripNoise,
    } : undefined,
  });
  progress.tick(dt, foot.mount.onFoot ? fp.x : sim.pelvis.x, foot.mount.onFoot ? fp.z : sim.pelvis.z);
  app.hud.set("expedition", () => loop.line + ` · pads ${loop.pads.near(sim.pelvis.x, sim.pelvis.z, 3000).length} within 3 km, pickup ${loop.padCall.state}, bank ${Math.floor(loop.exp.bank.scrap)}, unlocks ${Object.entries(loop.unlocks.levels).map(([k, n]) => k + n).join(" ") || "none"}`);
  app.hud.set("contracts", loop.quests.line);
  // Craters slump and heal; the ground they changed is patched once; the dead fall.
  craters.update(dt, groundChanged);
  flushGround();
  costs.mark("craters");
  deaths.follow(sim.pos.x, sim.pos.z);
  deaths.step(dt);
  deadDraw.update();
  costs.mark("deaths");
  // This frame's ground changes to the sim worker (and a few points to check its copy at).
  simHost?.frame(sim.pelvis.x, sim.pelvis.z);
  costs.mark("simworker");
  app.hud.set("deaths", () => `bodies ${deaths.dead.length} (${deaths.liveCount} moving) · craters ${craters.count}${craters.pending ? ` (${craters.pending} big on their way)` : ""}, ${craters.stats.restarts} started over, ${craters.stats.rushed} rushed`);
  // The shop shows with the bay screen; the bank moving (banked, a fee) redraws it and is saved.
  shop.sync(bay.isOpen);
  if (loop.exp.bank.scrap !== savedScrap) { persist(); shop.refresh(); }
  // Banked items go into the bay stash; ?drop drops its items ahead of the mech while out.
  for (; bankedSeen < loop.exp.bank.items.length; bankedSeen++) { addTo(bayState.stash, loop.exp.bank.items[bankedSeen]); saveBay(BAY_KEY, bayState); }
  if (itemDrops.length && loop.exp.state === "out" && (dropT -= dt) <= 0) {
    const d = itemDrops[dropK++ % itemDrops.length];
    loop.loot.force(d.rarity, sim.pelvis.x, sim.pelvis.z, sim.heading, d.level);
    dropT = d.rarity === "legendary" ? 4 : 2.5;
  }
  // The helipad airlift: its notes, its line on the screen, the pad and the quadcopter.
  for (const e of airlift.events) {
    if (e.type === "called") loop.hud.note(`Airlift · ${e.fee} scrap · WASD steers, H drops you`, "#8fd0ff", 4);
    else if (e.type === "refused") loop.hud.note(`Not enough in the bank for the airlift (${e.have} of ${e.need})`, "#ffb09a", 4);
    else if (e.type === "dry") loop.hud.note("The bank is dry: dropping you here", "#ffb09a", 4);
    else if (e.type === "dropped") loop.hud.note(`Dropped ${(Math.hypot(e.x - convoy.bays[0].x, e.z - convoy.bays[0].z) / 1000).toFixed(2)} km out · ${e.paid} scrap`, "#8fd0ff", 4);
  }
  airlift.events.length = 0;
  if (airlift.state === "leave" || stick.lengthSq() > 0) heliAuto = false;
  airliftHud.update(airlift, Math.hypot(sim.pos.x - convoy.bays[0].x, sim.pos.z - convoy.bays[0].z), loop.exp.bank.scrap);
  airliftDraw.update(dt, airlift, convoy.bays[0]);
  app.hud.set("airlift", () => `airlift: ${airlift.state}${airlift.onPad ? " (on the helipad)" : ""} · ${(airlift.km * 1000).toFixed(0)} m flown, ${airlift.paid} scrap this trip · quadcopter at ${airliftDraw.copterAt.x.toFixed(0)}, ${airliftDraw.copterAt.y.toFixed(0)}, ${airliftDraw.copterAt.z.toFixed(0)}`);

  const p = convoy.bay;
  app.hud.set("convoy", () => `convoy ${p.speed.toFixed(1)} m/s heading ${((p.heading * 180) / Math.PI).toFixed(0)}° · ${convoy.platforms.length} cars over ${convoy.length.toFixed(0)} m · ${spans.length} footbridges · ${escorts.list.length} escorts · pipe runs ${bodies.reduce((a, b) => a + b.pipeRuns, 0)} · ruts ${trail.ruts} · road ${route.count} points · ground chunks pending ${streamer.stats.pending}`);
  const pl = convoy.plough;
  app.hud.set("plough", () => `plough: cut ${pl.cut.toFixed(0)} m² at the blade · moving ${pl.rate.left.toFixed(0)} / ${pl.rate.right.toFixed(0)} m³/s left / right (load ${(ploughFx.load[0] * 100).toFixed(0)}% / ${(ploughFx.load[1] * 100).toFixed(0)}%) · patched ${patchVerts} vertices in ${patchMs.toFixed(2)} ms, ${patchQueue.length} boxes waiting · wake stations ${route.wake.computed}`);
  app.hud.set("pilot", foot.driving ? "" : `pilot: ${foot.mount.state}${foot.sim.alive ? "" : " (killed)"} · health ${Math.round(foot.sim.health)}/${V.pilotHealth}${foot.mount.onFoot ? ` · on ${foot.sim.on?.name ?? "the sand"} · ${foot.toMech.toFixed(1)} m from the mech (F within ${V.pilotRange})` : ""}`);
  app.hud.set("mech", () => `mech: ${carry.label}${carry.state === "inRange" ? ` (${Math.max(0, V.craneDwell - carry.timer).toFixed(1)} s)` : ""} · ${carry.distance(sim).toFixed(0)} m from the crane (range ${V.craneRange})${auto ? " · demo" : ""}`);
  energyHud().update(player.dash, foot.driving);
  reactorHud().update(player.reactor, foot.driving && player.upper.guns.some((g) => g.enabled && isEnergy(g.stats?.cls)), arsenal.energy.need(), arsenal.energy.underpowered());
  vitals.hideActions = bay.isOpen || inventory.isOpen;
  vitals.update(dt, { ...kitCtl.view(), abilities: abilityCtl.view(), keys: [...arsenal.keySlots(), ...summonKeys.slots(fitted, !!player.gunsOff)], healing: abilityCtl.healing(foot.driving ? player.uid : "pilot") }, player.hits, camera, sim.pelvis);
  if (vitals.lowNow) kitCtl.warn();
  // The mech doll (one hull pool for now: every part shows the hull's share) and the cargo under it.
  syncCarry();
  loop.exp.capacity = V.cargoLimit ? bayState.cargo.capacity : Infinity;
  loop.exp.sizing = cargoSizing(V, loop.unlocks.level("compactor"));
  inventory.update(dt);
  const lo = bayState.loadout, isOut = loop.exp.state === "out";
  doll.update(dt, {
    parts: partsFromHull(player.health / Math.max(1, player.maxHealth), { sensor: !!lo.sensor, pack: !!lo.pack, armL: !!lo.mountL, armR: !!lo.mountR }),
    cargo: isOut ? { load: loop.exp.load, capacity: loop.exp.capacity, scrap: loop.exp.scrapAtRisk, items: loop.exp.itemsAtRisk, warn: V.cargoWarn }
      : { load: bagCells(bayState.cargo, loop.exp.sizing), capacity: V.cargoLimit ? bayState.cargo.capacity : Infinity, scrap: 0, items: bayState.cargo.items.length, warn: V.cargoWarn },
    onFoot: !foot.driving,
  });
  const dashDots = "●".repeat(player.dash.charges) + "○".repeat(Math.max(0, Math.round(V.dashCharges) - player.dash.charges))
    + (V.boostFuel > 0 ? ` booster ${"▮".repeat(Math.round(10 * player.dash.fuel / V.boostFuel)).padEnd(10, "▯")}` : "");
  app.hud.set("dash", () => `dash ${dashDots} (Space)${player.bound.on ? ` · sprint ${sim.speed.toFixed(1)} m/s` : " · hold Space to sprint"} · hull ${Math.max(0, Math.round(player.health))}/${player.maxHealth} · ammo L ${player.upper.guns[0].ammo} R ${player.upper.guns[1].ammo}${lock ? ` · lock on ${lock.how === "cursor" ? "cursor" : lock.how === "held" ? "target (Tab)" : "line of fire"}` : ""} · hits body ${loop.swarms.target.partHits[0]}, legs ${loop.swarms.target.partHits[1]}, feet ${loop.swarms.target.partHits[2]}`);
  const crane = carry.crane;
  app.hud.set("crane", () => `crane: ${crane.platform.spec.name} · ${carry.phase && carry.state !== "parked" ? carry.phase : "stowed"} · slew ${((crane.slew * 180) / Math.PI).toFixed(0)}° · reach ${crane.radius.toFixed(1)} m · rope ${crane.hoist.toFixed(1)} m · swing ${crane.swingOffset.toFixed(2)} m · picked up ${carry.pickups}, launched ${carry.deploys}, parked ${carry.parks}${bf.sfx.running ? "" : " · click for sound"}`);
});

// Once per drawn frame, after the frame's ticks (src/core/clock.ts, 60 Hz): the camera, the ground streaming, the light
// and the battlefield's effects and drawing. Mechs, vehicles and swarms are drawn between their last two ticks by the
// app (src/look/treeInterp.ts); the camera's target is blended the same way, so it glides with the drawn mech.
const focusPrev = new THREE.Vector3(), focusCur = new THREE.Vector3(), focusDrawn = new THREE.Vector3();
let focusTicks = 0;
app.onTick(() => { focusPrev.copy(focusCur); focusCur.copy(focus(focusDrawn)); if (focusTicks++ === 0) focusPrev.copy(focusCur); });

app.onFrame((rawDt, alpha) => {
  if (app.clock.ran === 0) costs.begin();
  const fdt = rawDt * hitStop.now();
  follow.lerp(focusTicks > 1 ? focusDrawn.lerpVectors(focusPrev, focusCur, alpha) : focus(new THREE.Vector3()), Math.min(1, rawDt * 6));
  // Out on the sand the camera leads the mech at speed (the sprint).
  iso.update(follow, rawDt, foot.driving && (carry.state === "walking" || carry.state === "inRange") ? { x: sim.vel.x + sim.skid.x, z: sim.vel.z + sim.skid.z } : undefined);
  shaker.apply(camera, rawDt, V.shakeDecay);
  toon.update(camera, canvas.clientHeight);
  costs.mark("camera");
  streamer.update(follow.x, follow.z);
  costs.mark("ground");
  const camDist = camera.position.distanceTo(follow);
  look.update(follow, camDist + V.radius * V.chunkSize, Math.max(1, camDist / 40), fdt);
  costs.mark("light");
  bf.frame(fdt, camera, look);
  costs.mark("effects");
  costs.end(app.hud);
});
