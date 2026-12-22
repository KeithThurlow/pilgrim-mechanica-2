// The expedition loop wired into the convoy lab (glue; the rules live in expedition.ts, fuel.ts, returnPoint.ts and
// radar.ts): POIs and salvage out in the sand (sites.ts), swarm camps (swarmCamps.ts), the state machine fed from the
// crane's states (dropped on the sand = launched, gripped by the crane = picked up, banked), fuel burnt from what the
// mech does, the return point and the fuel warning, the radar scope and the HUD, the fade and the trip home.
import * as THREE from "three/webgpu";
import type { Param } from "../core/tweaks";
import type { DuneField } from "../world/terrain";
import type { Battlefield } from "../game/battlefield";
import type { MechUnit } from "../game/mechUnit";
import type { ConvoyRoute } from "../convoy/route";
import type { Convoy } from "../convoy/platform";
import type { CraneCarry } from "../convoy/carry";
import type { MoveCommand } from "../mech/walker";
import type { Aim } from "../mech/upper";
import { ROBOT_DEFAULTS, ROBOT_PARAMS, DOWN } from "../combat/robots";
import { INFANTRY_DEFAULTS, INFANTRY_PARAMS } from "../combat/infantry";
import { BANDIT_LOOK_DEFAULTS, BANDIT_LOOK_PARAMS } from "../combat/infantryDraw";
import type { BanditVatData } from "../combat/banditVat";
import { WARBAND_DEFAULTS, WARBAND_PARAMS } from "../combat/warband";
import { BanditField, BANDIT_DEFAULTS, BANDIT_PARAMS, BANDIT_GROUPS } from "./banditCamps";
import { WarColumns, COLUMN_DEFAULTS, COLUMN_PARAMS } from "./warColumns";
import { BanditCamps, WarBands } from "./humans";
import { Fortresses, FORT_LIFE_DEFAULTS, FORT_LIFE_PARAMS } from "./fortresses";
import { Hubs, HUB_LIFE_DEFAULTS, HUB_LIFE_PARAMS } from "./hubs";
import type { RivalSetup } from "../game/fieldRival";
import { Skirmishes, packSource, aftermathSite, clashDrops } from "./fights";
import { FACTION_DEFAULTS, FACTION_PARAMS, FACTION_GROUPS, Relations, FightDirector, type FightGroup } from "../game/factions";
import { FLAG, KIND, type Register } from "../game/register";
import { ROBOT_TEAR_DEFAULTS, ROBOT_TEAR_PARAMS } from "../combat/robotTearFx";
import { POI_PARAMS } from "../world/pois";
import { SITE_PARAMS } from "../pois/kinds";
import { SALVAGE_PARAMS } from "../pois/salvage";
import { SALVAGE_FX_PARAMS } from "../pois/salvageDraw";
import { Expedition, EXPEDITION_DEFAULTS, EXPEDITION_PARAMS, ON_SAND as SAND } from "./expedition";
import { Fuel, FUEL_DEFAULTS, FUEL_PARAMS, fuelWarning } from "./fuel";
import { returnPoint, craneTracks, clock, RETURN_DEFAULTS, RETURN_PARAMS, type ReturnPoint, type CraneTrack } from "./returnPoint";
import { RadarZoom, RADAR_DEFAULTS, RADAR_PARAMS, linked, radarPicture, type RadarWorld } from "./radar";
import { Seeker, SEEKER_DEFAULTS, SEEKER_PARAMS, seekNearest } from "./seekers";
import { RadarDraw } from "./radarDraw";
import { RadarSound } from "./radarSound";
import { CampField, CAMP_DEFAULTS, CAMP_PARAMS } from "./camps";
import { SwarmCamps, SWARM_CAMP_DEFAULTS, SWARM_CAMP_PARAMS } from "./swarmCamps";
import { DroidCamps, DROID_CAMP_DEFAULTS, DROID_CAMP_PARAMS, DROID_CAMP_GROUP } from "./droidCamps";
import { StriderCamps, STRIDER_CAMP_DEFAULTS, STRIDER_CAMP_PARAMS, STRIDER_CAMP_TOPIC } from "./striderCamps";
import { CrusherSites, CRUSHER_SITE_DEFAULTS, CRUSHER_SITE_PARAMS, CRUSHER_SITE_TOPIC } from "./crusherSites";
import { DROID_ALL_DEFAULTS, DROID_PARAMS, DROID_GROUPS } from "../combat/droids";
import { FieldSites, SITES_DEFAULTS, SITES_PARAMS, roadBlocks } from "./sites";
import { ExpeditionHud, type ThreatHud } from "./expeditionHud";
import { DepthField, DEPTH_DEFAULTS, DEPTH_PARAMS, DEPTH_GROUP, SMALL_GROUP, shareK, convoyDepth, dangerOf, scaled } from "./depth";
import { PadField, PadCaller, PAD_DEFAULTS, PAD_PARAMS, PAD_GROUP, PAD_PLACE_GROUP, padQuote, quoteText, type Pad, type Quote, type CallState } from "./pads";
import { PadDraw } from "./padDraw";
import { Unlocks, UNLOCK_DEFAULTS, UNLOCK_PARAMS, UNLOCK_GROUP } from "./unlocks";
import { ThreatField, THREAT_DEFAULTS, THREAT_PARAMS, THREAT_GROUPS, type ThreatEvent } from "./threats";
import { Pacing, PACE_DEFAULTS, PACE_PARAMS, PACE_GROUP, POINTS } from "./pacing";
import { LanceField, LANCE_DEFAULTS, LANCE_PARAMS, LANCE_GROUPS, type LanceEvent } from "./lances";
import { FieldMechs } from "./fieldMechs";
import { ThreatMarks, type Mark } from "./threatMarks";
import type { Prey } from "../pilot/quarry";
import { FieldLoot, FIELD_LOOT_DEFAULTS, FIELD_LOOT_PARAMS } from "./loot";
import { Hulks, HULK_DEFAULTS, HULK_PARAMS, HULK_GROUP, hulkParts, type Hulk } from "./hulks";
import { MECH_RIFF_GROUP } from "../audio/mechRiff";
import { SalvagePanel } from "../ui/salvagePanel";
import { HulksDraw, HULK_FX_DEFAULTS, HULK_FX_PARAMS } from "./hulksDraw";
import type { Item } from "../items/item";
import { itemName, type Drop } from "./drops";
import { KitOrbs } from "./kitOrbs";
import { KitOrbsDraw } from "./kitOrbsDraw";
import { banditThreat } from "./threat";
import type { LootValues } from "../items/generate";
import { levelPower } from "../items/level";
import { BodyContact } from "../game/bodyContact";
import type { DeathPhysics } from "../physics/deaths";
import { sampleBankOf } from "../audio/sampleBank";
import { robotRagdolls, banditRagdolls } from "./ragdolls";
import type { Arsenal } from "../weapons/arsenal";
import type { WeaponValues } from "../weapons/tuning";
import type { Raider } from "../combat/warband";
import { mechOwner } from "../game/registerOwners";
import { QuestLoop, QUEST_DEFAULTS, QUEST_PARAMS, QUEST_GROUPS } from "../quests/questLoop";
import { SafeZone, SAFE_DEFAULTS, SAFE_PARAMS } from "../convoy/safeZone";
import { RunThreat, RUN_THREAT_DEFAULTS, RUN_THREAT_PARAMS, RUN_THREAT_GROUP } from "./runThreat";

export const LOOP_DEFAULTS = {
  ...EXPEDITION_DEFAULTS, ...FUEL_DEFAULTS, ...RETURN_DEFAULTS, ...RADAR_DEFAULTS, ...SEEKER_DEFAULTS, ...CAMP_DEFAULTS, ...SWARM_CAMP_DEFAULTS,
  ...SITES_DEFAULTS, ...ROBOT_DEFAULTS, ...ROBOT_TEAR_DEFAULTS, ...THREAT_DEFAULTS, ...DEPTH_DEFAULTS, ...PAD_DEFAULTS, ...UNLOCK_DEFAULTS,
  ...FIELD_LOOT_DEFAULTS, ...HULK_DEFAULTS, ...HULK_FX_DEFAULTS, ...INFANTRY_DEFAULTS, ...BANDIT_LOOK_DEFAULTS, ...WARBAND_DEFAULTS, ...BANDIT_DEFAULTS, ...COLUMN_DEFAULTS, ...FACTION_DEFAULTS, ...LANCE_DEFAULTS,
  ...QUEST_DEFAULTS, ...RUN_THREAT_DEFAULTS, ...PACE_DEFAULTS,
  ...FORT_LIFE_DEFAULTS,
  ...HUB_LIFE_DEFAULTS,
  ...SAFE_DEFAULTS,
  ...DROID_ALL_DEFAULTS, ...DROID_CAMP_DEFAULTS,
  ...STRIDER_CAMP_DEFAULTS,
  ...CRUSHER_SITE_DEFAULTS,
};
export type LoopValues = typeof LOOP_DEFAULTS;
export const LOOP_PARAMS: Param[] = [
  ...RUN_THREAT_PARAMS, ...PACE_PARAMS, ...DEPTH_PARAMS, ...PAD_PARAMS, ...UNLOCK_PARAMS, ...THREAT_PARAMS, ...EXPEDITION_PARAMS, ...FUEL_PARAMS, ...RETURN_PARAMS, ...RADAR_PARAMS, ...SEEKER_PARAMS, ...CAMP_PARAMS, ...SWARM_CAMP_PARAMS,
  ...POI_PARAMS, ...SITES_PARAMS, ...SITE_PARAMS, ...SALVAGE_PARAMS, ...SALVAGE_FX_PARAMS, ...ROBOT_PARAMS, ...ROBOT_TEAR_PARAMS,
  ...FIELD_LOOT_PARAMS, ...HULK_PARAMS, ...HULK_FX_PARAMS, ...FACTION_PARAMS, ...BANDIT_PARAMS, ...LANCE_PARAMS, ...COLUMN_PARAMS, ...INFANTRY_PARAMS, ...BANDIT_LOOK_PARAMS, ...WARBAND_PARAMS,
  ...QUEST_PARAMS,
  ...FORT_LIFE_PARAMS,
  ...HUB_LIFE_PARAMS,
  ...SAFE_PARAMS,
  ...DROID_CAMP_PARAMS, ...DROID_PARAMS,
  ...STRIDER_CAMP_PARAMS,
  ...CRUSHER_SITE_PARAMS,
];
/** Topics for the lab's panel. */
export const LOOP_TOPICS = [
  { id: "expedition", label: "Expedition", groups: ["Expedition", RUN_THREAT_GROUP, DEPTH_GROUP, SMALL_GROUP, "Fuel", "Way home", "Radar"] },
  { id: "quests", label: "Contracts and HVTs", groups: QUEST_GROUPS },
  { id: "extraction", label: "Extraction and unlocks", groups: [PAD_GROUP, PAD_PLACE_GROUP, UNLOCK_GROUP] },
  { id: "pois", label: "POIs and salvage", groups: ["POI placement", "Pads", "Salvage", "Salvage heat", "Salvage: look", ...new Set(SITE_PARAMS.map((p) => p.group))] },
  { id: "threats", label: "Packs and raids", groups: [PACE_GROUP, ...THREAT_GROUPS] },
  { id: "fortress", label: "Fortresses and hubs", groups: ["Fortress: layout", "Fortress: walls", "Fortress: salvage", "Fortress: gates", "Fortress: spawners", "Fortress: towers", "Fortress: garrison", "Fortress: waves", "Fortress: mechs", "Fortress: warlord", "Manufacturing hub: layout", "Manufacturing hub: salvage", "Manufacturing hub: fabricators", "Manufacturing hub: production", "Manufacturing hub: boss"] },
  { id: "loot", label: "Loot and cargo", groups: ["Loot", MECH_RIFF_GROUP, HULK_GROUP, "Loot labels", "Cargo", "Item value", "Loot rolls", "Loot slot mix"] },
  { id: "factions", label: "Factions and fights", groups: FACTION_GROUPS },
  { id: "raiders", label: "Bandits and war bands", groups: [...BANDIT_GROUPS, ...LANCE_GROUPS, "War band columns", "Bandits", "Bandits: guns", "Bandits: morale", "Bandits: stomp & bodies", "Bandits: dodge", "Bandits: look", "War band", "Raider guns", "Raider health", "Raider driving", "Raider wrecks"] },
  { id: "swarms", label: "Swarms", groups: ["Swarm camps", "Swarm camps: behaviour", "Unknown areas", "Robots", "Robots: attack", "Robots: tearing", "Robots: medium", "Robots: big ones", "Robots: beam", "Robots: hit parts", "Robots: big weak points"] },
  { id: "droids", label: "Humanoid robots", groups: [DROID_CAMP_GROUP, ...DROID_GROUPS] },
  STRIDER_CAMP_TOPIC,
  CRUSHER_SITE_TOPIC,
];


/**
 * The pilot (src/pilot/onFoot.ts), when he's out of the mech: where he is, whether he's alive, who the swarm should go
 * for (the prey picked for its middle), how much closer he wakes a camp, and his salvage reach, rate and noise.
 */
export interface LoopPilot {
  onFoot: boolean; alive: boolean; x: number; z: number;
  prey: (x: number, z: number) => Prey; notice: number;
  reach: number; rate: number; noise: number;
}
/** Optional extras for the loop: the bandit bake (boxes if null). */
export interface LoopOptions {
  vat?: BanditVatData | null;
  /** The ground changed over a box (a fortress gate went down): rebuild the terrain meshes there. */
  groundChanged?: (x0: number, z0: number, x1: number, z1: number) => void;
  /** The death physics (ragdolls and wrecks, src/physics/deaths.ts); null or left out: the dead collapse in place. */
  deaths?: DeathPhysics | null;
}
export interface LoopInput { night?: number; eHeld: boolean; recallHeld: boolean; jHeld?: boolean; demo: boolean; mark?: (stage: string) => void; pilot?: LoopPilot; canvas?: HTMLCanvasElement }

export class ExpeditionLoop {
  readonly exp: Expedition;
  readonly fuel: Fuel;
  readonly sites: FieldSites;
  readonly camps: CampField;
  /** Distance from the road and the danger it makes (depth.ts). */
  readonly depth: DepthField;
  /** The run's threat level (runThreat.ts): the deepest the player has been, falling only at home. */
  readonly runThreat: RunThreat;
  readonly swarms: SwarmCamps;
  /** Humanoid squads that come with the robot camps, packs and raids. */
  readonly droids: DroidCamps;
  readonly striders: StriderCamps;
  /** Crushers grazing on salvage sites (killing one calls a swarm). */
  readonly crushers: CrusherSites;
  /** The raider faction (Keith 2026-10-28): bandit camps (settled) and war band columns (roaming), and how the factions meet. */
  readonly bandits: BanditField;
  readonly banditCamps: BanditCamps;
  /** Fortresses whose alarm has gone: seconds until their war band rolls out (negative: sent). */
  private fortCalls = new Map<string, number>();
  /** Bandit fortresses: their gates and garrisons (fortresses.ts). */
  readonly forts: Fortresses;
  readonly hubs: Hubs;
  readonly columns: WarColumns;
  /** Bandit mech lances wandering the sand (lances.ts) and the bandit mechs on the field (fieldMechs.ts: lances and camp guards). */
  readonly lances: LanceField;
  readonly fieldMechs: FieldMechs;
  readonly bands: WarBands;
  /** The convoy's safe zone (Keith 2026-11-01): robots, bandits and war bands steer out of it. */
  readonly zone: SafeZone;
  /** The mech's body against bandits, scrappers and vehicles (src/game/bodyContact.ts). */
  readonly contact: BodyContact;
  /** The player's weapons, for the bandits' dive rolls out of telegraphed shots (the convoy lab sets it). */
  threatSource: { arsenal: Arsenal; wv: WeaponValues } | null = null;
  private raiderList: Raider[] = [];
  readonly relations: Relations;
  readonly director: FightDirector;
  readonly skirmish: Skirmishes;
  private groupList: FightGroup[] = [];
  private packSrc?: ReturnType<typeof packSource>;
  private clashSeq = 0;
  /** Resolved clashes so far (the lab's line and the checks). */
  clashes = 0;
  readonly zoom: RadarZoom;
  readonly radar: RadarDraw;
  /** Time since the scope last redrew (it redraws at radarHz). */
  private radarDt = 1;
  /** Road points last seen (the sites forget which sieges the road blocks when it grows). */
  private roadSeen = -1;
  readonly hud: ExpeditionHud;
  /** Scrap clumps, item drops, the loot panel and its sounds (loot.ts). */
  readonly loot: FieldLoot;
  /** Hulks of beaten mechs to pull parts off (hulks.ts), and the panel that shows one (src/ui/salvagePanel.ts). */
  readonly hulks: Hulks;
  private salvage = new SalvagePanel();
  private hulksDraw: HulksDraw;
  /** The hulks' beams and rings (for the hold-V selector). */
  get hulksGroup() { return this.hulksDraw.group; }
  private hulkOpen: Hulk | null = null;
  /** Contracts and high value targets (src/quests/questLoop.ts). */
  readonly quests: QuestLoop;
  /** The sensor's seekers (src/expedition/seekers.ts): the lab sets the modes from the loadout and cycles them. */
  readonly seeker = new Seeker();
  private sound: RadarSound;
  /** Roaming packs, raids and distant blasts (threats.ts), and their marks at the screen's edge. */
  readonly threats: ThreatField;
  /** When the next group may come at the mech (pacing.ts). */
  readonly pacing: Pacing;
  private marks = new ThreatMarks();
  private events: ThreatEvent[] = [];
  private blasts: { id: string; x: number; z: number; t: number }[] = [];
  private plumeT = 0;
  private blastSeq = 0;
  /** Raids sent by salvage heat, handled with the next threat step. */
  private pending: ThreatEvent[] = [];
  /** Where the mech (or the pilot on foot) was at the last threat step. */
  private at = { x: 0, z: 0 };
  readonly home: ReturnPoint = { x: 0, z: 0, walk: 0, eta: 0, crane: 0, reachable: false };
  /** The same, sprinting all the way. */
  readonly homeSprint: ReturnPoint = { x: 0, z: 0, walk: 0, eta: 0, crane: 0, reachable: false };
  warn: 0 | 1 | 2 = 0;
  private tracks: CraneTrack[] = [];
  private world: RadarWorld = { mech: { x: 0, z: 0 }, convoy: [], route: [], home: null, pois: [], blobs: [], unknown: [], contacts: [] };
  private slowT = 0;
  private humanBlobs: { id: string; x: number; z: number; guess: number; awake: boolean }[] = [];
  private humanContacts: { id: number; x: number; z: number; kind: number }[] = [];
  /** Firing, stripping, sprinting or dashing, as of the last threat step (war bands hear it too). */
  private loud = false;
  private homeT = 0;
  /** Dashes counted so far (fuel per dash). */
  private dashes = 0;
  private turretPts: THREE.Vector3[] = [];
  /** Demo: the POI it's heading for and what it's doing. */
  private demoGoal: { x: number; z: number; id: string } | null = null;
  /** Spots stripped (all runs), and the count when the demo picked its POI. */
  private stripped = 0;
  /** Repair kits found in salvage (all runs). */
  kitsFound = 0;
  /** Repair kit pickups on the sand (walk over them; Keith 2026-11-14), host-owned, with their drawing. */
  readonly kitOrbs: KitOrbs;
  private kitOrbsDraw: KitOrbsDraw;
  private demoFrom = 0;
  demoHold = false;
  /** E and the drops (Keith 2026-11-06): the drop E would take now, E last frame, this frame's grab, a press spent on a drop. */
  private eDrop: Drop | null = null;
  /** The hulk E would open now. */
  private eHulk: Hulk | null = null;
  private ePrev = false;
  private grab = false;
  private eSpent = false;
  demoAim: Aim | null = null;
  demoTrigger = false;
  /** Extraction pads: where they are, the call in progress, what the convoy has bought, their drawing. */
  readonly pads: PadField;
  readonly padCall: PadCaller;
  readonly unlocks = new Unlocks();
  readonly padDraw: PadDraw;
  private padList: Pad[] = [];
  private padMech = new THREE.Vector3();
  /** The nearest pad and what calling it would cost now (the HUD line), null when none is near. */
  nearPad: { pad: Pad; dist: number; quote: Quote; on: boolean } | null = null;
  /** Called when the mech should be put back aboard (recovered, lost). */
  onHome: (() => void) | null = null;

  constructor(
    readonly v: LoopValues & LootValues & { walkSpeed: number; sprintSpeed: number; boundTop: number; craneRange: number; craneMount: number; convoySpeed: number; camYaw: number; dashShoveRadius: number; dashShoveDamage: number; dashShove: number },
    field: DuneField, bf: Battlefield, scene: THREE.Scene, private camera: THREE.Camera,
    private route: ConvoyRoute, private convoy: Convoy, private carry: CraneCarry, private player: MechUnit,
    opts: LoopOptions = {},
  ) {
    // The road's corridor, cut or still to be cut by the plough (nothing is placed where the road will run).
    const blocked = roadBlocks(route);
    this.exp = new Expedition(v);
    this.fuel = new Fuel(v);
    this.pads = new PadField(v);
    this.pads.depth = (x, z) => this.depth.depth(x, z);
    this.pads.blocked = (x, z) => blocked(x, z) || convoy.platforms.some((q) => Math.hypot(q.x - x, q.z - z) < 150);
    this.padCall = new PadCaller(v, this.exp);
    this.padDraw = new PadDraw(field, scene);
    this.sites = new FieldSites(v, field, bf, scene, blocked);
    this.depth = new DepthField(route, v);
    this.runThreat = new RunThreat(v);
    this.pacing = new Pacing(v);
    this.camps = new CampField(v);
    this.camps.danger = this.depth.danger;
    this.swarms = new SwarmCamps(v, field, bf, scene, this.camps, player, blocked);
    const deaths = opts.deaths ?? null;
    if (deaths) robotRagdolls(this.swarms.sw, deaths);
    this.droids = new DroidCamps(v, bf, scene, field, opts.vat ?? null, this.swarms);
    this.striders = new StriderCamps(v, bf, scene, field, player, this.swarms, undefined, deaths);
    this.crushers = new CrusherSites(v, bf, scene, field, player, this.sites, this.swarms);
    // Robots spawned out deep are at the area's level (one curve with the items: docs/proposal-balance.md).
    this.swarms.power = (x, z) => (v.enemyLevels > 0 ? levelPower(1 + this.runThreat.effective(this.depth.depth(x, z), this.nearHome(x, z)) / Math.max(1, v.levelMetres), v.enemyGrowth) : 1);
    // The raider faction: bandit camps at POIs and wrecks (never at the wreckage a clash leaves), war band columns.
    this.bandits = new BanditField(v, (x0, z0, x1, z1) => this.sites.poisIn(x0, z0, x1, z1).filter((q) => !q.id.startsWith("clash:")));
    this.bandits.danger = this.depth.danger;
    this.banditCamps = new BanditCamps(v, field, bf, scene, this.bandits, player, opts.vat ?? null, blocked);
    this.columns = new WarColumns(v, 31, (x, z) => blocked(x, z) || convoy.platforms.some((q) => Math.hypot(q.x - x, q.z - z) < 150));
    // War band columns are sized when they turn up, by the deeper of the place and the run's threat (Keith 2026-11-14).
    this.columns.danger = (x, z) => dangerOf(v, this.runThreat.effective(this.depth.depth(x, z), this.nearHome(x, z)));
    this.bands = new WarBands(v, bf, scene, this.columns, deaths);
    this.lances = new LanceField(v, 53, (x, z) => blocked(x, z) || convoy.platforms.some((q) => Math.hypot(q.x - x, q.z - z) < 150));
    this.fieldMechs = new FieldMechs(v as never, bf, scene, player, this.lances, this.banditCamps);
    // Bandits follow the run's threat as the robots do: a camp streaming in is as big as the deeper of its place and the
    // threat says (never smaller than its own), its bandits' health × the threat level's enemy power; its guard mechs
    // grade by the same danger.
    this.fieldMechs.dangerAt = (x, z) => this.threatDanger(x, z);
    this.banditCamps.threat = (c) => {
      const d = this.threatDanger(c.x, c.z);
      const size = Math.max(1, scaled(v.banditSizeFar, d) / Math.max(1e-3, scaled(v.banditSizeFar, c.danger)));
      const power = v.enemyLevels > 0 ? levelPower(1 + this.runThreat.effective(this.depth.depth(c.x, c.z), this.nearHome(c.x, c.z)) / Math.max(1, v.levelMetres), v.enemyGrowth) : 1;
      return { size, power };
    };
    this.contact = new BodyContact(player, bf);
    this.bands.riders = this.banditCamps.sw;
    this.relations = new Relations(v);
    this.director = new FightDirector(v, this.relations);
    this.skirmish = new Skirmishes(v, this.relations, [
      (x, z, r, out) => this.swarms.abstractGroups(x, z, r, out, v),
      (x, z, r, out) => (this.packSrc ??= packSource(this.threats, v, v))(x, z, r, out),
      (x, z, r, out) => this.banditCamps.abstractGroups(x, z, r, out),
      (x, z, r, out) => this.bands.abstractGroups(x, z, r, out),
    ]);
    this.forts = new Fortresses(v, field, bf, scene, this.sites.walls, player, opts.vat ?? null,
      (x0, z0, x1, z1) => this.sites.poisIn(x0, z0, x1, z1), opts.groundChanged ?? (() => {}));
    if (deaths) { banditRagdolls(this.banditCamps.sw, deaths); banditRagdolls(this.forts.sw, deaths); }
    this.forts.onKill = (i, gen, x, z) => { if (this.exp.state === "out") this.loot.drops.fromKill(`f${i}.${gen}`, 0, x, z, this.dropCtx(x, z)); this.quests?.killed("bandit", x, z); };
    this.forts.onAlert = (poi) => {
      this.sound.alarm();
      // The war bands that gather there send a column out after the first alarm (once per fortress per expedition).
      if (v.fortReinforce > 0 && !this.fortCalls.has(poi)) this.fortCalls.set(poi, v.fortReinforceAfter);
    };
    this.zone = new SafeZone(v);
    this.zone.update(convoy.platforms);
    this.swarms.sw.keepOut = this.zone;
    this.droids.keepOut = this.zone;
    this.banditCamps.sw.keepOut = this.zone;
    this.forts.sw.keepOut = this.zone;
    this.bands.keepOut = this.zone;
    this.forts.onGate = (e) => { if (e.type === "gateDown") this.hud.note("Gate down", "#ffb347", 3); };
    // What a crusher ate comes back out of it, as far as the cargo holds.
    this.crushers.onBelly = (scrap, x, z) => {
      if (this.exp.state !== "out") return;
      const n = Math.min(scrap, Math.floor(this.exp.scrapRoom));
      if (n > 0) { this.exp.add({ kind: "scrap", amount: n, label: "Crusher" }); this.loot.spill(x, z, n); }
      this.hud.note(n > 0 ? `Crusher split open · +${n} scrap it had eaten` : "Crusher split open · cargo full, its scrap is lost", "#ffcf7a", 4);
    };
    this.banditCamps.onKill = (_i, _gen, x, z) => { if (this.exp.state === "out") this.loot.drops.fromKill(`b${_i}.${_gen}`, banditThreat(v), x, z, this.dropCtx(x, z)); this.quests?.killed("bandit", x, z); };
    this.sites.onLoot = (label, scrap, s) => {
      this.stripped++; this.exp.add({ kind: "scrap", amount: scrap, label }); this.loot.spotDone(s, scrap); this.quests?.stripped(s.poi);
      // The big strips pay out items too (Keith 2026-11-01: fortresses should feel rewarding); the hub's core calls its boss.
      if (s.label === "vault") this.hotDrops(`vault:${s.poi}`, v.fortVaultItems, s.x, s.z);
      if (s.label === "core") { this.hotDrops(`core:${s.poi}`, v.hubCoreItems, s.x, s.z); this.hubs.summon(s.poi, player.sim.pelvis); }
      // Now and then a repair kit in the wreck (Keith 2026-10-31), by a hash of the spot (the same spot always does).
      if (kitRoll(s.id) < this.player.v.kitSalvage && this.player.kits.restock(1)) this.kitsFound++;
    };
    this.sites.onNoise = (x, z, r) => { this.swarms.noise(x, z, r); this.banditCamps.noise(x, z, r); this.forts.noise(x, z, r); this.columns.noise(x, z, r); };
    this.sites.salvage.danger = this.depth.danger;
    this.sites.salvage.onHeat = (what) => this.heatAnswer(what);
    player.onDash = (x, z, dx, dz) => { this.swarms.dashed(x, z, dx, dz, v.dashShoveRadius, v.dashShoveDamage); this.banditCamps.dashed(x, z, dx, dz, v.dashShoveRadius, v.dashShove, v.dashShoveDamage); this.forts.dashed(x, z, dx, dz, v.dashShoveRadius, v.dashShove, v.dashShoveDamage); };
    this.zoom = new RadarZoom(v);
    this.radar = new RadarDraw(v);
    this.hud = new ExpeditionHud(this.radar.canvas);
    // Loot rolls by where it drops: the live depth (level, danger: rarity) and the salvage heat (rarity).
    this.loot = new FieldLoot(v, scene, field, bf.sfx.ctx, this.hud.lootSlot, this.exp, (x, z) => this.dropCtx(x, z));
    this.hulks = new Hulks(v, this.loot.drops.seed ^ 0x4b1c, v);
    this.hulksDraw = new HulksDraw(v, (x, z) => field.height(x, z));
    scene.add(this.hulksDraw.group);
    this.salvage.onClose = () => this.closeHulk();
    this.salvage.onPull = (item) => { if (this.hulkOpen) this.hulks.begin(this.hulkOpen, item, this.hulkFoot); };
    // Cargo limit (Keith 2026-11-01): a full cargo says so, and a spot whose pay doesn't fit won't strip.
    this.loot.onFull = (t) => this.hud.note(t, "#ffb347", 3);
    this.sites.salvage.canStrip = (sp) => this.exp.state !== "out" || this.exp.fits({ kind: "scrap", amount: this.sites.salvage.pay(sp), label: "" });
    this.sound = new RadarSound(bf.sfx.ctx);
    this.dashes = player.dash.dashes;
    this.loot.watch(this.swarms.sw);
    // Every kill goes through the item drops' fromKill (robots, bandits, fortress garrisons): a kit pickup rolls beside it.
    this.kitOrbs = new KitOrbs(v as never, 0x4b17);
    this.kitOrbsDraw = new KitOrbsDraw(field, this.player.v.kitOrbLife);
    scene.add(this.kitOrbsDraw.group);
    const itemKill = this.loot.drops.fromKill.bind(this.loot.drops);
    this.loot.drops.fromKill = (key, threat, x, z, at) => { this.kitOrbs.fromKill(key, threat, x, z); return itemKill(key, threat, x, z, at); };
    this.quests = new QuestLoop(v as never, {
      exp: this.exp, hud: this.hud, sites: this.sites, camps: this.camps, bandits: this.bandits, drops: this.loot.drops,
      dropCtx: (x, z) => this.dropCtx(x, z), depth: (x, z) => this.depth.depth(x, z),
      hulk: (id, label, x, z, fitted, present) => {
        this.loot.mechDown(x, z, hulkParts(fitted));
        if (this.exp.state === "out" && this.hulks.add(id, label, x, z, fitted)) this.hulkBodies.set(id, present);
      },
      hulkLeft: (id) => this.hulks.left(id),
      lead: () => { const b = convoy.bays[0]; return { x: b.x, z: b.z }; },
      blocked: (x, z) => blocked(x, z) || convoy.platforms.some((q) => Math.hypot(q.x - x, q.z - z) < 150),
    }, bf, scene, field, player);
    this.quests.watch(this.swarms.sw);
    // Nothing turns up on the road or within 150 m of the train.
    this.threats = new ThreatField(v, 17, (x, z) => blocked(x, z) || convoy.platforms.some((q) => Math.hypot(q.x - x, q.z - z) < 150));
    // Manufacturing hubs build robots into the swarm while awake; packs and raids lean to the nearest working one.
    this.hubs = new Hubs(v, field, bf, scene, this.sites.walls, this.swarms, (x0, z0, x1, z1) => this.sites.poisIn(x0, z0, x1, z1));
    this.hubs.onEvent = (e) => {
      if (e.type === "hubWoke") { this.hud.note("Manufacturing hub waking up", "#5ac8fa", 3); this.sound.alarm(); }
      else if (e.type === "fabDown") this.hud.note("Fabricator down", "#ffb347", 3);
      else if (e.type === "hubDead") this.hud.note("Hub silenced: something is waking in the core", "#5ac8fa", 4);
      else if (e.type === "hubBossUp") { this.hud.note("The hub's guardian is coming out", "#ff5a3c", 5); this.sound.alarm(); }
      else if (e.type === "hubBossDown") { this.hud.note("Guardian down", "#ffb347", 4); this.hotDrops(`hubboss:${e.poi}`, v.hubBossDrops, e.x, e.z); }
    };
    this.threats.from = (x, z) => this.hubs.bearing(x, z);
    this.field = field;
    this.bf = bf;
  }
  private field: DuneField;
  private bf: Battlefield;

  /**
   * Hand the bandit mechs (the fortresses', the lances' and the camp guards') what they need to come out (the toon look, a Rampart loader, the player's level);
   * without it no mechs. Killed, the warlord drops warlordDrops items rolled as if from deep, hot ground; the others
   * fortMechDrops.
   */
  setupFortMechs(s: RivalSetup) {
    this.fieldMechs.setup = s;
    this.fieldMechs.keepWreck = (key) => this.hulks.left(`banditmech:${key}`) > 0;
    this.fieldMechs.onEvent = (e) => {
      this.hotDrops(`banditmech:${e.id}`, this.v.lanceDrops, e.x, e.z);
      this.mechDown(`banditmech:${e.id}`, "Bandit mech", e.x, e.z, e.fitted, e.present, 3);
      this.quests?.killed("bandit", e.x, e.z);
    };
    const m = this.forts.mechs;
    m.setup = s;
    m.onEvent = (e) => {
      const boss = e.role === "boss";
      this.hotDrops(`fortmech:${e.id}`, boss ? this.v.warlordDrops : this.v.fortMechDrops, e.x, e.z);
      this.mechDown(`fortmech:${e.id}`, boss ? "Warlord" : "Bandit mech", e.x, e.z, e.fitted, e.present, boss ? 4 : 3);
    };
  }

  /** A mech went down: its hulk to salvage (out on an expedition only), and the note. */
  mechDown(id: string, label: string, x: number, z: number, fitted: readonly (Item | null)[], present: () => boolean, noteFor = 3) {
    const h = this.exp.state === "out" ? this.hulks.add(id, label, x, z, fitted) : null;
    if (h) this.hulkBodies.set(id, present);
    this.loot.mechDown(x, z, hulkParts(fitted)); // the riff (Keith 2026-11-16)
    this.hud.note(h ? `${label} down · E by its hulk: pull its parts (${h.parts.length})` : `${label} down`, "#ffb347", noteFor);
  }

  private hulkFoot = false;
  /** Whether each hulk's wreck is still on the field (glue: the field mechs free their slots later). */
  private hulkBodies = new Map<string, () => boolean>();
  private closeHulk() { if (this.hulks.pulling) this.hulks.cancel(); this.hulkOpen = null; this.salvage.hide(); }

  /**
   * Mech salvage, one frame: the pull under way (from where the pilot or the mech stands), what came off or jammed,
   * and the panel. from: who pulls (null: nobody can); near: the hulk in reach now.
   */
  private updateHulks(dt: number, from: { x: number; z: number } | null, foot: boolean, near: Hulk | null) {
    const { hulks, exp } = this, lvl = Math.max(1, Math.round(this.fieldMechs.setup?.playerLevel?.() ?? 1));
    for (const [id, here] of this.hulkBodies) if (!here()) { hulks.remove(id); this.hulkBodies.delete(id); }
    // Walked off, got in or out, or left the field: the panel shuts.
    if (this.hulkOpen && (near !== this.hulkOpen || foot !== this.hulkFoot)) this.closeHulk();
    hulks.update(dt, from ? { x: from.x, z: from.z, onFoot: foot } : null, lvl);
    for (const e of hulks.events) {
      const h = e.hulk;
      if (e.type === "pulled") {
        const l = { kind: "item" as const, item: e.item, label: `${itemName(e.item)} (salvaged)` };
        if (exp.fits(l)) { exp.add(l); this.hud.note(`Pulled ${itemName(e.item)} off the ${h.label.toLowerCase()} (${Math.round(e.chance * 100)}%) · at risk`, "#9dffb0", 3); }
        else { this.loot.drops.place(e.item, h.x + 3, h.z); this.hud.note(`Pulled ${itemName(e.item)} · cargo full: it's on the sand`, "#ffcf7a", 3); }
        this.sound.banked();
      } else if (e.type === "jammed") {
        const pay = Math.min(e.scrap, exp.scrapRoom);
        if (pay > 0) exp.add({ kind: "scrap", amount: pay, label: `${h.label} hulk` });
        this.hud.note(`${itemName(e.item)} jammed (${Math.round(e.chance * 100)}%): nothing more comes off · +${pay} scrap`, "#ff9a7a", 4);
        this.sound.warn();
      }
    }
    hulks.events.length = 0;
    const h = this.hulkOpen;
    if (!h) return;
    if (!h.parts.length) { this.closeHulk(); return; }
    const pull = hulks.pulling;
    this.salvage.update({
      title: `${h.label} hulk`, pulls: h.pulls, onFoot: foot, jammed: h.jammed, fitted: this.loot.hud.fitted(),
      rows: h.parts.map((item) => ({ item, chance: hulks.chance(h, item, { playerLevel: lvl, onFoot: foot }) })),
      pulling: pull && pull.hulk === h ? { item: pull.item, share: pull.t / pull.time } : null,
      full: (item) => !exp.fits({ kind: "item", item, label: "" }),
    });
  }

  /** n items round (x, z), rolled as if from deep, hot ground (bosses and vaults), out on an expedition only. */
  private hotDrops(key: string, n: number, x: number, z: number) {
    if (this.exp.state !== "out") return;
    const c = this.dropCtx(x, z);
    for (let k = 0; k < Math.round(n); k++)
      this.loot.drops.roll(`${key}:${k}`, 1, x + Math.sin(k * 2.4) * 3, z + Math.cos(k * 2.4) * 3, { ...c, danger: Math.min(1, c.danger + 0.5), heat: 1 });
  }

  /** Where a drop rolls (loot rolls by depth and salvage heat). */
  private dropCtx(x: number, z: number) {
    const depth = this.runThreat.effective(this.depth.liveDepth(x, z), this.nearHome(x, z));
    return { danger: dangerOf(this.v, depth), heat: Math.min(1, this.sites.salvage.heat / Math.max(0.05, this.v.heatMax)), depth };
  }

  /** Live danger at a place, with the run's threat (the deeper of the two). */
  private threatDanger(x: number, z: number) {
    return dangerOf(this.v, this.runThreat.effective(this.depth.liveDepth(x, z), this.nearHome(x, z)));
  }

  /** Near the convoy (within threatHome): the threat falls there and doesn't count (Keith 2026-11-14: no luring packs into its guns). */
  /** The threat gauge's frame (expeditionHud.ts): level, where it is in the level, trend, and how far to convoy range. */
  private threatHud(x: number, z: number, out: boolean): ThreatHud {
    const t = this.runThreat, v = this.v;
    const toRange = out ? Math.max(0, convoyDepth(this.route, x, z, v.depthTrain) - v.threatHome) : 0;
    return { level: t.level(v.levelMetres), share: t.levelShare(v.levelMetres), m: t.m, trend: t.trend, rate: t.rate, toRange };
  }

  private nearHome(x: number, z: number) {
    return convoyDepth(this.route, x, z, this.v.depthTrain) < this.v.threatHome;
  }

  /** The summoner's units as prey (src/summon/aggro.ts; the lab sets it): each enemy kind's group near one may go for it. */
  summonPrey: { pick(base: Prey, x: number, z: number): Prey } | null = null;
  private reg: Register | null = null;
  private owners = { robots: [] as number[], droids: [] as number[], striders: [] as number[], crushers: [] as number[], bandits: [] as number[], bands: [] as number[] };
  private mechPrey: Prey | null = null;
  private mid = { x: 0, z: 0 };
  private nearList: number[] = [];
  /** The middle of an enemy kind's awake ones within 200 m of (x, z), from the register (false: none). */
  private middleOf(owners: number[], x: number, z: number): boolean {
    const reg = this.reg;
    if (!reg) return false;
    let n = 0, sx = 0, sz = 0;
    for (const owner of owners) {
      this.nearList.length = 0;
      reg.near(x, z, 200, { owner, none: FLAG.Asleep | FLAG.Down }, this.nearList);
      for (const e of this.nearList) { sx += reg.x[e]; sz += reg.z[e]; n++; }
    }
    if (!n) return false;
    this.mid.x = sx / n; this.mid.z = sz / n;
    return true;
  }

  /** Add the loop's own targets and owners to the battlefield's register (after the player's mech). */
  register(reg: Register) {
    this.reg = reg;
    const o = this.owners;
    o.robots = [reg.add(this.swarms.target)];
    o.droids = this.droids.squads.targets.map((t) => reg.add(t));
    o.striders = [reg.add(this.striders.sf.target)];
    o.crushers = [reg.add(this.crushers.cf.target)];
    o.bandits = [reg.add(this.banditCamps.target), reg.add(this.forts.target)];
    reg.add(mechOwner("fortress mechs", () => this.forts.mechs.list()));
    o.bands = [reg.add({ name: "war bands", publish: (r) => this.bands.publish(r) })];
    reg.add(mechOwner("hvt", () => this.quests.hvt.list()));
    reg.add(mechOwner("bandit mechs", () => this.fieldMechs.list()));
  }

  /** Start over where the lab put the convoy (POIs kept clear of the start; camps too). */
  restart(x: number, z: number) {
    this.camps.start = { x, z };
    this.padCall.reset();
    this.bandits.start = { x, z };
    this.columns.start = { x, z };
    this.swarms.reset();
    this.droids.reset();
    this.striders.reset();
    this.crushers.reset();
    this.banditCamps.reset();
    this.forts.reset();
    this.fortCalls.clear();
    this.hubs.reset();
    this.bands.reset();
    this.columns.reset();
    this.skirmish.reset();
    this.threats.reset();
    this.pacing.reset();
    this.runThreat.set(0);
    this.lances.reset();
    this.fieldMechs.reset();
    this.hulks.reset(); this.hulkBodies.clear(); this.closeHulk(); this.hulksDraw.clear();
    this.blasts.length = 0;
    this.quests.reset();
    this.sites.keepClear(x, z, 190);
    this.fuel.refill();
    this.exp.state = "aboard";
    this.exp.atRisk.length = 0;
    this.slowT = 0;
  }

  /** Placement sliders changed. */
  rebuild(what: "sites" | "camps") { if (what === "sites") { this.sites.rebuild(); this.forts.reset(); this.hubs.reset(); this.banditCamps.reset(); this.bands.reset(); this.columns.reset(); this.skirmish.reset(); } else { this.swarms.reset(); this.droids.reset(); this.striders.reset(); this.crushers.reset(); this.banditCamps.reset(); this.bands.reset(); this.columns.reset(); this.skirmish.reset(); this.threats.reset(); } this.slowT = 0; }

  /** Salvage heat crossed a threshold: pull in the nearest pack, or send a small raid at the stripper. */
  private heatAnswer(what: "pack" | "raid") {
    const m = { x: this.at.x, z: this.at.z, out: true, loud: true, danger: this.threatDanger(this.at.x, this.at.z) };
    if (what === "pack") {
      if (this.threats.pull(m)) this.hud.note("The noise is drawing a pack in", "#ffcf7a", 3);
    } else {
      const e = this.threats.heatRaid(m);
      if (e) this.pending.push(e);
      // The war bands hear it too.
      if (this.columns.pull({ x: m.x, z: m.z, out: true, loud: true })) this.hud.note("A war band is coming for the noise", "#ff7ad0", 3);
    }
  }

  /** Turret targets: awake robots, alert bandits and war band vehicles near the train (at most `max` of each). */
  turretThreats(max = 24): THREE.Vector3[] {
    const mid = this.convoy.platforms[Math.floor(this.convoy.platforms.length / 2)];
    this.swarms.threats(mid.x, mid.z, 250, this.turretPts, max);
    this.banditCamps.threats(mid.x, mid.z, 250, this.turretPts, this.turretPts.length + max);
    this.bands.threats(mid.x, mid.z, 250, this.turretPts, this.turretPts.length + max);
    this.droids.threats(mid.x, mid.z, 250, this.turretPts, this.turretPts.length + max);
    this.striders.threats(mid.x, mid.z, 250, this.turretPts, this.turretPts.length + max);
    this.crushers.threats(mid.x, mid.z, 250, this.turretPts, this.turretPts.length + max);
    this.forts.threats(mid.x, mid.z, 250, this.turretPts, this.turretPts.length + max);
    // The lair's HVT mech, once it is out on the field.
    const hv = this.quests.hvt.unit;
    if (hv && hv.alive && this.quests.hvt.lair && Math.hypot(hv.sim.pelvis.x - mid.x, hv.sim.pelvis.z - mid.z) <= 250) this.turretPts.push(hv.sim.pelvis.clone());
    return this.turretPts;
  }

  update(dt: number, inp: LoopInput) {
    if (this.route.count !== this.roadSeen) { this.roadSeen = this.route.count; this.sites.roadGrew(); }
    this.zone.update(this.convoy.platforms);
    const { exp, fuel, carry, player, v, bf } = this, sim = player.sim, p = sim.pelvis;
    // Launched (on the sand), picked up (the crane has it: banked), or destroyed out there.
    const happened = exp.follow(carry.state, carry.attached, player.alive);
    if (happened === "launched") { fuel.refill(); this.demoGoal = null; this.demoFrom = this.stripped; this.kitOrbs.reset(); for (const id of [...this.kitOrbsShown]) this.kitOrbsDraw.remove(id); this.kitOrbsShown.clear(); }
    if (happened === "banked") { this.sound.banked(); this.restockKits(); }
    // A dead mech isn't picked up.
    if (!player.alive && (carry.state === "inRange" || carry.state === "pickup")) carry.state = "walking";
    if (!player.alive) carry.armed = false;

    // The pilot killed on foot out there: the expedition is over, the at-risk list lost (Keith 2026-10-26).
    const pl = inp.pilot, foot = !!pl?.onFoot;
    if (foot && !pl!.alive && exp.state === "out") exp.pilotKilled();
    // The run's threat: ratchets up to the deepest point out there, falls only aboard or by the convoy (Keith 2026-11-14).
    {
      const tx = foot ? pl!.x : p.x, tz = foot ? pl!.z : p.z;
      const home = exp.state !== "out" || this.nearHome(tx, tz);
      this.runThreat.update(dt, exp.state === "out" ? this.depth.liveDepth(tx, tz) : 0, exp.state === "out", home);
    }
    // Salvage: E while out, on the sand, alive; on foot from where the pilot stands (shorter reach, slower, quieter).
    const onSand = carry.state === "walking" || carry.state === "inRange";
    // Item drops are taken with E (Keith 2026-11-06: a choice, not a walk-over). E goes to the nearest drop in reach
    // when it's nearer than the salvage spot in reach; a press spent on a drop doesn't strip, hook or call anything
    // until E is let go. The demo takes whatever it walks by.
    const who = foot ? pl! : null;
    const lootAt = { mech: { x: p.x, y: p.y, z: p.z, grabs: !foot && player.alive && onSand }, pilot: who && who.alive ? { x: who.x, y: 0, z: who.z } : null };
    const drop = onSand ? this.loot.target(lootAt) : null, spot = this.sites.salvage.inReach, from = lootAt.pilot ?? lootAt.mech;
    this.eDrop = drop && (!spot || Math.hypot(drop.x - from.x, drop.z - from.z) <= Math.hypot(spot.x - from.x, spot.z - from.z)) ? drop : null;
    const eDown = inp.eHeld && !inp.demo;
    // Mech salvage (hulks.ts): E by a hulk opens its parts (unless a drop is well nearer), E again closes them.
    const hulkFrom = exp.state === "out" && onSand && (foot ? !!lootAt.pilot : player.alive) ? from : null;
    const hulk = hulkFrom ? this.hulks.nearest(hulkFrom.x, hulkFrom.z, foot ? v.hulkReachPilot : v.hulkReachMech, true) : null;
    if (hulk && this.eDrop && (this.hulkOpen || Math.hypot(hulk.x - from.x, hulk.z - from.z) < Math.hypot(this.eDrop.x - from.x, this.eDrop.z - from.z) + 4)) this.eDrop = null;
    this.grab = inp.demo ? !!drop : eDown && !this.ePrev && !!this.eDrop;
    if (this.grab && !inp.demo) this.eSpent = true;
    this.eHulk = hulk && !this.grab && (!this.eDrop || Math.hypot(hulk.x - from.x, hulk.z - from.z) < Math.hypot(this.eDrop.x - from.x, this.eDrop.z - from.z) + 4) ? hulk : null;
    if (eDown && !this.ePrev && !this.grab && !this.eSpent) {
      if (this.hulkOpen) { this.closeHulk(); this.eSpent = true; }
      else if (this.eHulk) { this.hulkOpen = this.eHulk; this.hulkFoot = foot; this.salvage.show(); this.eSpent = true; }
    }
    this.updateHulks(dt, hulkFrom, foot, hulk);
    this.hulksDraw.update(dt, this.hulks.list, this.eHulk, this.hulkOpen, from, foot ? v.hulkReachPilot : v.hulkReachMech, exp.state === "out", this.camera, inp.canvas ?? null);
    if (!eDown) this.eSpent = false;
    this.ePrev = eDown;
    if (this.eSpent) inp = { ...inp, eHeld: false };
    const holding = (inp.demo ? this.demoHold : inp.eHeld && !this.quests.usesE) && exp.state === "out" && player.alive && onSand && (!foot || pl!.alive);
    if (foot) this.sites.update(dt, pl!.x, pl!.z, holding, this.camera, pl!);
    else this.sites.update(dt, p.x, p.z, holding, this.camera);
    inp.mark?.("POIs and salvage");
    // The swarm goes for the mech, or the pilot when he's out and nearer (src/pilot/quarry.ts).
    const sw = this.swarms.sw;
    let mx = p.x, mz = p.z;
    if (foot) {
      let n = 0, sx = 0, sz = 0;
      for (let i = 0; i < sw.hi; i++) if (sw.state[i] < DOWN && !sw.frozen[i]) { sx += sw.px[i]; sz += sw.pz[i]; n++; }
      if (n) { mx = sx / n; mz = sz / n; }
    }
    const hunting = exp.state === "out" && player.alive && SAND.has(carry.state) && (!foot || pl!.alive);
    this.hubs.update(dt, hunting, foot && pl ? pl : p);
    this.updatePacing(dt, hunting, foot && pl ? pl : p);
    // Each enemy kind's prey: the mech, or the pilot on foot when he's nearer (src/pilot/quarry.ts), or one of the
    // summoner's units its awake ones are nearer (src/summon/aggro.ts; Keith 2026-11-03).
    const mp = this.mechPrey ??= { kind: "mech", alive: true, at: player.sim.pelvis, radius: 2, unit: player, sim: player.sim };
    mp.alive = player.alive && hunting;
    const own = (x: number, z: number): Prey => (foot ? pl!.prey(x, z) : mp);
    const preyOf = (owners: number[], fx: number, fz: number): Prey => {
      if (!this.summonPrey || !this.middleOf(owners, p.x, p.z)) return own(fx, fz);
      const base = own(this.mid.x, this.mid.z);
      return this.summonPrey.pick(base, this.mid.x, this.mid.z);
    };
    const swPrey = preyOf(this.owners.robots, mx, mz);
    this.swarms.update(dt, hunting, foot || swPrey !== mp ? swPrey : undefined, foot && pl!.alive ? { x: pl!.x, z: pl!.z, notice: pl!.notice } : null);
    this.droids.update(dt, hunting, p, preyOf(this.owners.droids, mx, mz));
    this.striders.update(dt, hunting, p, preyOf(this.owners.striders, mx, mz));
    this.crushers.update(dt, hunting, foot && pl ? pl : p, preyOf(this.owners.crushers, mx, mz));
    inp.mark?.("swarm camps");
    const bPrey = preyOf(this.owners.bandits, mx, mz), wPrey = preyOf(this.owners.bands, mx, mz);
    this.updateHumans(dt, hunting, foot || bPrey !== mp ? bPrey : undefined, foot && pl!.alive ? { x: pl!.x, z: pl!.z, notice: pl!.notice } : null, foot || wPrey !== mp ? wPrey : undefined);
    inp.mark?.("raiders and fights");
    // The mech's body (Keith 2026-10-31): tramples bandits and scrappers, rams war band vehicles; bandits may dive out
    // of a charge or a telegraphed shot. Only while it walks the sand (not hanging from the crane or parked).
    const body = this.contact.step(dt);
    this.banditCamps.mechReach = body.reach;
    this.forts.mechReach = body.reach;
    if (SAND.has(carry.state) && player.alive) {
      const a = this.threatSource;
      const th = this.contact.threats(a?.arsenal ?? null, bf.shells, a?.wv ?? null);
      this.banditCamps.sw.dodge(th);
      this.contact.infantry(this.banditCamps.sw, this.banditCamps.target);
      this.forts.sw.dodge(th);
      this.contact.infantry(this.forts.sw, this.forts.target);
      this.contact.robots(this.swarms.sw, this.swarms.target);
      this.contact.vehicles(this.bands.raiders(this.raiderList), dt);
    }
    this.updateThreats(dt, hunting, inp.canvas, foot && pl!.alive ? { x: pl!.x, z: pl!.z } : null);
    inp.mark?.("packs and raids");

    // Fuel: burns only out in the field, and only while it's on (fuelOn; off for now, Keith 2026-11-01).
    const fuelOn = v.fuelOn > 0;
    const dash = player.dash;
    if (fuelOn && dash.dashes > this.dashes && exp.state === "out") fuel.dash();
    this.dashes = dash.dashes;
    if (!fuelOn) fuel.refill();
    else if (exp.state === "out" && player.alive) {
      const speed = Math.hypot(sim.vel.x, sim.vel.z) + (dash.phase === "glide" ? 0 : Math.hypot(dash.vx, dash.vz));
      fuel.burn(dt, { speed, walkSpeed: v.walkSpeed, sprintSpeed: v.sprintSpeed, bounding: player.bound.on, stripping: !!this.sites.salvage.active });
    } else if (exp.state === "aboard" && !SAND.has(carry.state)) fuel.refill();

    this.updatePads(dt, inp, foot ? pl! : null);
    inp.mark?.("extraction pads");

    // The state machine: recall held, out of fuel; at the bottom of a fade the lab puts the mech home.
    const ev = exp.update(dt, inp.recallHeld && !inp.demo && player.alive, fuelOn && fuel.empty);
    if (ev === "home") { const r = exp.last?.reason; this.onHome?.(); fuel.refill(); this.demoGoal = null; if (r === "recalled" || r === "fuel") this.restockKits(); }

    // The way home: the return point and the warning.
    this.homeT -= dt;
    if (this.homeT <= 0) {
      this.homeT = 0.1;
      craneTracks(this.convoy.bays, v.craneMount, this.tracks);
      returnPoint(v, this.route, this.tracks, p.x, p.z, v.walkSpeed, v.convoySpeed, v.craneRange, this.home);
      // Sprinting home instead (Keith 2026-10-26): at about the legs' top speed, for the fuel per metre.
      returnPoint(v, this.route, this.tracks, p.x, p.z, v.boundTop * 0.9, v.convoySpeed, v.craneRange, this.homeSprint);
    }
    const eta = this.home.reachable ? this.home.eta : Infinity;
    const warn = exp.state === "out" && fuelOn ? fuelWarning(v, fuel.left, eta) : 0;
    inp.mark?.("way home");
    if (warn === 2 && this.warn < 2) this.sound.warn();
    this.warn = warn;

    // The radar: the slow lists a few times a second, the rest every frame.
    this.slowT -= dt;
    const w = this.world;
    w.mech.x = p.x; w.mech.z = p.z;
    w.convoy = this.convoy.platforms.map((q) => ({ x: q.x, z: q.z, length: q.spec.length, width: q.spec.width, heading: q.heading }));
    w.home = exp.state === "out" ? { x: this.home.x, z: this.home.z } : null;
    w.quests = this.quests.radar;
    if (this.slowT <= 0) {
      this.slowT = 0.25;
      const R = v.convoyRadar * 1.1;
      w.pois = this.sites.poisIn(p.x - R, p.z - R, p.x + R, p.z + R).map((q) => ({ id: q.id, x: q.x, z: q.z, tier: q.tier, kind: q.kind, stripped: this.sites.stripped(q) }));
      this.swarms.blobs(p.x, p.z, R, w.blobs);
      for (const b of this.banditCamps.blobs(p.x, p.z, R, this.humanBlobs)) w.blobs.push({ ...b, faction: 1 });
      w.unknown = this.camps.unknownNear(p.x, p.z, R);
      w.pads = this.pads.near(p.x, p.z, R).map((q) => ({ id: q.id, x: q.x, z: q.z, fee: padQuote(v, true, convoyDepth(this.route, q.x, q.z, v.depthTrain) / 1000, 0, 0).fee, live: this.padCall.pad?.id === q.id }));
      w.route = [];
      const head = this.route.s, out = { x: 0, z: 0, heading: 0 };
      for (let s = -100; s <= v.convoyRadar * 1.6; s += 50) { this.route.ahead(head + s, out); w.route.push({ x: out.x, z: out.z }); }
      // The road a good way back too, and the depth rings round it.
      w.band = []; w.rings = v.depthRings > 0 ? [v.depthNear, v.depthOut, v.depthDeep] : [];
      if (w.rings.length) for (let s = -v.convoyRadar * 1.6; s <= v.convoyRadar * 1.6; s += 100) { this.route.ahead(head + s, out); w.band.push({ x: out.x, z: out.z }); }
    }
    const sr = v.mechRadar * Math.max(1.1, v.radarEnemySense * 1.05);
    this.swarms.contacts(p.x, p.z, sr, w.contacts);
    this.droids.contacts(p.x, p.z, sr, w.contacts);
    this.striders.contacts(p.x, p.z, sr, w.contacts);
    this.crushers.contacts(p.x, p.z, sr, w.contacts);
    for (const c of this.banditCamps.contacts(p.x, p.z, sr, this.humanContacts.splice(0))) w.contacts.push({ ...c, id: c.id + 1e9, faction: 1 });
    // Bandit mechs on the field (they used to drop off the scope the moment they closed in, 2026-12-22).
    let mechId = 6e9;
    for (const u of [...this.fieldMechs.list(), ...this.forts.mechs.list()]) {
      const m = u.sim.pelvis; mechId++;
      if (u.alive && Math.hypot(m.x - p.x, m.z - p.z) < sr) w.contacts.push({ id: mechId, x: m.x, z: m.z, kind: 2, faction: 1 });
    }
    for (const c of this.bands.contacts(p.x, p.z, sr, this.humanContacts.splice(0))) w.contacts.push({ ...c, id: c.id + 2e9, faction: 1 });
    // Moving danger as heat: packs and raids (hotter hunting), and blasts for a few seconds.
    const heat = (w.heat ??= []);
    heat.length = 0;
    for (const q of this.threats.packs) heat.push({ id: q.id, x: q.x, z: q.z, guess: q.kind === "raid" ? q.n * 1.5 : q.n, awake: q.state !== "roam" });
    for (const b of this.blasts) heat.push({ id: b.id, x: b.x, z: b.z, guess: 20 * Math.max(0, 1 - b.t / 6), awake: true });
    // War band columns (their own heat colour) and the fights going on out of view (a flicker).
    for (const l of this.lances.lances) if (l.state !== "live") heat.push({ id: l.id, x: l.x, z: l.z, guess: l.n * 8, awake: l.state !== "roam", faction: 1 });
    for (const c of this.columns.cols) if (c.state !== "live") heat.push({ id: c.id, x: c.x, z: c.z, guess: c.kinds.length * 2.5, awake: c.state !== "roam", faction: 1 });
    for (const f of this.skirmish.fighting()) heat.push({ id: "fight:" + f.id, x: f.x, z: f.z, guess: 10 + Math.sqrt(f.power) * 2, awake: true, faction: 1, fighting: true });
    inp.mark?.("radar lists");
    const aboard = !SAND.has(carry.state);
    const zev = this.zoom.update(dt, linked(v, w, aboard));
    if (zev) this.sound.zoom(zev === "out");
    const range = this.zoom.range;
    const mode = range > Math.sqrt(v.mechRadar * v.convoyRadar) ? "convoy" : "mech";
    const sm = this.seeker.mode, seek = sm ? seekNearest(sm, v, w) : null;
    // The scope redraws at radarHz (perf pass 2026-10-31): its picture and drawing are the dear part.
    this.radarDt += dt;
    if (this.radarDt >= 1 / Math.max(1, v.radarHz)) {
      const pic = radarPicture(v, w, mode);
      pic.seek = seek;
      this.radar.draw(this.radarDt, pic, range, (v.camYaw * Math.PI) / 180, sim.heading, warn);
      this.radarDt = 0;
    }
    inp.mark?.("radar draw");

    // HUD.
    const s = this.sites.salvage;
    let prompt = this.padPrompt() || (exp.state === "out" && onSand ? this.quests.prompt : "");
    if (!prompt && exp.state === "out" && onSand) {
      if (s.active) prompt = `Stripping ${s.active.label}… ${Math.round(s.active.progress * 100)}%  (${foot ? "by hand: slower, quieter" : "loud"})`;
      else if (s.blocked) prompt = `Cargo full: ${s.blocked.label} pays ${s.pay(s.blocked)} scrap, ${Math.max(0, exp.room)} cells free · I: drop something`;
      else if (this.hulkOpen) prompt = this.hulks.pulling ? `Pulling ${itemName(this.hulks.pulling.item)}… ${Math.round(this.hulks.pulling.t / this.hulks.pulling.time * 100)}%` : `Click a part to pull it · E: close`;
      else if (this.eHulk?.jammed) prompt = `The ${this.eHulk.label.toLowerCase()} hulk is jammed: nothing more comes off · E: look`;
      else if (this.eHulk) prompt = `E: salvage the ${this.eHulk.label.toLowerCase()} hulk (${this.eHulk.parts.length} part${this.eHulk.parts.length === 1 ? "" : "s"}${this.eHulk.pulls ? ` · ${this.eHulk.pulls} pulled` : ""})`;
      else if (this.eDrop) prompt = `E: take ${itemName(this.eDrop.item)}${s.inReach ? ` · step closer to ${s.inReach.label} to strip it` : ""}`;
      else if (s.inReach) prompt = `Hold E: strip ${s.inReach.label}${foot ? " by hand" : ""} (+${s.pay(s.inReach)} scrap, at risk until the crane has you)`;
    }
    this.hud.update(dt, {
      exp, fuelOn, fuelLeft: fuel.left, fuelShare: fuel.share, eta: exp.state === "out" ? eta : null, warn, prompt,
      sprint: exp.state === "out" && this.homeSprint.reachable
        ? { eta: this.homeSprint.eta, fuel: this.homeSprint.walk * v.boundTop * 0.9 * v.homePace * v.fuelBound } : null,
      canRecall: exp.state === "out" && player.alive,
      pad: this.padHud(), depth: exp.state === "out" ? { m: this.depth.depth(p.x, p.z), live: this.depth.liveDepth(p.x, p.z), ring: this.depth.ring(p.x, p.z) } : null,
      threat: v.threatOn > 0 && (exp.state === "out" || this.runThreat.m > 1) ? this.threatHud(foot ? pl!.x : p.x, foot ? pl!.z : p.z, exp.state === "out") : null,
      heat: { v: this.sites.salvage.heat, max: v.heatMax, pack: v.heatPack, raid: v.heatRaid }, bankShow: v.bankShow, seek: this.seeker.label(seek),
    });
    inp.mark?.("expedition hud");
    // Contracts and HVTs (before the loot panel drains the expedition's events: they deliver and fail on them).
    this.quests.update(dt, {
      out: exp.state === "out", onSand, eHeld: inp.eHeld && !inp.demo, jHeld: !!inp.jHeld && !inp.demo,
      mech: { x: p.x, z: p.z, alive: player.alive }, pilot: foot && pl!.alive ? { x: pl!.x, z: pl!.z } : null, expEvents: exp.events,
    });
    inp.mark?.("contracts");
    // Loot: drops picked up, clumps flying in, the loot panel (after the HUD, which holds its slot).
    const pa = foot && pl!.alive ? pl! : null;
    this.loot.update(dt, {
      mech: { x: p.x, y: p.y + 1.5, z: p.z, grabs: !foot && player.alive && onSand },
      pilot: pa ? { x: pa.x, y: this.field.height(pa.x, pa.z) + 1.2, z: pa.z } : null,
      grab: this.grab, camera: this.camera, canvas: inp.canvas,
    });
    inp.mark?.("loot");
    this.updateKitOrbs(dt, onSand, foot, pl);
    inp.mark?.("kit pickups");
  }

  /** Back at the convoy: the kits topped up (Keith 2026-11-14). */
  private restockKits() {
    const n = this.player.kits.restock(this.player.v.kitHome);
    if (n > 0) this.hud.note(`Repair kits restocked · ${this.player.kits.count}/${this.player.v.kitMax}`, "#9dffb0", 3);
  }

  private kitOrbsShown = new Set<string>();
  /** Kit pickups: walked over by the mech (or the pilot on foot) on the sand, taken unless the kits are full. */
  private updateKitOrbs(dt: number, onSand: boolean, foot: boolean, pl: LoopPilot | null | undefined) {
    const { player, kitOrbs, kitOrbsDraw } = this, p = player.sim.pelvis, full = player.kits.count >= player.v.kitMax;
    const who = [];
    if (onSand && !foot && player.alive) who.push({ x: p.x, z: p.z, full });
    if (onSand && foot && pl?.alive) who.push({ x: pl.x, z: pl.z, full });
    const taken = kitOrbs.update(dt, who, { x: p.x, z: p.z });
    for (const e of kitOrbs.events) {
      if (e.type === "dropped") { kitOrbsDraw.add(e.orb); this.kitOrbsShown.add(e.orb.id); }
      else if (e.type === "taken") { kitOrbsDraw.remove(e.orb.id); this.kitOrbsShown.delete(e.orb.id); }
      else { kitOrbsDraw.remove(e.id); this.kitOrbsShown.delete(e.id); }
    }
    kitOrbs.events.length = 0;
    for (let k = 0; k < taken; k++) if (player.kits.restock(1)) { this.kitsFound++; this.hud.note(`Repair kit · ${player.kits.count}/${player.v.kitMax}`, "#9dffb0", 2); this.sound.banked(); }
    kitOrbsDraw.update(dt);
  }

  /**
   * Extraction pads: hold E on one to call the pickup, then roam until it hovers in and you board it (pads.ts has the rules); here the beacon's effects on the camps,
   * packs and war bands, the messages, the sounds, and what the HUD and the drawing are told.
   */
  private updatePads(dt: number, inp: LoopInput, pilot: LoopPilot | null) {
    const { v, player, exp, padCall: call } = this, p = player.sim.pelvis;
    const who = pilot ?? { x: p.x, z: p.z, alive: player.alive };
    const on = this.pads.nearest(who.x, who.z, v.padRadius);
    const unlocked = this.unlocks.has("pickup");
    call.update(dt, on, {
      x: who.x, z: who.z, alive: who.alive, eHeld: inp.eHeld && !inp.demo, unlocked,
      convoyM: convoyDepth(this.route, who.x, who.z, v.depthTrain),
    });
    for (const e of call.events) {
      if (e.type === "called") {
        this.hud.note(`Pickup called · ${e.quote.fee} scrap · inbound in ${clock(e.quote.wait)} · keep moving, be back by then`, "#8fd0ff", 5);
      } else if (e.type === "refused") {
        this.hud.note(e.reason === "locked" ? "Extraction pickups are not bought yet (convoy terminal)" : `Not enough scrap for the fee${v.padBankTopUp >= 0.5 ? " (carried plus bank)" : " (carried scrap only)"}`, "#ffb09a", 4);
      } else if (e.type === "cancelled") {
        this.hud.note(`Call cancelled · ${e.refundCarried + e.refundBank} scrap refunded`, "#ffcf7a", 4);
      } else if (e.type === "beacon") {
        const { x, z } = e.pad;
        this.swarms.noise(x, z, v.padWake); this.banditCamps.noise(x, z, v.padWake);
        this.columns.noise(x, z, v.padPull);
        const n = this.threats.pullNear(x, z, v.padPull);
        if (e.first) { this.hud.note(`Beacon lit: it carries${n ? ` · ${n} pack${n > 1 ? "s" : ""} turning your way` : ""}`, "#ff9a7a", 4); this.sound.alarm(); }
      } else if (e.type === "arrived") {
        this.hud.note(`Pickup overhead · get under it and hold ${v.padBoard.toFixed(0)} s · it waits ${clock(v.padLoiter)}`, "#8fd0ff", 5); this.sound.alarm();
      } else if (e.type === "missed") {
        this.hud.note("The pickup left without you · the fee is gone", "#ffb09a", 5);
      } else if (e.type === "raid") {
        this.heatAnswer("raid");
      } else if (e.type === "extracted") {
        this.sound.banked(); this.restockKits();
      }
    }
    call.events.length = 0;
    // The nearest pad, and the price of calling it now.
    const q = this.pads.nearest(who.x, who.z, 3000);
    this.nearPad = q ? { pad: q, dist: Math.hypot(q.x - who.x, q.z - who.z), quote: padQuote(v, unlocked, convoyDepth(this.route, q.x, q.z, v.depthTrain) / 1000, exp.scrapAtRisk, exp.bank.scrap), on: q === on } : null;
    // Drawing.
    this.padList = this.pads.near(who.x, who.z, 760, this.padList);
    const mid = this.convoy.platforms[Math.floor(this.convoy.platforms.length / 2)];
    this.padMech.set(who.x, this.field.height(who.x, who.z) + 4.4, who.z);
    this.padDraw.update(dt, v, this.padList, inp.night ?? 0, call, this.padMech, mid);
  }

  /** The pickup prompt for the top of the screen ("" when there is nothing to say). */
  padPrompt(): string {
    const c = this.padCall, n = this.nearPad;
    const who = this.padMech, far = Math.hypot(c.hx - who.x, c.hz - who.z);
    if (c.state === "waiting") return c.hold > 0 ? `Cancelling… ${Math.round(c.hold * 100)}%` : `Pickup in ${clock(c.remaining)} · ${Math.round(far)} m to the pad · the beacon is loud${n?.on ? " · hold E: cancel" : ""}`;
    if (c.state === "hovering") return c.under ? `Boarding… ${Math.round(c.board * 100)}% · stay under it` : `Pickup hovering ${Math.round(far)} m off · get under it · leaves in ${clock(c.remaining)}`;
    if (c.state === "lifting") return "Lifting off…";
    if (!n || !n.on || this.exp.state !== "out") return "";
    const q = n.quote;
    if (c.hold > 0) return `Calling… ${Math.round(c.hold * 100)}%`;
    if (q.reason === "locked") return "Extraction pad · pickups not bought yet (convoy terminal)";
    const short = q.reason === "short" ? ` · NOT ENOUGH SCRAP${this.v.padBankTopUp >= 0.5 ? "" : " CARRIED"}` : "";
    return `Hold E: call the pickup · ${quoteText(q)} · wait ${clock(q.wait)}${short}`;
  }

  /** The HUD column's pad line. */
  private padHud() {
    const n = this.nearPad;
    if (!n || this.exp.state !== "out") return null;
    return { dist: n.dist, quote: n.quote, state: this.padCall.state as CallState, remaining: this.padCall.remaining, text: quoteText(n.quote) };
  }

  /**
   * The raider faction and the meetings between factions (Keith 2026-10-28): bandit camps stream and stir, war band
   * columns wander, hear and come onto the field, the fight director points every live group at its enemies through
   * the register, and groups off the field that meet fight by the numbers and leave wreckage and loot.
   */
  /** What is on the mech now, in the pacing's points, and the breather and the lull it calls (pacing.ts). */
  private updatePacing(dt: number, hunting: boolean, at: { x: number; z: number }) {
    const { v, pacing, bf } = this, reg = bf.register, near2 = v.paceNear * v.paceNear;
    let load = 0;
    const grazers = reg.owners.findIndex((o) => o.name === "crushers") + 1;
    if (hunting) for (let e = 0; e < reg.count; e++) {
      if (reg.team[e] === this.player.team || reg.flags[e] & (FLAG.Asleep | FLAG.Down) || !(reg.flags[e] & FLAG.Hittable)) continue;
      const dx = reg.x[e] - at.x, dz = reg.z[e] - at.z;
      const d2 = dx * dx + dz * dz;
      // A crusher grazes until you bother it: only one close by counts.
      if (d2 > near2 || (reg.owner[e] === grazers && d2 > 40 * 40)) continue;
      const k = reg.kind[e];
      if (k === KIND.Mech) load += reg.owners[reg.owner[e] - 1].name === "replicas" ? POINTS.big : POINTS.mech;
      else if (k === KIND.Vehicle) load += POINTS.vehicle;
      else if (k === KIND.Unit) load += reg.flags[e] & FLAG.Light ? POINTS.small : reg.r[e] > 1.6 ? POINTS.big : POINTS.mid;
    }
    const outThere = hunting && !this.nearHome(at.x, at.z);
    pacing.update(dt, load, hunting ? this.threatDanger(at.x, at.z) : 0, hunting);
    for (const e of pacing.events) if (e.breather >= 5) this.hud.note(`Clear · ${clock(e.lasted)} of fighting`, "#bdf0c8", 3);
    pacing.events.length = 0;
    if (!outThere) pacing.quiet = 0;
    else if (pacing.bored()) this.threats.pull({ x: at.x, z: at.z, out: true, loud: false });
  }

  private lanceEvents: LanceEvent[] = [];
  private updateHumans(dt: number, hunting: boolean, prey: Prey | undefined, pilot: { x: number; z: number; notice: number } | null, bandPrey: Prey | undefined = prey) {
    const { v, player, bf } = this, sim = player.sim;
    const m = pilot ?? sim.pelvis;
    this.banditCamps.update(dt, hunting, prey, pilot);
    this.forts.update(dt, hunting, prey);
    for (const [poi, t] of this.fortCalls) {
      if (t < 0) continue;
      const left = t - dt;
      this.fortCalls.set(poi, left);
      const f = this.forts.live.get(poi);
      if (left > 0 || !f || !hunting) { if (!f) this.fortCalls.set(poi, -1); continue; }
      // Out of the fortress on the mech's side, a little round from it, hunting the mech.
      const a = Math.atan2(m.x - f.L.x, m.z - f.L.z) + 0.9, R = f.L.reach + 30;
      this.columns.place(f.L.x + Math.sin(a) * R, f.L.z + Math.cos(a) * R, Math.round(v.fortReinforce), m.x, m.z, this.threatDanger(f.L.x, f.L.z));
      this.hud.note("War band out of the fortress", "#ff7ad0", 4);
      this.fortCalls.set(poi, -1);
    }
    const evs = this.columns.update(dt, { x: m.x, z: m.z, out: hunting, loud: this.loud, gate: this.pacing.admit, standoff: v.paceStandoff });
    for (const e of evs) { this.pacing.arrived(e.col.id); this.bands.bring(e.col); this.hud.note(`War band · ${e.col.kinds.length} vehicles`, "#ff7ad0", 4); this.sound.alarm(); }
    this.bands.update(dt, bandPrey ?? player, hunting, m);
    // Bandit mech lances (lances.ts): the ones that close with the mech come onto the field; camp guards with their camps.
    this.lanceEvents = this.lances.update(dt, { x: m.x, z: m.z, out: hunting, loud: this.loud, danger: hunting ? this.threatDanger(m.x, m.z) : 0, gate: this.pacing.admit, standoff: v.paceStandoff }, this.lanceEvents);
    for (const e of this.lanceEvents) {
      this.pacing.arrived(e.lance.id);
      this.fieldMechs.bring(e.lance);
      if (e.lance.n > 0) { this.hud.note(`Bandit mech${e.lance.n > 1 ? `s · ${e.lance.n}` : ""} incoming`, "#ff7ad0", 4); this.sound.alarm(); }
    }
    this.fieldMechs.update(dt, hunting);
    // Who fights whom in view.
    const gl = this.groupList;
    gl.length = 0;
    for (const g of this.swarms.groups()) gl.push(g);
    for (const g of this.banditCamps.groups()) gl.push(g);
    for (const g of this.bands.groups()) gl.push(g);
    this.director.update(dt, gl, bf.register);
    // Off the field: numbers, wreckage and loot.
    this.skirmish.update(dt, m.x, m.z);
    for (const ev of this.skirmish.events) {
      this.clashes++;
      const n = this.clashSeq++;
      this.sites.addExtra(aftermathSite(ev, v, n));
      for (let k = 0, d = clashDrops(ev, v); k < d; k++) this.loot.drops.roll(`clash:${ev.id}:${n}:${k}`, 1, ev.x + (k - d / 2) * 2.5, ev.z, this.dropCtx(ev.x, ev.z));
      const dist = Math.round(Math.hypot(ev.x - m.x, ev.z - m.z));
      if (dist < v.clashNote) this.hud.note(`A fight out there is over · ${ev.lostRobots + ev.lostRaiders} lost · wreckage ${dist} m`, "#ffe9a8", 4);
    }
    this.skirmish.events.length = 0;
  }

  /**
   * Packs, raids and blasts (threats.ts): step them against the mech, or the pilot when he's out on foot (loud while
   * firing, stripping, sprinting or dashing; once in, the robots go for the swarm's prey like the camps), bring the ones that engage in as robots, keep the live ones' centre and count, hand them back when left
   * far behind; dust plumes over the moving ones, blasts out there, the raid warning, marks at the screen's edge.
   */
  private updateThreats(dt: number, hunting: boolean, canvas?: HTMLCanvasElement, pilot?: { x: number; z: number } | null) {
    const { player, v, swarms, threats, bf, field } = this, sim = player.sim;
    // Packs and raids home on whoever is out there: the mech, or the pilot on foot (quiet, unless stripping by hand).
    const p = pilot ?? sim.pelvis;
    const loud = !!this.sites.salvage.active || (!pilot && (player.upper.guns.some((g) => g.firing || g.spin > 0.3)
      || sim.speed > v.walkSpeed + 0.5 || player.dash.active || player.bound.on));
    this.loud = loud;
    if (swarms.anyAwake || this.banditCamps.anyAlert || this.forts.anyAlert) threats.engaged = true;
    this.at.x = p.x; this.at.z = p.z;
    this.events = threats.update(dt, { x: p.x, z: p.z, out: hunting, loud, danger: hunting ? this.threatDanger(p.x, p.z) : 0, gate: this.pacing.admit, standoff: v.paceStandoff }, this.events);
    if (this.pending.length) { if (hunting) this.events.push(...this.pending); this.pending.length = 0; }
    for (const e of this.events) {
      if (e.type === "engage") {
        const q = e.pack;
        this.pacing.arrived(q.id);
        const raid = q.kind === "raid";
        swarms.addGroup(q.id, q.n, q.x, q.z, raid ? { mid: (v.raidMidShare + q.mid) * shareK(v), big: (v.raidBigShare + q.big) * shareK(v), bigMin: q.bigMin }
          : q.mid > 0 || q.big > 0 || q.bigMin ? { mid: (v.robotMidShare + q.mid) * shareK(v), big: (v.robotBigShare + q.big) * shareK(v), bigMin: q.bigMin } : undefined, q.hurt ?? 0, q.goal);
      } else if (e.type === "mechRaid") {
        // A raid (or the first fight) that is bandit mechs: a lance hunting the mech from the raid's distance (the first fight's: just outside its engage range).
        const me = { x: p.x, z: p.z, out: true, loud, danger: this.threatDanger(p.x, p.z) };
        const l = e.first ? this.lances.hunt("scout", me, v.lanceEngage + 20, v.lanceEngage + 50) : this.lances.hunt("raid", me, v.raidFrom, v.raidFrom * 1.15);
        // Nowhere to put the first lance (too near the convoy): the robot scout pack comes instead.
        if (!l && e.first) this.threats.engaged = false;
        if (l && !e.first) { this.hud.note(`Bandit mech raid · ${l.n} mech${l.n > 1 ? "s" : ""} · ${Math.round(Math.hypot(l.x - p.x, l.z - p.z))} m`, "#ff7ad0", 4); this.sound.alarm(); }
      } else if (e.type === "raid") {
        this.hud.note(`Raid coming · ${e.pack.n} robots · ${Math.round(Math.hypot(e.pack.x - p.x, e.pack.z - p.z))} m`, "#ff9a7a", 4);
        this.sound.alarm();
      } else {
        // Something going off out there: a burst of sand and smoke, a far bang, heat on the radar.
        const y = field.height(e.x, e.z);
        bf.dust.stomp(e.x, y, e.z, 6);
        bf.dust.smoke(e.x, y + 2, e.z, 0, 4, 0, 8, 6, 1, 0.8);
        // The recorded far boom when it's in (src/audio/samples.ts, Distant blast), else the procedural blast slowed.
        // Heard from its direction, not its place (140-380 m out is off screen, where sounds aren't played): 30 m
        // toward it from the mech, quieter the farther it is.
        const dx = e.x - p.x, dz = e.z - p.z, d = Math.max(1, Math.hypot(dx, dz)), k = Math.min(1, 30 / d);
        const near = new THREE.Vector3(p.x + dx * k, y, p.z + dz * k);
        if (sampleBankOf(bf.sfx)?.liveSound("distantBlast")) bf.sfx.playSound("distantBlast", near, Math.max(0.35, Math.min(1, 200 / d)));
        else {
          bf.sfx.playSound("blast", new THREE.Vector3(e.x, y, e.z), 0.9, 0.7);
          bf.sfx.playSound("blastTail", new THREE.Vector3(e.x, y, e.z), 0.6, 1);
        }
        bf.waves?.post("default", e.x, y + 1, e.z, 6);
        this.blasts.push({ id: `blast:${this.blastSeq++}`, x: e.x, z: e.z, t: 0 });
      }
    }
    // Live ones: where they are and how many are left; left far behind, back to wandering.
    for (const q of threats.packs) {
      if (q.state !== "live") continue;
      const g = swarms.group(q.id);
      if (!g) { q.n = 0; continue; }
      if (Math.hypot(g.x - p.x, g.z - p.z) > v.campDrop) threats.setAbstract(q, swarms.dropGroup(q.id));
      else threats.setLive(q, g.x, g.z, g.n);
    }
    for (let k = this.blasts.length - 1; k >= 0; k--) if ((this.blasts[k].t += dt) > 6) this.blasts.splice(k, 1);
    // Dust plumes over packs on the move (on screen or near it).
    this.plumeT -= dt;
    if (this.plumeT <= 0) {
      this.plumeT = 0.25;
      for (const q of threats.packs) {
        if (q.state === "live" || q.speed < 0.5) continue;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d > Math.min(v.plumeRange, 260)) continue;
        const k = Math.min(2.5, 0.6 + Math.sqrt(q.n) * 0.3) * (q.state === "hunt" ? 1.5 : 1);
        bf.dust.stomp(q.x, field.height(q.x, q.z), q.z, k, Math.sin(q.heading) * q.speed, Math.cos(q.heading) * q.speed);
      }
    }
    // Marks at the screen's edge.
    if (!canvas) return;
    const marks: Mark[] = [];
    for (const q of threats.packs) {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > v.plumeRange) continue;
      // Live ones keep their mark until they're on screen (the mark hides itself then).
      const raid = q.kind === "raid", coming = q.state !== "roam";
      marks.push({ id: q.id, x: q.x, y: field.height(q.x, q.z) + 3, z: q.z, text: raid ? "RAID" : q.state === "live" ? "CONTACT" : coming ? "DUST · COMING" : "DUST",
        color: raid ? "#ff7a5a" : coming ? "#ffb347" : "#e8d6b0", strength: raid || coming ? 1 : 1 - d / (v.plumeRange * 1.2) });
    }
    for (const l of this.lances.lances) {
      const d = Math.hypot(l.x - p.x, l.z - p.z);
      if (d > v.plumeRange || l.state === "roam") continue;
      marks.push({ id: l.id, x: l.x, y: field.height(l.x, l.z) + 5, z: l.z, text: l.state === "live" ? "MECH" : "MECH · COMING", color: "#ff7ad0", strength: 1 });
    }
    for (const b of this.blasts) marks.push({ id: b.id, x: b.x, y: field.height(b.x, b.z) + 3, z: b.z, text: "BLAST", color: "#ffd27a", strength: 1 - b.t / 6 });
    for (const m of this.quests.marks) marks.push(m);
    this.marks.update(this.camera, canvas, marks, p);
  }

  /**
   * The demo out in the field: walk to the nearest unstripped POI ahead of the convoy, strip a couple of spots
   * (shooting anything that comes), then head for the return point. Null when done (the lab's demo walks to the crane).
   */
  demoField(): MoveCommand | null {
    const sim = this.player.sim, p = sim.pelvis, v = this.v, s = this.sites.salvage;
    this.demoHold = false;
    this.demoTrigger = false;
    this.demoAim = null;
    // Shoot the nearest awake robot within 40 m.
    const sw = this.swarms.sw;
    let best = 40, bi = -1;
    for (let i = 0; i < sw.hi; i++) if (sw.state[i] < DOWN && !sw.frozen[i]) { const d = Math.hypot(sw.px[i] - p.x, sw.pz[i] - p.z); if (d < best) { best = d; bi = i; } }
    if (bi >= 0) { this.demoAim = { x: sw.px[bi], y: sw.hubY[bi], z: sw.pz[bi] }; this.demoTrigger = true; }
    if (this.exp.state !== "out" || this.stripped - this.demoFrom >= 2) { this.demoGoal = null; return null; }
    if (!this.demoGoal) {
      const lead = this.convoy.bays[0], R = 500;
      let bd = Infinity;
      for (const q of this.sites.poisIn(p.x - R, p.z - R, p.x + R, p.z + R)) {
        const dx = q.x - lead.x, dz = q.z - lead.z, ahead = dx * lead.fwd.x + dz * lead.fwd.z;
        if (ahead < 0 || this.sites.stripped(q)) continue;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < bd && d < 420) { bd = d; this.demoGoal = { x: q.x, z: q.z, id: q.id }; }
      }
      if (!this.demoGoal) return null;
      this.demoFrom = this.stripped;
    }
    const g = this.demoGoal;
    // At the POI: strip its nearest spot; when it has none left, done.
    let spot = null, sd = Infinity;
    for (const q of s.spots) if (q.poi === g.id && !q.done) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < sd) { sd = d; spot = q; } }
    const near = Math.hypot(g.x - p.x, g.z - p.z) < 45;
    if (near && !spot && s.spots.some((q) => q.poi === g.id)) { this.demoFrom = -99; return null; }
    const tx = spot && near ? spot.x : g.x, tz = spot && near ? spot.z : g.z;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (spot && near && d < v.salvageReach * 0.6) {
      this.demoHold = true;
      if (!this.demoAim) this.demoAim = { x: spot.x, y: 1, z: spot.z };
      return { x: 0, z: 0, sprint: false };
    }
    return { x: dx / Math.max(1e-6, d), z: dz / Math.max(1e-6, d), sprint: d > 60 };
  }

  /** The demo heading home: toward the return point while it's far (null near: the lab walks up to the crane). */
  demoHome(): MoveCommand | null {
    const p = this.player.sim.pelvis, h = this.home;
    const dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz);
    if (this.exp.state !== "out" || d < 50 || !h.reachable) return null;
    return { x: dx / d, z: dz / d, sprint: false };
  }

  /** Debug line for the frame HUD. */
  get line() {
    const e = this.exp, sw = this.swarms;
    return this.pacing.line + ` · expedition ${e.state}${e.state === "out" ? ` ${Math.round(e.outFor)} s` : ""} · fuel ${this.v.fuelOn > 0 ? `${Math.round(this.fuel.left)} s` : "off"} · home ${this.home.reachable ? Math.round(this.home.eta) + " s" : "unreachable"} (${this.home.crane ? "rear" : "front"} crane) · radar ${this.zoom.mode} ${Math.round(this.zoom.range)} m · POIs built ${this.sites.count} · camps & packs on the field ${sw.campsLive}, robots ${sw.count} (${sw.awake} awake), crushers ${this.crushers.count} (${this.crushers.calls} swarms called) · raiders: bandit camps ${this.banditCamps.campsLive} (${this.banditCamps.count} up, ${this.banditCamps.alert} alert), war bands ${this.bands.columnsLive} (${this.bands.count} vehicles), columns ${this.columns.cols.length} · fortresses ${this.forts.live.size} (${this.forts.count} up${this.forts.anyAlert ? ", alert" : ""}, gates ${this.forts.gates.list.filter((g) => g.down).length}/${this.forts.gates.list.length} down) · hubs ${this.hubs.live.size} (fabricators ${this.hubs.fabs.list.filter((s) => !s.down).length}/${this.hubs.fabs.list.length} up) · fights: ${this.director.count} engaged in view, ${this.skirmish.clashes.length} off view, ${this.clashes} resolved · packs ${this.threats.packs.filter((q) => q.kind !== "raid").length} (${this.threats.packs.filter((q) => q.state === "hunt").length} hunting), raids ${this.threats.packs.filter((q) => q.kind === "raid").length}, next raid ${Math.round(this.threats.raidT)} s, first fight ${this.threats.engaged ? "had" : "not yet"} · banked ${e.counts.banked}, recalled ${e.counts.recalled}, fuel ${e.counts.fuel}, lost ${e.counts.destroyed}, pilot killed ${e.counts.pilot}`;
  }
}

/** 0..1 from a spot's id (FNV-1a): whether stripping it finds a repair kit. */
function kitRoll(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}
