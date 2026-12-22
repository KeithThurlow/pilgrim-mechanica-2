// Draws a crusher (sim: src/combat/crusher.ts; its model: robotModels/crusher.ts). Cosmetic. The shell is built at unit
// width and scaled by the body width; the legs are placed in world space each frame from the sim's hips, knees and feet.
//
// The look (Keith 2026-11-01: a heavy quad, chonkier, a crab feel, a mouth like a jet turbine or a sandworm's maw that
// sucks things up). The maw's fan spins up, its fangs fold back over the throat at rest and flare open when it feeds, a
// blue glow deep inside as it sucks (blue is how it hurts). Red seeker lamps over the maw (red is how it seeks). Two
// pincers either side of the maw rear up and open before they snap. One mesh per moving piece.
import * as THREE from "three/webgpu";
import { ROBOT_PALETTE } from "./robotPalette";
import { CRUSHER_FRAME, CRUSHER_SPEC, CLAW, SUCK, type Crusher } from "./crusher";
import type { V3 } from "./robotLegs";
import { drawBetweenTicks } from "../look/treeInterp";
import { crusherArm, crusherCowl, crusherCutters, crusherFan, crusherFang, crusherForearm, crusherHull, crusherJaw, crusherShin, crusherThigh, FANGS } from "./robotModels/crusher";

const P = ROBOT_PALETTE;
const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12 });
const THROAT = new THREE.MeshBasicMaterial({ color: 0x07090c });
const BOX = new THREE.BoxGeometry(1, 1, 1), DISC = new THREE.CircleGeometry(1, 28);

/** The model's geometries, built once and shared by every crusher. */
let built: ReturnType<typeof build> | null = null;
const build = () => ({
  hull: crusherHull(), cowl: crusherCowl(), fan: crusherFan(), cutters: crusherCutters(), fang: crusherFang(), armL: crusherArm(1), armR: crusherArm(-1),
  fore: crusherForearm(), jawUp: crusherJaw(1), jawDown: crusherJaw(-1), thigh: crusherThigh(), shin: crusherShin(),
});

function part(geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, size?: [number, number, number], at?: [number, number, number], rot?: [number, number, number]) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.castShadow = true;
  if (size) mesh.scale.set(...size);
  if (at) mesh.position.set(...at);
  if (rot) mesh.rotation.set(...rot);
  parent.add(mesh);
  return mesh;
}

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
/** Stretch a bone mesh (origin at its bottom, along +Y) from a to b, w across `side` and d deep. */
function placeBone(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, side: THREE.Vector3, w: number, d: number) {
  Y.subVectors(b, a);
  const len = Y.length();
  if (len < 1e-5) { m.visible = false; return; }
  m.visible = true;
  Y.divideScalar(len);
  X.copy(side).addScaledVector(Y, -side.dot(Y));
  if (X.lengthSq() < 1e-8) X.set(1, 0, 0);
  X.normalize();
  Z.crossVectors(X, Y);
  M.makeBasis(X, Y, Z);
  m.quaternion.setFromRotationMatrix(M);
  m.position.copy(a);
  m.scale.set(w, len, d);
}

interface Leg { thigh: THREE.Mesh; shin: THREE.Mesh }
interface Pincer { pivot: THREE.Group; fore: THREE.Group; jawA: THREE.Group; jawB: THREE.Group; side: number }

export class CrusherBody {
  readonly root = drawBetweenTicks(new THREE.Group());
  /** The shell: at the body centre, turned and leaned, scaled by the body width. */
  private shell = new THREE.Group();
  private maw = new THREE.Group();
  private fan = new THREE.Group();
  private inner = new THREE.Group();
  private teeth: THREE.Group[] = [];
  private pincers: Pincer[] = [];
  private legs: Leg[] = [];
  private glowMat = new THREE.MeshBasicMaterial({ color: P.beam, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  private lampMat = new THREE.MeshBasicMaterial({ color: P.seek, toneMapped: false });
  private seeker: THREE.Mesh;
  private fanAngle = 0;
  private snap = 0;
  private lastClaw = 0;
  private t = 0;

  constructor() {
    this.root.name = "crusher";
    this.root.add(this.shell);
    const S = this.shell, F = CRUSHER_FRAME;
    S.rotation.order = "YXZ";
    const G = (built ??= build());
    part(G.hull, PAINT, S);
    // Red seeker lamps on the brow over the maw, and a sweeping bar.
    for (const x of [-0.17, -0.07, 0.07, 0.17]) part(BOX, this.lampMat, S, [0.035, 0.02, 0.02], [x, 0.241, 0.342], [-0.5, 0, 0]).castShadow = false;
    this.seeker = part(BOX, this.lampMat, S, [0.06, 0.025, 0.025], [0, 0.241, 0.348], [-0.5, 0, 0]);
    this.seeker.castShadow = false;

    // The maw, its face leaning down toward what it eats.
    this.maw.position.set(0, F.mawY, F.mawZ - 0.08);
    this.maw.rotation.x = 0.3;
    S.add(this.maw);
    const W = this.maw, R = F.mawR;
    part(G.cowl, PAINT, W);
    part(DISC, THROAT, W, [R, R, 1], [0, 0, -0.06]);
    part(DISC, this.glowMat, W, [R * 0.97, R * 0.97, 1], [0, 0, -0.055]).castShadow = false;
    this.fan.position.z = -0.025;
    part(G.fan, PAINT, this.fan);
    this.inner.position.z = 0.035;
    part(G.cutters, PAINT, this.inner);
    W.add(this.fan, this.inner);
    // Fangs on the lip: hinged at the rim, pointing in like a throat; they flare open when it feeds.
    for (let k = 0; k < FANGS; k++) {
      const a = (k / FANGS) * Math.PI * 2, pv = new THREE.Group();
      pv.position.set(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1, 0.1);
      // Turned round the lip first, then hinged (the other way round they all tip about one axis).
      pv.rotation.order = "ZXY";
      pv.rotation.z = a - Math.PI / 2;
      W.add(pv);
      part(G.fang, PAINT, pv);
      this.teeth.push(pv);
    }
    // Pincers either side of the maw.
    for (const side of [1, -1]) {
      const pivot = new THREE.Group(), fore = new THREE.Group();
      pivot.position.set(side * (F.clawX + 0.04), -0.07, 0.3);
      fore.position.set(0, 0, 0.16);
      S.add(pivot);
      pivot.add(fore);
      part(side > 0 ? G.armL : G.armR, PAINT, pivot);
      part(G.fore, PAINT, fore);
      const jaw = (up: number) => {
        const g = new THREE.Group();
        g.position.set(0, up * 0.012, 0.12);
        fore.add(g);
        part(up > 0 ? G.jawUp : G.jawDown, PAINT, g);
        return g;
      };
      this.pincers.push({ pivot, fore, jawA: jaw(1), jawB: jaw(-1), side });
    }
    // Legs (world space).
    for (let k = 0; k < 4; k++) this.legs.push({ thigh: part(G.thigh, PAINT, this.root), shin: part(G.shin, PAINT, this.root) });
  }

  update(c: Crusher, dt: number) {
    this.t += dt;
    const W = c.W, S = this.shell;
    S.position.set(c.x, c.bodyY, c.z);
    S.rotation.set(c.pitch, c.heading, -c.roll);
    S.scale.setScalar(W);
    // Legs.
    for (let k = 0; k < 4; k++) {
      const l = this.legs[k];
      c.leg(k, HIP, KNEE, TIP, FOOT);
      VH.set(HIP.x, HIP.y, HIP.z); VK.set(KNEE.x, KNEE.y, KNEE.z); VF.set(FOOT.x, FOOT.y, FOOT.z);
      const a = c.heading + CRUSHER_SPEC.angles[k];
      SIDE.set(Math.cos(a), 0, -Math.sin(a));
      placeBone(l.thigh, VH, VK, SIDE, W, W);
      // The spike goes on past the ankle to the foot.
      placeBone(l.shin, VK, VF, SIDE, W, W);
    }
    // The maw: the fan spins up, the teeth flare, the throat glows blue as it sucks.
    const spin = c.spin, open = c.alive ? spin : 0;
    this.fanAngle += dt * (1.5 + spin * 26);
    this.fan.rotation.z = this.fanAngle;
    this.inner.rotation.z = -this.fanAngle * 0.25;
    const breathe = c.alive ? Math.sin(this.t * 1.6) * 0.06 : 0;
    const flare = -0.16 - open * 1.15 + breathe + (c.mode === SUCK ? Math.sin(this.t * 22) * 0.05 : 0);
    for (const pv of this.teeth) pv.rotation.x = flare;
    const pulse = c.mode === SUCK ? 0.85 + Math.sin(this.t * 18) * 0.15 : 1;
    this.glowMat.opacity = c.alive ? Math.min(1, spin * spin * pulse) : 0;
    // Seeker lamps: a bar sweeping along the brow while it seeks, steady while it hunts, flashing as it spins up.
    this.seeker.position.x = c.alive ? Math.sin(c.seek * 3) * 0.17 : 0;
    const flash = c.alive && spin > 0.05 && spin < 0.99 ? (Math.sin(this.t * 30) > 0 ? 1 : 0.3) : 1;
    this.lampMat.color.setHex(c.alive ? P.seek : 0x200806).multiplyScalar(flash);
    // Pincers: idle sway; the striking one rears up, out and opens, then snaps down and shut.
    const clawT = c.mode === CLAW ? c.clawT : 0;
    if (this.lastClaw > 0.9 && c.mode !== CLAW) this.snap = 1;
    this.lastClaw = c.mode === CLAW ? c.clawT : 0;
    this.snap = Math.max(0, this.snap - dt * 4);
    for (const p of this.pincers) {
      const striking = p.side === c.clawSide;
      const r = striking ? clawT : 0, s = striking ? this.snap : 0;
      const sway = c.alive ? Math.sin(this.t * 1.3 + p.side) * 0.08 : 0.5;
      p.pivot.rotation.set(0.35 - r * 1.1 + s * 0.5 + sway + (c.alive ? 0 : 0.6), p.side * (0.15 + r * 0.45 - s * 0.3), 0);
      p.fore.rotation.x = 0.4 - r * 0.5 + s * 0.2;
      const jaw = c.alive ? 0.12 + r * 0.7 - s * 0.12 + (spin > 0.5 ? 0.15 : 0) : 0.4;
      p.jawA.rotation.x = -jaw; p.jawB.rotation.x = jaw;
    }
  }
}

const HIP: V3 = { x: 0, y: 0, z: 0 }, KNEE: V3 = { x: 0, y: 0, z: 0 }, TIP: V3 = { x: 0, y: 0, z: 0 }, FOOT: V3 = { x: 0, y: 0, z: 0 };
const VH = new THREE.Vector3(), VK = new THREE.Vector3(), VF = new THREE.Vector3(), SIDE = new THREE.Vector3();
