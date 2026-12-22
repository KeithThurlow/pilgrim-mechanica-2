// What the hold-V selector lights up in the game: each thing's name, the panel topic a click opens, and its meshes
// (src/core/select.ts). A new thing on screen gets a line here.
import type { DesertLook } from "../../src/world/look";
import type { RampartBody } from "../../src/mech/rampart";
import type { AirliftDraw } from "../../src/convoy/airliftDraw";
import type { PlatformBody } from "../../src/convoy/platformBody";
import type { CraneBody } from "../../src/convoy/craneBody";
import type { EscortBodies } from "../../src/convoy/escortBody";
import type { BridgeBody } from "../../src/convoy/bridgeBody";
import type { DefenceBody } from "../../src/convoy/defenceBody";
import type { Guardians } from "../../src/convoy/guardians";
import type { DeckMechs } from "../../src/convoy/deckMechs";
import type { PloughBody } from "../../src/convoy/ploughBody";
import type { ExpeditionLoop } from "../../src/expedition/loop";
import type { OnFoot } from "../../src/pilot/onFoot";
import type { Arsenal } from "../../src/weapons/arsenal";
import type { Selectable } from "../../src/core/select";

export interface Pickables {
  foot: OnFoot; bodies: PlatformBody[]; look: DesertLook; loop: ExpeditionLoop; airliftDraw: AirliftDraw; defenceBody: DefenceBody;
  guardians: Guardians; craneBodies: CraneBody[]; bridges: BridgeBody; escortBodies: EscortBodies; deckMechs: DeckMechs;
  ploughBody: PloughBody; regions: ReturnType<RampartBody["regions"]>; arsenal: Arsenal;
}

export function pickables({ foot, bodies, look, loop, airliftDraw, defenceBody, guardians, craneBodies, bridges, escortBodies, deckMechs, ploughBody, regions, arsenal }: Pickables): Selectable[] {
  return [
    { topic: "pilot", label: "Pilot", objects: () => foot.body.meshes() },
    { topic: "pilot", label: "Bay terminal", objects: () => bodies.flatMap((b) => b.terminalMeshes()) },
    { topic: "light", label: "Night lamps", objects: () => look.lights.selectables() },
    { topic: "pois", label: "POIs", objects: () => loop.sites.meshes() },
    { topic: "extraction", label: "Extraction pads", objects: () => loop.padDraw.objects() },
    { topic: "airlift", label: "Helipad and quadcopter", objects: () => airliftDraw.objects() },
    { topic: "quests", label: "Contracts: beacons, hulk, pods", objects: () => (loop.quests.draw ? loop.quests.draw.group.children : []) },
    { topic: "quests", label: "High value target", objects: () => loop.quests.hvt.objects() },
    { topic: "loot", label: "Loot drops", objects: () => [loop.loot.draw.group, loop.loot.clumps.group] },
    { topic: "loot", label: "Mech hulk (salvage)", objects: () => [loop.hulksGroup] },
    { topic: "pois", label: "Salvage spots", objects: () => loop.sites.fx.objects() },
    { topic: "swarms", label: "Robots", objects: () => loop.swarms.draw.group.children },
    { topic: "raiders", label: "Bandits", objects: () => loop.banditCamps.draw.group.children },
    { topic: "raiders", label: "War band", objects: () => loop.bands.group.children },
    { topic: "fortress", label: "Fortress gates", objects: () => loop.forts.gatesDraw.meshes() },
    { topic: "fortress", label: "Fortress spawner shacks", objects: () => loop.forts.spawnersDraw.meshes() },
    { topic: "fortress", label: "Fortress bandit mechs", objects: () => loop.forts.mechs.objects() },
    { topic: "raiders", label: "Bandit mechs", objects: () => loop.fieldMechs.objects() },
    { topic: "fortress", label: "Fortress lookout towers", objects: () => loop.forts.towersDraw.meshes() },
    { topic: "fortress", label: "Hub fabricators", objects: () => loop.hubs.draw.meshes() },
    { topic: "fortress", label: "Fortress garrison", objects: () => loop.forts.draw.group.children },
    { topic: "defence", label: "Turrets", objects: () => defenceBody.objects() },
    { topic: "defence", label: "Guardian mechs", objects: () => guardians.objects() },
    { topic: "cranes", label: "Cranes", objects: () => craneBodies.flatMap((c) => c.meshes()) },
    { topic: "deck", label: "Deck: parking bays and launch pads", objects: () => bodies.flatMap((b) => b.deckMeshes()) },
    { topic: "tracks", label: "Crawler tracks", objects: () => bodies.flatMap((b) => b.trackMeshes()) },
    { topic: "pipes", label: "Pipes", objects: () => bodies.flatMap((b) => b.pipeMeshes()) },
    { topic: "convoy", label: "Footbridges", objects: () => [...bridges.objects(), ...bodies.flatMap((b) => b.landingMeshes())] },
    { topic: "escorts", label: "Escorts and vehicles aboard", objects: () => [...escortBodies.objects(), ...bodies.flatMap((b) => b.vehicleMeshes()), ...deckMechs.objects()] },
    { topic: "convoy", label: "Convoy platforms", objects: () => bodies.flatMap((b) => b.meshes()) },
    { topic: "plough", label: "Plough", objects: () => ploughBody.meshes() },
    { topic: "legs", label: "Legs", objects: () => regions.legs },
    { topic: "weapons", label: "Weapons", objects: () => arsenal.meshes() },
    { topic: "mech", label: "Your mech", objects: () => [...regions.hull, ...regions.gunLeft, ...regions.gunRight] },
    { topic: "mech", label: "Sensor head", objects: () => regions.sensor },
  ];
}
