// The game's tuning values: every system's defaults in one object, their sliders, and the panel's topics (rule 3 in
// CLAUDE.md). A new system's DEFAULTS, PARAMS and groups go here; one left out is an error under ?strict.
import { type Param } from "../../src/core/tweaks";
import { ISO_DEFAULTS, ISO_PARAMS } from "../../src/core/isoCamera";
import { TERRAIN_DEFAULTS, TERRAIN_PARAMS } from "../../src/world/terrain";
import { STREAM_DEFAULTS, STREAM_PARAMS } from "../../src/world/chunks";
import { CRATER_DEFAULTS, CRATER_PARAMS } from "../../src/world/craters";
import { DEATH_DEFAULTS, DEATH_PARAMS } from "../../src/physics/deaths";
import { LOOK_DEFAULTS, LOOK_PARAMS, LIGHT_GROUPS } from "../../src/world/look";
import { WALKER_DEFAULTS, WALKER_PARAMS } from "../../src/mech/walkerTuning";
import { UPPER_DEFAULTS, UPPER_PARAMS } from "../../src/mech/upper";
import { TOON_DEFAULTS, TOON_PARAMS } from "../../src/look/toon";
import { DENT_DEFAULTS, DENT_PARAMS } from "../../src/fx/dents";
import { MINIGUN_FX_DEFAULTS, MINIGUN_FX_PARAMS } from "../../src/fx/minigun";
import { DUST_DEFAULTS, DUST_PARAMS } from "../../src/fx/dust";
import { SFX_DEFAULTS, SFX_PARAMS } from "../../src/audio/sfx";
import { MECH_DEFAULTS, MECH_PARAMS } from "../../src/game/mechUnit";
import { POISE_TOPIC } from "../../src/game/poise";
import { ROUTE_DEFAULTS, ROUTE_PARAMS } from "../../src/convoy/route";
import { PLATFORM_DEFAULTS, PLATFORM_PARAMS } from "../../src/convoy/platform";
import { CRANE_DEFAULTS, CRANE_PARAMS } from "../../src/convoy/crane";
import { CARRY_DEFAULTS, CARRY_PARAMS } from "../../src/convoy/carry";
import { AIRLIFT_DEFAULTS, AIRLIFT_PARAMS, AIRLIFT_GROUP } from "../../src/convoy/airlift";
import { DECK_DEFAULTS, DECK_PARAMS } from "../../src/convoy/deck";
import { TRAIN_DEFAULTS, TRAIN_PARAMS } from "../../src/convoy/train";
import { TRACK_DEFAULTS, TRACK_PARAMS } from "../../src/convoy/tracks";
import { CONVOY_SOUND_DEFAULTS, CONVOY_SOUND_PARAMS, CONVOY_SOUND_GROUP } from "../../src/convoy/convoySound";
import { PIPE_DEFAULTS, PIPE_PARAMS } from "../../src/convoy/pipes";
import { TRAIL_DEFAULTS, TRAIL_PARAMS } from "../../src/convoy/trail";
import { ESCORT_DEFAULTS, ESCORT_PARAMS } from "../../src/convoy/escort";
import { DEFENCE_DEFAULTS, DEFENCE_PARAMS } from "../../src/convoy/defence";
import { GUARD_DEFAULTS, GUARD_PARAMS, GUARD_GROUPS } from "../../src/convoy/guard";
import { GUARDIAN_DEFAULTS, GUARDIAN_PARAMS, GUARDIAN_GROUPS } from "../../src/convoy/guardians";
import { DECK_MECH_DEFAULTS, DECK_MECH_PARAMS, DECK_MECH_GROUPS } from "../../src/convoy/deckMechs";
import { SUMMON_DEFAULTS, SUMMON_PARAMS, SUMMON_TOPIC } from "../../src/summon/summons";
import { SAFE_GROUPS } from "../../src/convoy/safeZone";
import { PLOUGH_FX_DEFAULTS, PLOUGH_FX_PARAMS } from "../../src/convoy/ploughFx";
import { LOOP_DEFAULTS, LOOP_PARAMS, LOOP_TOPICS } from "../../src/expedition/loop";
import { SIM_DEFAULTS, SIM_PARAMS } from "../../src/sim/host";
import { GROUND_GRID_DEFAULTS, GROUND_GRID_PARAMS } from "../../src/world/groundGrid";
import { TARGET_DEFAULTS, TARGET_PARAMS } from "../../src/game/targeting";
import { WEAPON_DEFAULTS, WEAPON_PARAMS, WEAPON_TOPIC } from "../../src/weapons/tuning";
import { SAMPLE_TOPIC } from "../../src/audio/samples";
import { SHOT_DEFAULTS, SHOT_PARAMS } from "../../src/game/shots";
import { BAR_DEFAULTS, BAR_PARAMS } from "../../src/ui/healthBars";
import { WALKWAY_DEFAULTS, WALKWAY_PARAMS } from "../../src/convoy/walkways";
import { ON_FOOT_DEFAULTS, ON_FOOT_PARAMS, PILOT_TOPIC } from "../../src/pilot/onFoot";
import { VITALS_DEFAULTS, VITALS_PARAMS } from "../../src/ui/vitalsHud";
import { DOLL_DEFAULTS, DOLL_PARAMS } from "../../src/ui/mechDoll";
import { strictValues } from "../../src/core/strictValues";
import { GRID_DEFAULTS, GRID_PARAMS } from "../../src/items/grid";
import { GRID_SIZE_DEFAULTS, GRID_SIZE_PARAMS } from "../../src/items/gridSize";
import { ABILITY_TOPIC } from "../../src/abilities/abilities";
import { LOADOUT_DEFAULTS, LOADOUT_PARAMS } from "../../src/items/loadout";
import { LOOT_DEFAULTS, LOOT_PARAMS } from "../../src/items/generate";
import { BIOME_DEFAULTS, BIOME_PARAMS } from "../../src/world/biomes";
import { ROCK_DEFAULTS, ROCK_PARAMS } from "../../src/world/rock";
import { SHALLOWS_DEFAULTS, SHALLOWS_PARAMS } from "../../src/world/shallows";
import { WATER_FX_DEFAULTS, WATER_FX_PARAMS } from "../../src/fx/water";
import { JOURNEY_DEFAULTS, JOURNEY_PARAMS, JOURNEY_GROUP } from "../../src/expedition/journey";
import { TREE_DEFAULTS, TREE_PARAMS, TREE_GROUPS } from "../../src/progression/tree";
import { SURVEY_DEFAULTS, SURVEY_PARAMS, SURVEY_GROUP } from "../../src/progression/survey";

export const V = strictValues({
  // The summoner's units first (their counts come from the fitted summoner gear; src/summon/gear.ts).
  ...SUMMON_DEFAULTS,
  ...WALKER_DEFAULTS, ...UPPER_DEFAULTS, ...MINIGUN_FX_DEFAULTS, ...SFX_DEFAULTS, ...TOON_DEFAULTS, ...ISO_DEFAULTS,
  ...TERRAIN_DEFAULTS, ...STREAM_DEFAULTS, ...LOOK_DEFAULTS, ...DUST_DEFAULTS, ...DENT_DEFAULTS, ...MECH_DEFAULTS,
  ...ROUTE_DEFAULTS, ...PLATFORM_DEFAULTS, ...CRANE_DEFAULTS, ...CARRY_DEFAULTS, ...AIRLIFT_DEFAULTS, ...DECK_DEFAULTS,
  ...TRAIN_DEFAULTS, ...TRACK_DEFAULTS, ...CONVOY_SOUND_DEFAULTS, ...PIPE_DEFAULTS, ...TRAIL_DEFAULTS, ...ESCORT_DEFAULTS, ...DEFENCE_DEFAULTS, ...GUARD_DEFAULTS, ...GUARDIAN_DEFAULTS, ...DECK_MECH_DEFAULTS,
  ...LOOP_DEFAULTS, ...PLOUGH_FX_DEFAULTS, ...ON_FOOT_DEFAULTS, ...WALKWAY_DEFAULTS, ...LOOT_DEFAULTS, ...LOADOUT_DEFAULTS, ...TARGET_DEFAULTS, ...WEAPON_DEFAULTS, ...SHOT_DEFAULTS, ...BAR_DEFAULTS, ...VITALS_DEFAULTS, ...DOLL_DEFAULTS, ...GRID_DEFAULTS, ...GRID_SIZE_DEFAULTS, ...CRATER_DEFAULTS, ...DEATH_DEFAULTS, ...SIM_DEFAULTS, ...GROUND_GRID_DEFAULTS, ...TREE_DEFAULTS, ...SURVEY_DEFAULTS,
  ...BIOME_DEFAULTS, ...ROCK_DEFAULTS, ...SHALLOWS_DEFAULTS, ...WATER_FX_DEFAULTS, ...JOURNEY_DEFAULTS,
  // The convoy starts in the desert (2026-12-25): other biomes are somewhere to head for.
  biomeStartDesert: 1,
  radius: 5, shadowBox: 60,
  // The convoy lab runs the day (Keith 2026-10-28); the other labs hold a fixed noon unless ?time= is given.
  dayCycle: 1, dayRun: 1, timeOfDay: 16,
}, "the game's values");
// No summoner gear until the loadout says so (the summoner lab's defaults would put drones and a swarm on every mech).
Object.assign(V, { repCount: 0, droneCount: 0, swarmCount: 0, compCount: 0 });
export const DEFAULTS = { ...V };
export const PARAMS: Param[] = [
  ...SUMMON_PARAMS,
  ...ON_FOOT_PARAMS, ...VITALS_PARAMS, ...DOLL_PARAMS, ...GRID_PARAMS, ...GRID_SIZE_PARAMS, ...WALKWAY_PARAMS, ...LOOT_PARAMS, ...LOADOUT_PARAMS, ...WEAPON_PARAMS, ...SHOT_PARAMS, ...BAR_PARAMS, ...TARGET_PARAMS,
  ...LOOP_PARAMS, ...ROUTE_PARAMS, ...PLOUGH_FX_PARAMS, ...TRAIN_PARAMS, ...PLATFORM_PARAMS, ...TRACK_PARAMS, ...CONVOY_SOUND_PARAMS, ...TRAIL_PARAMS, ...PIPE_PARAMS, ...ESCORT_PARAMS, ...DEFENCE_PARAMS, ...GUARD_PARAMS, ...GUARDIAN_PARAMS, ...DECK_MECH_PARAMS, ...CRANE_PARAMS, ...CARRY_PARAMS, ...AIRLIFT_PARAMS, ...DECK_PARAMS, ...MECH_PARAMS, ...WALKER_PARAMS, ...UPPER_PARAMS,
  ...MINIGUN_FX_PARAMS, ...DUST_PARAMS, ...DENT_PARAMS, ...SFX_PARAMS, ...TOON_PARAMS, ...ISO_PARAMS, ...TERRAIN_PARAMS,
  ...STREAM_PARAMS, ...LOOK_PARAMS, ...CRATER_PARAMS, ...DEATH_PARAMS, ...SIM_PARAMS, ...GROUND_GRID_PARAMS, ...TREE_PARAMS, ...SURVEY_PARAMS,
  ...BIOME_PARAMS, ...ROCK_PARAMS, ...SHALLOWS_PARAMS, ...WATER_FX_PARAMS, ...JOURNEY_PARAMS,
];

/** The panel's topics: which slider groups each one shows. */
export const TOPICS = [
  PILOT_TOPIC, SUMMON_TOPIC,
  { id: "health", label: "Health and repair", groups: ["Mech health", "Repair kits", "Health HUD", "Mech doll"] },
  POISE_TOPIC,
  ABILITY_TOPIC,
  { id: "loadout", label: "Loadout", groups: ["Loot rolls", "Loot slot mix", "Bare mech", "Leg load", "Grid", "Item sizes", "Hull weapon sizes", "Salvage blocks"] },
  { id: "convoy", label: "Convoy", groups: ["Convoy route", "Train", "Footbridges", "Platforms"] },
  { id: "tracks", label: "Tracks and trail", groups: ["Tracks", CONVOY_SOUND_GROUP, "Convoy trail", "Ground dents"] },
  { id: "pipes", label: "Pipes", groups: ["Pipes"] },
  { id: "escorts", label: "Escorts", groups: ["Escorts", "Escort driving", ...DECK_MECH_GROUPS, "Convoy trail"] },
  { id: "defence", label: "Convoy defence", groups: ["Defences", ...GUARD_GROUPS, ...GUARDIAN_GROUPS, ...SAFE_GROUPS] },
  { id: "cranes", label: "Cranes", groups: ["Crane", "Crane motion", "Crane swing", "Pick-up and launch", "Drop-off"] },
  { id: "airlift", label: "Helipad airlift", groups: [AIRLIFT_GROUP] },
  { id: "deck", label: "Deck", groups: ["Deck", "Walk off"] },
  { id: "plough", label: "Plough and wake", groups: ["Plough", "Wake", "Plough sand", "Road"] },
  { id: "road", label: "Road", groups: ["Road", "Dunes", "Shape", "Sand surface", "Ground dents", "Ground dents: surfaces", "Craters", "Streaming"] },
  { id: "mech", label: "Your mech", groups: ["Targeting", "Rounds", "Dash", "Trample", "Body collisions", "Sprint kit", "Mech health", "Torso & guns", "Held weapons", "Sensor head", "Minigun", "Move"] },
  { ...WEAPON_TOPIC, groups: [...WEAPON_TOPIC.groups, "Protocols"] }, SAMPLE_TOPIC,
  { id: "legs", label: "Legs", groups: ["Move", "Leg load", "Hover", "Sprint", "Gait", "Idle", "Air", "Landing", "Legs", "Feet", "Feet sink", "Terrain"] },
  { id: "hits", label: "Hits and dust", groups: ["Minigun hits", "Minigun FX", "Effects", "Dust", "Dust: look", "Dust: sources", "Dust: surfaces", "Convoy trail", "Ground dents", "Craters", "Blast launch", "Death physics", "Mech wrecks", "Sound"] },
  { id: "light", label: "Light", groups: [...LIGHT_GROUPS, "Cel look"] },
  { id: "camera", label: "Camera", groups: ["Camera"] },
  { id: "perf", label: "Performance", groups: ["Performance"] },
  { id: "tree", label: "Passive tree and survey", groups: [...TREE_GROUPS, SURVEY_GROUP] },
  { id: "biomes", label: "Biomes and the journey", groups: [JOURNEY_GROUP, "Biome map", "Rocky ground", "Shallows", "Water effects"] },
  ...LOOP_TOPICS,
];
export type ConvoyValues = typeof V;
