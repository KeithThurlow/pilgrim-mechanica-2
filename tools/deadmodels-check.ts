// The dead robots wear the living ones' models: at the moment of death every model part of the ragdoll must sit where
// the living robot's part was drawn (within a few centimetres), for each kind, facing any way.
import * as THREE from "three/webgpu";
import { DuneField, TERRAIN_DEFAULTS } from "../src/world/terrain";
import { RobotSwarm, ROBOT_DEFAULTS, type RobotShares } from "../src/combat/robots";
import { RobotsDraw } from "../src/combat/robotsDraw";
import { robotModel, ROBOT_DEAD_CAPS, type RobotModel } from "../src/combat/robotModels";
import { robotRagdoll } from "../src/physics/bodies";
import { DeadDraw } from "../src/physics/deadDraw";
import { DEATH_DEFAULTS, type DeathPhysics } from "../src/physics/deaths";

const kinds: [string, RobotShares, number][] = [
  ["scrapper", { mid: 0, big: 0 }, 0.05], ["cutter", { mid: 1, big: 0, quad: 0 }, 0.02], ["quad", { mid: 1, big: 0, quad: 1, weapon: 1 }, 0.05], ["excavator", { mid: 0, big: 1 }, 0.05],
];
/** Every drawn instance under a root by the model it draws. */
function drawn(root: THREE.Object3D): Map<RobotModel, THREE.Matrix4[]> {
  const out = new Map<RobotModel, THREE.Matrix4[]>();
  const names = Object.keys(ROBOT_DEAD_CAPS) as RobotModel[];
  root.traverse((o) => {
    const m = o as THREE.InstancedMesh, name = m.isInstancedMesh ? names.find((n) => robotModel(n) === m.geometry) : undefined;
    if (!name || !m.count) return;
    out.set(name, Array.from({ length: m.count }, (_, k) => { const a = new THREE.Matrix4(); m.getMatrixAt(k, a); return a; }));
  });
  return out;
}
let bad = 0;
for (const [label, shares, slack] of kinds) for (const heading of [0, 2.2]) {
  const field = new DuneField({ ...TERRAIN_DEFAULTS });
  const sw = new RobotSwarm({ ...ROBOT_DEFAULTS }, field, 1), live = new RobotsDraw(sw, { cap: 4 });
  const [i] = sw.spawn(1, 0, 0, 0, shares);
  sw.setFrozen(i, 1); sw.heading[i] = heading; sw.turret[i] = heading + 0.7; sw.primeAttacks(i, 1e6, 1e6);
  for (let t = 0; t < 60; t++) sw.step(1 / 30, { x: 0, y: 3, z: 300, radius: 2 });
  live.update(0);
  const { parts } = robotRagdoll(sw, i, 0xffffff, 0xffffff);
  const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sw.heading[i]), at = new THREE.Vector3(sw.px[i], sw.py[i], sw.pz[i]);
  const phys = {
    v: DEATH_DEFAULTS,
    dead: [{ kind: "ragdoll", parts, sink: 0, pos: parts.map((p) => new THREE.Vector3(...p.at).applyQuaternion(yaw).add(at)), quat: parts.map((p) => yaw.clone().multiply(new THREE.Quaternion(...(p.rot ?? [0, 0, 0, 1])))) }],
  } as unknown as DeathPhysics;
  const dead = new DeadDraw(phys, robotModel, ROBOT_DEAD_CAPS);
  dead.update();
  const a = drawn(live.group), b = drawn(dead.group);
  let worst = 0, n = 0;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (const [name, la] of a) {
    const lb = b.get(name) ?? [], box = robotModel(name).boundingBox ?? (robotModel(name).computeBoundingBox(), robotModel(name).boundingBox!);
    if (lb.length !== la.length) { console.log(`FAIL ${label}: ${la.length} ${name} alive, ${lb.length} dead`); bad++; continue; }
    la.forEach((m, k) => {
      n++;
      for (const c of [0, 1, 2, 3, 4, 5, 6, 7]) {
        p.set(c & 1 ? box.max.x : box.min.x, c & 2 ? box.max.y : box.min.y, c & 4 ? box.max.z : box.min.z);
        q.copy(p).applyMatrix4(lb[k]); p.applyMatrix4(m);
        worst = Math.max(worst, p.distanceTo(q) / sw.size[i]);
      }
    });
  }
  if (!n || worst > slack) { console.log(`FAIL ${label} facing ${heading}: a part jumps ${worst.toFixed(3)} × its size as it dies`); bad++; }
  else console.log(`${label} facing ${heading}: ${n} parts, worst ${worst.toFixed(3)} × size`);
}
if (bad) throw new Error("deadmodels check failed");
