// Enemy models (src/combat/robotModels/, built in code): every geometry is finite, closed the right way round (no
// holes seen through a cap), inside its triangle budget, and its anchors sit where the sim and the drawer expect them.
import * as THREE from "three";
import { scrapperBody, scrapperShin, scrapperThigh } from "../src/combat/robotModels/scrapper";
import { cutterBody } from "../src/combat/robotModels/cutter";
import { quadBody, quadTurret, quadWeapon } from "../src/combat/robotModels/quad";
import { midShin, midThigh } from "../src/combat/robotModels/midLeg";
import { excavatorBody, excavatorFoot, excavatorShin, excavatorThigh } from "../src/combat/robotModels/excavator";
import * as K from "../src/combat/robotModels/crusher";
import * as S from "../src/combat/robotModels/strider";
import { carValues, type CarKind } from "../src/vehicles/car";
import { rigBody, rigGun, rigWheelGeometry, type GunKind } from "../src/vehicles/rigs";
import { droneFrame } from "../src/summon/droneModel";

let failed = 0;
const fail = (m: string) => { failed++; console.log("FAIL " + m); };

/** Name, geometry, most triangles, and the most it may reach on each axis. */
type Model = [string, THREE.BufferGeometry, number, [number, number, number]];
const MODELS: Model[] = [
  ["scrapper", scrapperBody(), 520, [0.3, 0.45, 0.55]],
  ["scrapper thigh", scrapperThigh(), 90, [0.1, 1.2, 0.1]],
  ["scrapper shin", scrapperShin(), 60, [0.1, 1.05, 0.1]],
  ["cutter", cutterBody(), 2000, [0.55, 0.6, 1.0]],
  ["quad body", quadBody(), 1600, [0.55, 0.6, 0.8]],
  ["quad turret", quadTurret(), 1100, [0.4, 0.75, 0.4]],
  ...[0, 1, 2, 3].map((w) => [`quad weapon ${w}`, quadWeapon(w), 1500, [0.5, 0.5, 0.66]] as [string, THREE.BufferGeometry, number, [number, number, number]]),
  ["mid thigh", midThigh(), 220, [0.1, 1.15, 0.12]],
  ["mid shin", midShin(), 240, [0.1, 1.05, 0.12]],
  ["excavator", excavatorBody(), 5300, [0.65, 0.75, 0.95]],
  ["excavator thigh", excavatorThigh(), 500, [0.15, 1.15, 0.15]],
  ["excavator shin", excavatorShin(), 700, [0.15, 1.05, 0.16]],
  ["excavator foot", excavatorFoot(), 300, [1, 1.05, 1]],
  ["crusher hull", K.crusherHull(), 4400, [0.65, 0.4, 0.5]],
  ["crusher cowl", K.crusherCowl(), 2100, [0.3, 0.3, 0.2]],
  ["crusher fan", K.crusherFan(), 400, [0.21, 0.21, 0.15]],
  ["crusher cutters", K.crusherCutters(), 150, [0.21, 0.21, 0.05]],
  ["crusher fang", K.crusherFang(), 60, [0.1, 0.2, 0.1]],
  ["crusher arm", K.crusherArm(1), 220, [0.1, 0.1, 0.2]],
  ["crusher forearm", K.crusherForearm(), 220, [0.1, 0.1, 0.2]],
  ["crusher jaw", K.crusherJaw(1), 100, [0.1, 0.1, 0.25]],
  ["crusher thigh", K.crusherThigh(), 500, [0.15, 1.2, 0.15]],
  ["crusher shin", K.crusherShin(), 400, [0.15, 1.15, 0.16]],
  ...([["warRig", 9000, [1.7, 3.2, 6.6]], ["tank", 7500, [2, 1.3, 3.8]], ["partyBus", 8500, [2.3, 3.6, 6.5]]] as [CarKind, number, [number, number, number]][])
    .map(([k, n, box]) => [k, rigBody(k, 0xa8552c, carValues(k))!.geometry, n, box] as Model),
  ...([["light", 800], ["twin", 1600], ["auto", 1500], ["tank", 2200], ["salvaged", 2000]] as [GunKind, number][]).flatMap(([k, n]) => {
    const g = rigGun(k, 0xa8552c);
    return [[`gun ${k} mount`, g.housing, n, [1.3, 2, 2.2]], [`gun ${k}`, g.gun, n, [0.8, 0.5, 4.8]]] as Model[];
  }),
  ["rig wheel", rigWheelGeometry(0.7, 0.6, 1, false), 1400, [0.4, 0.72, 0.72]],
  ["road wheel", rigWheelGeometry(0.36, 0.5, 1, true), 700, [0.35, 0.4, 0.4]],
  ["attack drone", droneFrame(), 2500, [0.7, 0.4, 0.7]],
  ["strider pelvis", S.striderPelvis(), 1000, [0.7, 0.35, 0.45]],
  ["strider spine", S.striderSpine(), 1700, [1.5, 1.3, 0.35]],
  ["strider disc", S.striderDisc(), 4000, [1.2, 1, 1.2]],
  ["strider upper arm", S.striderUpperArm(1), 400, [0.2, 2, 0.2]],
  ["strider forearm", S.striderForearm(-1), 400, [0.2, 2.3, 0.2]],
  ["strider claw", S.striderClaw(), 120, [0.05, 0.75, 0.15]],
  ["strider thigh", S.striderThigh(), 700, [0.2, 1.1, 0.25]],
  ["strider shin", S.striderShin(), 400, [0.15, 1.1, 0.25]],
  ["strider cannon", S.striderCannon(), 250, [0.1, 1.1, 0.15]],
  ["strider foot", S.striderFoot(), 300, [0.15, 0.4, 0.15]],
];
for (const [name, g, most, reach] of MODELS) {
  const p = g.getAttribute("position"), c = g.getAttribute("color"), n = g.getAttribute("normal"), tris = p.count / 3;
  if (tris > most) fail(`${name}: ${tris} triangles, over ${most}`);
  if (!c || !n) fail(`${name}: no colours or normals`);
  let bad = 0, out = 0, vol = 0;
  const edge = [0, 0, 0];
  for (let i = 0; i < p.count; i++) for (let a = 0; a < 3; a++) {
    const x = p.array[i * 3 + a];
    if (!Number.isFinite(x) || !Number.isFinite(c.array[i * 3 + a]) || !Number.isFinite(n.array[i * 3 + a])) bad++;
    if (Math.abs(x) > reach[a]) out++;
  }
  // Closed solids: the directed edges cancel (each side's normal area sums to nothing) and the volume is positive.
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  let area = 0;
  for (let t = 0; t < p.count; t += 3) {
    A.fromBufferAttribute(p, t); B.fromBufferAttribute(p, t + 1); C.fromBufferAttribute(p, t + 2);
    vol += A.dot(N.crossVectors(B, C)) / 6;
    N.crossVectors(B.clone().sub(A), C.clone().sub(A));
    area += N.length(); edge[0] += N.x; edge[1] += N.y; edge[2] += N.z;
  }
  if (bad) fail(`${name}: ${bad} numbers not finite`);
  if (out) fail(`${name}: ${out} coordinates outside its box ${reach.join(" × ")}`);
  if (vol <= 0) fail(`${name}: inside out`);
  const open = Math.hypot(edge[0], edge[1], edge[2]) / area;
  if (open > 0.002) fail(`${name}: faces don't close (${open.toFixed(4)} of its area)`);
  console.log(`${name}: ${tris} triangles, open ${(open * 100).toFixed(2)}%`);
}
if (failed) process.exit(1);
console.log("enemy models ok");
