// What the enemy models lab can show: each entry stands one of the game's own drawers up at the origin, facing +Z,
// posed by its sim. Adding an enemy: one line here.
import * as THREE from "three/webgpu";
import type { DuneField } from "../../src/world/terrain";
import { RobotSwarm, ROBOT_DEFAULTS, type RobotShares } from "../../src/combat/robots";
import { RobotsDraw } from "../../src/combat/robotsDraw";
import { Crusher, CRUSHER_DEFAULTS } from "../../src/combat/crusher";
import { CrusherBody } from "../../src/combat/crusherBody";
import { Strider, STRIDER_DEFAULTS } from "../../src/combat/strider";
import { StriderBody } from "../../src/combat/striderBody";
import { CarSim, carValues, type CarKind } from "../../src/vehicles/car";
import { CarBody } from "../../src/vehicles/carBody";
import { Drones, DRONE_DEFAULTS } from "../../src/summon/drones";
import { DronesDraw } from "../../src/summon/dronesDraw";
import { SUMMON_PAINT } from "../../src/summon/summonPaint";

export interface Shown { group: THREE.Group; update(dt: number, yaw: number): void; tris(): number }
export interface EnemyEntry { id: string; label: string; /** Across, and the height to look at (m). */ size: number; look: number; make(field: DuneField): Shown }

/** Triangles drawn under a node now (instances counted). */
function triangles(root: THREE.Object3D): number {
  let n = 0;
  root.traverseVisible((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isMesh) return;
    n += ((m.geometry.index ?? m.geometry.getAttribute("position")).count / 3) * (m.isInstancedMesh ? m.count : 1);
  });
  return Math.round(n);
}
function shown(inner: THREE.Object3D, update: (dt: number) => void): Shown {
  const group = new THREE.Group();
  group.add(inner);
  return { group, update(dt, yaw) { group.rotation.y = yaw; update(dt); }, tris: () => triangles(group) };
}

const robot = (id: string, label: string, size: number, look: number, shares: RobotShares, paint?: { paint: number; eye: number; alarm: number }): EnemyEntry => ({
  id, label, size, look,
  make(field) {
    const sw = new RobotSwarm({ ...ROBOT_DEFAULTS, robotSizeJitter: 0, robotMidSizeJitter: 0, robotBigSizeJitter: 0 }, field, 1);
    const draw = new RobotsDraw(sw, { cap: 4, ...paint });
    for (const i of sw.spawn(1, 0, 0, 0, shares)) { sw.setFrozen(i, 1); sw.heading[i] = sw.turret[i] = 0; sw.primeAttacks(i, 1e6, 1e6); }
    // Let it stand up onto its legs.
    for (let t = 0; t < 60; t++) sw.step(1 / 30, { x: 0, y: 3, z: 300, radius: 2 });
    return shown(draw.group, (dt) => { draw.update(dt); });
  },
});
const vehicle = (kind: CarKind, label: string, size: number): EnemyEntry => ({
  id: kind, label, size, look: 1.4,
  make(field) {
    const v = carValues(kind), sim = new CarSim(v, field), body = new CarBody(kind);
    return shown(body.root, () => body.update(sim, 0.3, 0.05));
  },
});

export const ENEMIES: EnemyEntry[] = [
  robot("scrapper", "Scrapper", 2.4, 0.45, { mid: 0, big: 0 }),
  robot("cutter", "Cutter", 4.6, 1.2, { mid: 1, big: 0, quad: 0 }),
  ...["minigun", "rockets", "laser", "rail"].map((w, k) => robot(`quad-${w}`, `Weapon quad: ${w}`, 5.4, 1.6, { mid: 1, big: 0, quad: 1, weapon: k })),
  robot("excavator", "Excavator (big walker)", 17, 9, { mid: 0, big: 1 }),
  ...[0, 1].map((spin): EnemyEntry => ({
    id: spin ? "crusher-feeding" : "crusher", label: spin ? "Crusher, feeding" : "Crusher", size: 11, look: 2.4,
    make(field) {
      const c = new Crusher(1, { ...CRUSHER_DEFAULTS }, field, 0, 0, 0), body = new CrusherBody();
      c.spin = spin;
      return shown(body.root, (dt) => body.update(c, dt));
    },
  })),
  {
    id: "strider", label: "Strider", size: 9, look: 4,
    make(field) {
      const s = new Strider(1, { ...STRIDER_DEFAULTS }, field, 0, 0, 0), body = new StriderBody();
      return shown(body.root, (dt) => body.update(s, dt));
    },
  },
  vehicle("technical", "Technical", 6), vehicle("gunTruck", "Gun truck", 7.5), vehicle("sixWheeler", "Six-wheeler", 8.5),
  vehicle("turretTruck", "Turret truck", 9), vehicle("warRig", "War rig", 12.5), vehicle("partyBus", "Party bus", 12), vehicle("tank", "Tank", 8.5),
  {
    id: "drone", label: "Attack drone (yours)", size: 1.8, look: 1.4,
    make(field) {
      const d = new Drones({ ...DRONE_DEFAULTS, droneCount: 1 }, field), draw = new DronesDraw(d);
      d.step(0, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, heading: 0 } as unknown as Parameters<Drones["step"]>[1], [], null);
      d.n = 1; d.up[0] = 1; d.x[0] = 0; d.y[0] = 1.4; d.z[0] = 0; d.heading[0] = 0;
      return shown(draw.group, (dt) => draw.update(dt));
    },
  },
  robot("scrap", "Scrap swarm (yours)", 2.4, 0.45, { mid: 0, big: 0 }, { paint: SUMMON_PAINT.plate, eye: SUMMON_PAINT.eye, alarm: 0xbff6ff }),
];
