// Draws the raider vehicles: a body on the sim's pose, wheels and turrets, everything placed from the kind's tuning
// values (axles, track, ride height, wheel size) so it sits on the sim's contacts. The war rig, the tank, the party bus,
// every turret and the code-built wheels are models in code (src/vehicles/rigs/); the trucks swap a Blender model in for
// their boxes once it loads (carModels.ts). One vertex-coloured material: the static body is one mesh, each wheel one,
// each turret two (yaw, pitch).
//
// Kinds: technical (pickup, MG on a post), gun truck (twin heavy guns), six-wheeler (three axles, an autocannon on a
// ring), war rig (the band's lead truck: cab-over hauler with a fuel tank, ram plate, a gunner on the cab roof and
// one at the back), tank (makeshift: welded plates on a tracked hull, road wheels, a big slow turret; the convoy's escorts
// and later the rival military), turret truck (a six-wheeler with a salvaged tank turret on a timber crib, the war
// band's heavy gun), party bus (an old coach full of bandits, lit up).
import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { carAxles, carValues, type CarKind, type CarSim, type CarValues } from "./car";
import { LAMP_HEAD, LAMP_TAIL, type LampSpot } from "../world/lamps";
import { drawBetweenTicks } from "../look/treeInterp";
import { busFrame, rigBody, rigGun, rigWheelGeometry, type GunKind } from "./rigs";
import { carModel, MODEL_FIT_KEYS, type CarModel } from "./carModels";

const PAL = {
  paint: 0xa8552c, // rust orange, the default body colour
  sand: 0xc9b48a,
  teal: 0x3f6b66,
  steel: 0x6b6a66,
  dark: 0x35312d,
  rust: 0x7a3a1f,
  hazard: 0xd8a019,
  glass: 0x1a1612,
  tyre: 0x232120,
  olive: 0x5d5a3c,
  bone: 0xd9cfb8,
};

const LIVE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.2, flatShading: true });
const BURNT = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x2b2724, roughness: 1, metalness: 0.05, flatShading: true });

type V3 = [number, number, number];

/** Collects coloured boxes and cylinders, merged into one geometry. */
class Kit {
  private parts: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private c = new THREE.Color();

  box(size: V3, at: V3, color: number, rot: V3 = [0, 0, 0]) {
    return this.add(new THREE.BoxGeometry(...size), at, rot, color);
  }
  /** Cylinder along its local y; `rot` turns it. */
  cyl(r: number, len: number, at: V3, color: number, rot: V3 = [0, 0, 0], seg = 8, r2 = r) {
    return this.add(new THREE.CylinderGeometry(r, r2, len, seg), at, rot, color);
  }
  ball(r: number, at: V3, color: number) { return this.add(new THREE.IcosahedronGeometry(r, 2), at, [0, 0, 0], color); }
  /** A bar between two points. */
  bar(a: V3, b: V3, r: number, color: number) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 6);
    this.q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    this.m.compose(A.add(B).multiplyScalar(0.5), this.q, new THREE.Vector3(1, 1, 1));
    return this.push(g.applyMatrix4(this.m), color);
  }
  private add(g: THREE.BufferGeometry, at: V3, rot: V3, color: number) {
    this.q.setFromEuler(this.e.set(...rot));
    this.m.compose(new THREE.Vector3(...at), this.q, new THREE.Vector3(1, 1, 1));
    return this.push(g.applyMatrix4(this.m), color);
  }
  private push(g: THREE.BufferGeometry, color: number) {
    const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
    this.c.setHex(color);
    for (let i = 0; i < n; i++) { col[i * 3] = this.c.r; col[i * 3 + 1] = this.c.g; col[i * 3 + 2] = this.c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    return this;
  }
  build() {
    const g = mergeGeometries(this.parts, false)!;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return g;
  }
}

function mesh(g: THREE.BufferGeometry, parent: THREE.Object3D) {
  const m = new THREE.Mesh(g, LIVE);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

interface WheelRig { pivot: THREE.Group; spin: THREE.Mesh; mount: THREE.Vector3; side: 1 | -1 }
interface Turret { yawG: THREE.Group; pitchG: THREE.Group; muzzle: THREE.Vector3; yaw: number; pitch: number }

const tmpV = new THREE.Vector3(), tmpU = new THREE.Vector3(), invQ = new THREE.Quaternion();
/** The party bus's lights (cosmetic): bulbs drawn unlit in their own colours, cycled each frame. */
const GLOW_BASE = new THREE.MeshBasicMaterial({ vertexColors: true });

export class CarBody {
  readonly root = drawBetweenTicks(new THREE.Group());
  readonly v: CarValues;
  private chassis: THREE.Mesh;
  private turrets: Turret[] = [];
  private gunMeshes: THREE.Mesh[] = [];
  private wheels: WheelRig[] = [];
  private hubY: number;
  private wrecked = false;
  private readonly tracked: boolean;
  /** Headlights and tail lights (body frame), lit at night by src/world/nightLights.ts. */
  readonly lamps: LampSpot[] = [];

  constructor(readonly kind: CarKind, color: number = PAL.paint, values?: CarValues) {
    const v = (this.v = values ?? carValues(kind));
    this.root.name = kind;
    this.root.userData.lamps = this.lamps;
    this.tracked = v.tracked > 0.5;
    const R = v.wheelRadius, H = v.rideHeight;
    this.hubY = R - H;
    const rig = rigBody(kind, color, v);
    if (rig) {
      for (const t of rig.turrets) this.addTurret(t.at, t.gun, color);
      if (kind === "partyBus") this.addBulbs();
      this.addLamps(...rig.lamps);
      this.chassis = mesh(rig.geometry, this.root);
    } else {
      const k = new Kit();
      this.buildTruck(k, color);
      this.chassis = mesh(k.build(), this.root);
    }
    this.buildWheels();
    // The kind's model in the boxes' place once it loads (src/vehicles/carModels.ts), while the sliders it was built to
    // stand at the kind's defaults: the boxes follow the sliders, a model can't.
    const std = carValues(kind);
    if (MODEL_FIT_KEYS.every((key) => v[key] === std[key])) void carModel(kind).then((m) => { if (m) this.useModel(m, color); });
  }

  /** The lamps' lit faces of a model (unlit; dark when wrecked). */
  private lit: THREE.Mesh | null = null;

  private useModel(m: CarModel, color: number) {
    const parts = [m.body];
    if (m.paint) {
      // The painted panels are authored near white: this vehicle's colour goes on here.
      const g = m.paint.clone(), col = g.getAttribute("color"), c = new THREE.Color(color);
      for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * c.r, col.getY(i) * c.g, col.getZ(i) * c.b);
      parts.push(g);
    }
    this.chassis.geometry.dispose();
    this.chassis.geometry = parts.length > 1 ? mergeGeometries(parts, false)! : m.body;
    if (m.glow && !this.lit) {
      this.lit = new THREE.Mesh(m.glow, this.wrecked ? BURNT : GLOW_BASE);
      this.lit.castShadow = this.chassis.castShadow;
      this.root.add(this.lit);
    }
    if (m.wheel && !this.tracked) for (const w of this.wheels) (w.spin as THREE.Mesh).geometry = m.wheel;
  }

  /** How many guns it carries (the war rig two: cab roof, then the back). */
  get turretCount() { return this.turrets.length; }

  /** Pickups, gun trucks and six-wheelers: a ladder frame, hood, cab, bed, roll cage and the gun on the bed. */
  private buildTruck(k: Kit, color: number) {
    const v = this.v, kind = this.kind, T = v.track, R = v.wheelRadius, hubY = this.hubY;
    const axles = carAxles(v), zF = axles[0].z, zR = axles[axles.length - 1].z;
    const big = kind !== "technical", tt = kind === "turretTruck", six = kind === "sixWheeler";
    // Ladder frame and lower hull, sitting just above the hubs.
    const base = hubY + R * 0.45;
    const w = T * 0.96;
    const front = zF + (big ? 1.05 : 0.85), back = zR - (big ? 0.85 : 0.65), len = front - back;
    k.box([T * 0.55, 0.22, len + 0.3], [0, base - 0.05, (front + back) / 2], PAL.dark);
    k.box([w, 0.5, len], [0, base + 0.3, (front + back) / 2], color);
    // Side skirts, angled in at the bottom.
    for (const s of [1, -1]) k.box([0.08, 0.42, len * 0.62], [s * (w / 2 + 0.02), base + 0.18, (zF + zR) / 2], PAL.rust, [0, 0, s * 0.25]);
    // Fenders over every wheel: angular plates.
    for (const a of axles) for (const s of [1, -1]) {
      k.box([R * 1.0, 0.07, R * 2.4], [s * (T / 2 + 0.02), hubY + R + 0.14, a.z], big ? PAL.dark : PAL.rust, [0, 0, s * 0.35]);
      k.box([R * 0.9, 0.07, R * 0.8], [s * (T / 2 + 0.02), hubY + R * 0.75, a.z + R * 1.3], PAL.dark, [0.9, 0, s * 0.35]);
    }
    const deck = base + 0.55; // top of the lower hull

    // Engine bay: hood, grille, a ram plate up front.
    const hoodLen = big ? 1.5 : 1.25, cabZ = front - hoodLen - (big ? 0.95 : 0.8);
    k.box([w * 0.88, 0.3, hoodLen], [0, deck + 0.12, front - hoodLen / 2], color, [-0.08, 0, 0]);
    k.box([w * 0.3, 0.06, hoodLen * 0.9], [w * 0.2, deck + 0.29, front - hoodLen / 2], PAL.hazard, [-0.08, 0, 0]);
    k.box([w * 0.8, 0.42, 0.12], [0, deck - 0.02, front + 0.02], PAL.dark);
    this.addLamps(w * 0.33, deck + 0.02, front + 0.1, w * 0.42, deck + 0.2, back - 0.02);
    k.box([w * 1.05, 0.38, 0.18], [0, base + 0.05, front + 0.22], PAL.steel, [0.35, 0, 0]);
    for (const s of [1, -1]) k.box([0.1, 0.5, 0.5], [s * w * 0.3, base + 0.15, front + 0.2], PAL.steel, [0.6, 0, 0]);
    // Cab: a box with a sloped windscreen and a roof plate, a colour block on the doors.
    const cabLen = big ? 1.7 : 1.45, cabH = big ? 1.0 : 0.88;
    k.box([w * 0.9, cabH, cabLen], [0, deck + cabH / 2, cabZ], color);
    k.box([w * 0.92, 0.1, cabLen + 0.2], [0, deck + cabH + 0.05, cabZ - 0.05], PAL.rust, [0.04, 0, 0]);
    k.box([w * 0.8, cabH * (big ? 0.28 : 0.5), 0.06], [0, deck + cabH * 0.62, cabZ + cabLen / 2 + 0.02], PAL.glass, [-0.3, 0, 0]);
    for (const s of [1, -1]) {
      k.box([0.05, cabH * 0.35, cabLen * 0.55], [s * (w * 0.45 + 0.01), deck + cabH * 0.68, cabZ + 0.05], PAL.glass);
      k.box([0.05, cabH * 0.4, cabLen * 0.7], [s * (w * 0.45 + 0.02), deck + cabH * 0.25, cabZ], six ? PAL.olive : big ? PAL.sand : PAL.teal);
    }
    // Exhaust stack behind the cab.
    k.cyl(0.07, cabH + 0.9, [-w * 0.42, deck + (cabH + 0.9) / 2, cabZ - cabLen / 2 - 0.1], PAL.dark);

    // Flat bed behind the cab with low sides.
    const bedFront = cabZ - cabLen / 2 - 0.12, bedLen = bedFront - back, bedZ = (bedFront + back) / 2;
    k.box([w, 0.1, bedLen], [0, deck + 0.05, bedZ], PAL.dark);
    for (const s of [1, -1]) k.box([0.07, 0.35, bedLen], [s * (w / 2 - 0.03), deck + 0.25, bedZ], big ? PAL.steel : PAL.sand);
    k.box([w, 0.35, 0.07], [0, deck + 0.25, back + 0.03], PAL.steel);
    k.box([w * 0.3, 0.08, 0.08], [w * 0.25, deck + 0.38, back + 0.03], PAL.hazard);
    // Roll cage over the cab: posts at the back of the cab, a top bar, braces to the bed (not on the turret truck:
    // the turret's barrel swings over the cab).
    const cageY = deck + cabH + (big ? 0.45 : 0.35), cz = bedFront - 0.05;
    for (const s of tt ? [] : [1, -1]) {
      const x = s * w * 0.42;
      k.bar([x, deck + 0.1, cz], [x, cageY, cz], 0.045, PAL.steel);
      k.bar([x, cageY, cz], [x * 0.95, deck + cabH + 0.12, cabZ + cabLen * 0.35], 0.04, PAL.steel);
      k.bar([x, cageY, cz], [x, deck + 0.1, cz - 0.7], 0.035, PAL.steel);
    }
    if (!tt) k.bar([w * 0.42, cageY, cz], [-w * 0.42, cageY, cz], 0.045, PAL.steel);

    if (tt) {
      // Turret truck: the turret sits on a crib of timber beams chained down, outrigger legs kicked out to the sand
      // for when it fires, a grille of rebar over the cab glass and a spare tyre on the door.
      // Five layers of beams lift the barrel clear of the cab roof.
      const tz = bedZ + 0.1, cribTop = deck + 0.8;
      for (let i = 0; i < 5; i++) {
        const y = deck + 0.12 + i * 0.15, along = i % 2 === 0;
        for (const s of [1, -1]) k.box(along ? [0.2, 0.15, 1.9] : [1.9, 0.15, 0.2], along ? [s * 0.75, y, tz] : [0, y, tz + s * 0.75], i % 2 ? PAL.sand : PAL.bone);
      }
      for (const s of [1, -1]) for (const t of [1, -1]) k.bar([s * 0.9, cribTop, tz + t * 0.9], [s * (w / 2), deck, tz + t * 1.0], 0.025, PAL.dark); // chains
      k.cyl(0.9, 0.16, [0, cribTop + 0.02, tz], PAL.dark, [0, 0, 0], 12); // the ring, cut out with the turret
      for (const s of [1, -1]) for (const t of [-1, 1]) {
        const z = tz + t * (bedLen / 2 - 0.3);
        k.bar([s * (w / 2 - 0.1), deck - 0.1, z], [s * (w / 2 + 0.9), hubY - R + 0.15, z + t * 0.2], 0.06, PAL.steel);
        k.box([0.45, 0.06, 0.45], [s * (w / 2 + 0.9), hubY - R + 0.12, z + t * 0.2], PAL.dark);
      }
      for (let i = 0; i < 4; i++) k.box([0.04, cabH * 0.32, 0.04], [-w * 0.3 + i * w * 0.2, deck + cabH * 0.62, cabZ + cabLen / 2 + 0.1], PAL.rust, [-0.3, 0, 0]);
      k.cyl(R * 0.85, 0.28, [w / 2 + 0.12, deck + 0.4, cabZ], PAL.tyre, [0, 0, Math.PI / 2], 10);
      this.addTurret([0, cribTop + 0.1, tz], "salvaged", color);
      return;
    }

    if (big) {
      // Gun truck and six-wheeler: slat armour along the sides, a plough instead of a bumper.
      const slats = six ? 7 : 5;
      for (const s of [1, -1]) for (let i = 0; i < slats; i++) {
        k.box([0.05, 0.75, 0.12], [s * (w / 2 + 0.1), deck + 0.15, bedZ - bedLen / 2 + 0.25 + (i * (bedLen - 0.5)) / (slats - 1)], PAL.dark, [0, 0, s * 0.12]);
      }
      for (const s of [1, -1]) k.box([0.08, 0.1, bedLen], [s * (w / 2 + 0.12), deck + 0.45, bedZ], PAL.steel);
      k.box([w * 1.1, 0.55, 0.1], [0, base + 0.15, front + 0.45], PAL.rust, [0.5, 0, 0]);
    }
    if (six) {
      // Six-wheeler: jerrycans and a spare wheel on the bed, sandbags round the gun ring, a sun-bleached roof panel.
      for (let i = 0; i < 4; i++) k.box([0.18, 0.4, 0.3], [-w / 2 + 0.2, deck + 0.3, back + 0.4 + i * 0.34], i % 2 ? PAL.olive : PAL.rust);
      k.cyl(R * 0.85, 0.3, [w / 2 - 0.4, deck + 0.3, back + 0.9], PAL.tyre, [0, 0, 0], 10);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        k.box([0.5, 0.22, 0.3], [Math.sin(a) * 0.95, deck + 0.2, bedZ + 0.2 + Math.cos(a) * 0.95], PAL.sand, [0, a, 0]);
      }
      k.box([w * 0.7, 0.04, cabLen * 0.7], [0, deck + cabH + 0.13, cabZ], PAL.bone);
    }

    // Turret mount on the bed (static part), then the moving gun.
    const tz = bedZ + (big ? (six ? 0.2 : 0.1) : 0.15);
    if (big) {
      if (six) k.cyl(0.55, 0.5, [0, deck + 0.35, tz], PAL.dark, [0, 0, 0], 10); // pedestal: the long gun clears the cab
      k.cyl(0.8, 0.3, [0, deck + (six ? 0.65 : 0.25), tz], PAL.dark, [0, 0, 0], 12);
      this.addTurret([0, deck + (six ? 0.8 : 0.45), tz], six ? "auto" : "twin", color);
    } else {
      k.cyl(0.07, 0.95, [0, deck + 0.5, tz], PAL.dark);
      k.cyl(0.25, 0.1, [0, deck + 0.12, tz], PAL.steel);
      this.addTurret([0, deck + 1.0, tz], "light", color);
    }
  }

  /** The party bus's lights (Keith 2026-10-29): bulbs along both roof edges and over the windscreen, a disco ball on its
   * pole (`glow`, cycled by flashLights). */
  private addBulbs() {
    const { w, front, back, mid, roof } = busFrame(this.v);
    const g = new Kit(), cols = [0xff3a6e, 0x3aff9a, 0xffd23a, 0x4ab8ff];
    let c = 0;
    for (const s of [1, -1]) for (let z = back + 0.3; z < front - 0.4; z += 0.55) g.box([0.12, 0.12, 0.12], [s * (w * 0.45 + 0.03), roof - 0.1, z], cols[c++ % 4]);
    for (let x = -w * 0.36; x <= w * 0.37; x += 0.36) g.box([0.12, 0.12, 0.12], [x, roof + 0.02, front - 0.2], cols[c++ % 4]);
    g.ball(0.34, [0, roof + 1.25, mid + 1], 0xe8e8f0);
    this.glowMat = GLOW_BASE.clone();
    this.glow = new THREE.Mesh(g.build(), this.glowMat);
    this.root.add(this.glow);
  }

  private glow: THREE.Mesh | null = null;
  private glowMat: THREE.MeshBasicMaterial | null = null;

  /** Cosmetic: the party bus's lights chase through bright and dim (t in seconds). */
  flashLights(t: number) {
    if (!this.glowMat || this.wrecked) return;
    const k = 0.55 + 0.45 * Math.abs(Math.sin(t * 7.5));
    this.glowMat.color.setRGB(k, 0.6 + 0.4 * Math.abs(Math.sin(t * 3.1 + 1)), k * (0.7 + 0.3 * Math.sin(t * 5)));
  }

  /** A pair of headlights at (±x, y, z) looking ahead onto the sand, a pair of tail lights at (±tx, ty, tz). No extra
   * geometry (the glows show them): every geometry draws a uuid from Math.random, which the seeded warband check shares. */
  private addLamps(x: number, y: number, z: number, tx: number, ty: number, tz: number) {
    for (const s of [1, -1]) {
      this.lamps.push({ kind: LAMP_HEAD, p: [s * x, y, z + 0.06], d: [0, -0.04, 1], ground: true });
      this.lamps.push({ kind: LAMP_TAIL, p: [s * tx, ty, tz - 0.04] });
    }
  }

  /** A turret at `at` on the body: its housing turns, its gun turns and pitches (src/vehicles/rigs/rigGuns.ts). */
  private addTurret(at: V3, kind: GunKind, color: number) {
    const g = rigGun(kind, color), yawG = new THREE.Group(), pitchG = new THREE.Group();
    yawG.position.set(...at);
    this.root.add(yawG);
    yawG.add(pitchG);
    pitchG.position.set(...g.pivot);
    this.gunMeshes.push(mesh(g.housing, yawG), mesh(g.gun, pitchG));
    this.turrets.push({ yawG, pitchG, muzzle: new THREE.Vector3(...g.muzzle), yaw: 0, pitch: 0 });
  }

  /** Wheels (or road wheels) on their mounts; a truck's model brings its own (useModel). */
  private buildWheels() {
    const v = this.v, T = v.track, kind = this.kind;
    const width = kind === "technical" ? 0.36 : kind === "warRig" ? 0.6 : 0.5;
    for (const a of carAxles(v)) {
      for (const side of [1, -1] as const) {
        const mount = new THREE.Vector3(side * T / 2, this.hubY, a.z);
        const pivot = new THREE.Group();
        pivot.position.copy(mount);
        this.root.add(pivot);
        const spin = mesh(rigWheelGeometry(v.wheelRadius, width, side, this.tracked), pivot);
        this.wheels.push({ pivot, spin, mount, side });
      }
    }
  }

  /** Turret angles relative to the body, radians (yaw + left, pitch + up), for turret 0; others with `aim`. */
  update(sim: CarSim, turretYaw: number, turretPitch: number) {
    const v = this.v;
    this.root.position.copy(sim.pos);
    this.root.quaternion.copy(sim.quat);
    invQ.copy(sim.quat).invert();
    tmpU.set(0, 1, 0).applyQuaternion(sim.quat);
    const n = Math.min(this.wheels.length, sim.wheels.length);
    for (let i = 0; i < n; i++) {
      const w = this.wheels[i], s = sim.wheels[i];
      // Hub = contact + body up * radius, in body space; only its height moves (the mount keeps x and z).
      tmpV.copy(s.pos).addScaledVector(tmpU, v.wheelRadius).sub(sim.pos).applyQuaternion(invQ);
      const y = Math.min(this.hubY + v.travel + 0.05, Math.max(this.hubY - v.droop - 0.05, tmpV.y));
      w.pivot.position.set(w.mount.x, Number.isFinite(y) ? y : this.hubY, w.mount.z);
      if (this.wrecked) continue;
      w.pivot.rotation.set(0, s.steer, 0);
      w.spin.rotation.x = s.spin;
    }
    if (!this.wrecked) this.aim(0, turretYaw, turretPitch);
    for (const t of this.turrets) {
      t.yawG.rotation.y = t.yaw;
      t.pitchG.rotation.x = -t.pitch;
    }
    this.root.updateMatrixWorld(true);
  }

  /** Set a turret's angles relative to the body (radians, yaw + left, pitch + up); applied on the next update. */
  aim(i: number, yaw: number, pitch: number) {
    const t = this.turrets[i];
    if (!t || this.wrecked) return;
    t.yaw = yaw; t.pitch = pitch;
  }

  /** World position of a turret's muzzle (between the barrels on twin guns). */
  muzzle(out = new THREE.Vector3(), i = 0) {
    const t = this.turrets[Math.min(i, this.turrets.length - 1)];
    return t.pitchG.localToWorld(out.copy(t.muzzle));
  }

  /** World unit direction a turret's gun points. */
  barrel(out = new THREE.Vector3(), i = 0) {
    const t = this.turrets[Math.min(i, this.turrets.length - 1)];
    return out.set(0, 0, 1).transformDirection(t.pitchG.matrixWorld);
  }

  /** Where a turret sits on the body (body frame), e.g. to tell which way it can see. */
  turretMount(i: number, out = new THREE.Vector3()) {
    return out.copy(this.turrets[Math.min(i, this.turrets.length - 1)].yawG.position);
  }

  meshes(): THREE.Mesh[] {
    return [this.chassis, ...this.gunMeshes, ...this.wheels.map((w) => w.spin), ...(this.glow ? [this.glow] : []), ...(this.lit ? [this.lit] : [])];
  }

  /** For a death's debris (src/combat/raiderDeath.ts): the wheels' meshes (none on tracks), the turrets' yaw parts and the wheel radius. */
  pieces(): { wheels: THREE.Object3D[]; turrets: THREE.Object3D[]; wheelR: number } {
    return { wheels: this.tracked ? [] : this.wheels.map((w) => w.spin), turrets: this.turrets.map((t) => t.yawG), wheelR: this.v.wheelRadius };
  }

  /** Burnt-out look: dark, wheels splayed (road wheels stay on their tracks), the guns slumped and still. */
  setWrecked(on: boolean) {
    this.wrecked = on;
    this.root.userData.lampsOff = on;
    for (const m of this.meshes()) m.material = on ? BURNT : m === this.glow ? this.glowMat! : m === this.lit ? GLOW_BASE : LIVE;
    this.wheels.forEach((w, i) => {
      if (on && !this.tracked) w.pivot.rotation.set(0, (i === 1 ? 0.3 : 0), w.side * (i === 2 ? 0.45 : i > 3 && i === this.wheels.length - 1 ? 0.3 : 0.18));
      else w.pivot.rotation.set(0, 0, 0);
    });
    if (on) for (const t of this.turrets) t.pitch = this.kind === "tank" ? -0.12 : -0.3;
  }
}
