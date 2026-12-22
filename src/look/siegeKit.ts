// The scrap kit fortresses, hubs, towers and POIs are built from: shipping containers with corrugated sides, a raised
// frame and door ends, welded plate, hazard panels, awning cloth. Shapes go into one merged mesh (KitGeo), and one
// shared material (kitMaterial) draws the detail from where each point sits on its face, so there are no textures and
// a whole site stays one draw call: ribs, panel seams, lock rods, chipped edges, rust runs, painted markings, sand
// lying on top and drifted against the foot.
//
// Vertex attributes: kitA = where on the face (u, v from its middle, m) and the face's half size (U, V);
// kitB = the kind of face (KIND), a random number for the piece, the ground's height under it (local y); kitT = the
// way u runs (local), which the ribs' normals tilt along.
// Cosmetic only. On phones (phoneLite) the frame's geometry and the bump are left out; the colours stay.
import * as THREE from "three/webgpu";
import {
  Fn, attribute, positionLocal, normalLocal, normalView, transformNormalToView, float, vec2, vec3, mix, smoothstep, step, clamp,
  abs, min, max, fract, floor, sin, dot, fwidth, uniform,
} from "three/tsl";
import type { Param } from "../core/tweaks";
import { phoneLite } from "../core/phoneQuality";

export const KIT_DEFAULTS = { kitRust: 0.6, kitChips: 0.6, kitSand: 0.75, kitMarks: 0.8, kitRibs: 1 };
export type KitValues = typeof KIT_DEFAULTS;
export const KIT_GROUP = "Fortress: metal look";
export const KIT_PARAMS: Param[] = [
  { key: "kitRibs", label: "Ribs", min: 0, max: 2, step: 0.05, group: KIT_GROUP, tip: "How deep the containers' corrugation reads" },
  { key: "kitRust", label: "Rust runs", min: 0, max: 1, step: 0.05, group: KIT_GROUP },
  { key: "kitChips", label: "Chipped edges", min: 0, max: 1, step: 0.05, group: KIT_GROUP },
  { key: "kitSand", label: "Sand on top and at the foot", min: 0, max: 1, step: 0.05, group: KIT_GROUP },
  { key: "kitMarks", label: "Painted markings", min: 0, max: 1, step: 0.05, group: KIT_GROUP },
];
const U = { rust: uniform(KIT_DEFAULTS.kitRust), chips: uniform(KIT_DEFAULTS.kitChips), sand: uniform(KIT_DEFAULTS.kitSand), marks: uniform(KIT_DEFAULTS.kitMarks), ribs: uniform(KIT_DEFAULTS.kitRibs) };
/** Take the sliders' values (a lab with KIT_PARAMS calls it when one moves). */
export function setKitLook(v: KitValues) {
  U.rust.value = v.kitRust; U.chips.value = v.kitChips; U.sand.value = v.kitSand; U.marks.value = v.kitMarks; U.ribs.value = v.kitRibs;
}

/** What a face is. PLAIN has no edges of its own (rocks, cylinders); BLOCK is a plain box side. */
export const KIND = { PLAIN: 0, BLOCK: 1, SIDE: 2, ROOF: 3, DOOR: 4, PLATE: 5, HAZARD: 6, CLOTH: 7 } as const;

/** Container paints (sRGB): faded oxide, olive, grey, bone, ochre, slate. */
export const PAINT = { rust: 0x8c4b35, olive: 0x6c6d4b, steel: 0x868379, dark: 0x514c45, hull: 0xbdb39b, hazard: 0xb68b3c, slate: 0x5a6b73 } as const;

const hash = (p: any) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)); // eslint-disable-line @typescript-eslint/no-explicit-any
/** Smooth value noise, 0..1 (inside a Fn: it keeps its corners in variables). */
const noise = (p: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const i = vec2(floor(p)).toVar(), f = vec2(fract(p)).toVar(), w = vec2(f.mul(f).mul(float(3).sub(f.mul(2)))).toVar();
  return mix(mix(hash(i), hash(i.add(vec2(1, 0))), w.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), w.x), w.y);
};
/** smoothstep that may also fall (a > b): the shader's own is undefined there. */
const ease = (a: number, b: number, x: any) => (a < b ? smoothstep(a, b, x) : smoothstep(b, a, x).oneMinus()); // eslint-disable-line @typescript-eslint/no-explicit-any
const lin = (hex: number) => { const c = new THREE.Color(hex); return vec3(c.r, c.g, c.b); };

/** Ribs' width (m), wider than a real container's 0.28 so they read from the game camera. */
const RIB = 0.46;

let MAT: THREE.MeshStandardNodeMaterial | null = null;
/** The shared material (made on first use, so headless checks never build it). */
export function kitMaterial(): THREE.MeshStandardNodeMaterial {
  if (MAT) return MAT;
  const mat = MAT = new THREE.MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0.05 });
  mat.name = "siege kit";
  const A = attribute("kitA", "vec4"), B = attribute("kitB", "vec3");
  const u = A.x, v = A.y, kind = B.x, seed = B.y;
  const is = (k: number) => step(abs(kind.sub(k)), 0.5);
  const side = is(KIND.SIDE), roof = is(KIND.ROOF), ribbed = side.add(roof);
  // How far in from the face's edge, and the ribs: a trapezoid wave along u, fading out as it nears a pixel.
  const edge = min(A.z.sub(abs(u)), A.w.sub(abs(v)));
  const inner = ease(0.17, 0.2, edge);
  const ph = fract(u.div(RIB));
  const ribFade = ease(0.5, 0.18, fwidth(u).div(RIB)).mul(ribbed).mul(inner).mul(U.ribs);
  const top = ease(0.08, 0.22, ph).sub(ease(0.56, 0.7, ph));

  mat.colorNode = Fn(() => {
    const c = (attribute("color", "vec3") as any).toVar(); // eslint-disable-line @typescript-eslint/no-explicit-any
    const p = positionLocal, n = normalLocal;
    // Along the wall, whatever way it faces, for runs down it.
    const across = p.x.mul(n.z).sub(p.z.mul(n.x)).add(seed.mul(17));
    const upright = ease(0.75, 0.35, abs(n.y));
    const blotch = noise(vec2(across.add(p.y.mul(0.3)), p.y.add(p.x.mul(0.5)).add(p.z.mul(0.5))).mul(0.45)).toVar();
    // Turned off the face's axes and in two sizes, so its cells never read as squares.
    const q1 = vec2(u.mul(0.8).add(v.mul(0.6)), v.mul(0.8).sub(u.mul(0.6))).add(seed.mul(31)), q2 = vec2(u.mul(0.5).sub(v.mul(0.87)), v.mul(0.5).add(u.mul(0.87)));
    const fine = noise(q1.mul(4.3)).mul(0.6).add(noise(q2.mul(10.7)).mul(0.4)).toVar();
    // Sun-faded paint: patches, a different shade a piece.
    c.mulAssign(blotch.mul(0.26).add(0.8).add(seed.sub(0.5).mul(0.16)));
    // Ribs: the grooves hold shade and dirt.
    c.mulAssign(mix(float(1), top.mul(0.3).add(0.72), clamp(ribFade, 0, 1)));

    // Door ends: two leaves, lock rods with their shade, hinges.
    const door = is(KIND.DOOR);
    const rodAt = min(abs(abs(u).sub(A.z.mul(0.24))), abs(abs(u).sub(A.z.mul(0.66))));
    const rodShade = min(abs(abs(u.sub(0.07)).sub(A.z.mul(0.24))), abs(abs(u.sub(0.07)).sub(A.z.mul(0.66))));
    const inDoor = door.mul(inner);
    c.mulAssign(float(1).sub(inDoor.mul(step(rodShade, 0.06)).mul(0.4)));
    c.assign(mix(c, lin(0xa39c8a), inDoor.mul(step(rodAt, 0.035)).mul(0.8)));
    c.mulAssign(float(1).sub(inDoor.mul(step(abs(u), 0.03)).mul(0.7)));
    c.mulAssign(float(1).sub(inDoor.mul(step(abs(abs(v).sub(A.w.mul(0.45))), 0.05)).mul(step(abs(abs(u).sub(A.z.mul(0.45))), A.z.mul(0.3))).mul(0.3)));

    // Welded plate: sheets of different age, dark seams.
    const plate = is(KIND.PLATE);
    const sheet = vec2(u.div(1.5), v.div(1.15).add(floor(u.div(1.5)).mul(0.37)));
    const seam = min(abs(fract(sheet.x).sub(0.5)).sub(0.5).abs().mul(1.5), abs(fract(sheet.y).sub(0.5)).sub(0.5).abs().mul(1.15));
    c.mulAssign(mix(float(1), hash(floor(sheet).add(seed.mul(7))).mul(0.26).add(0.82), plate));
    c.mulAssign(float(1).sub(plate.mul(ease(0.05, 0.02, seam)).mul(0.5)));

    // Hazard panels: worn diagonal stripes.
    const hz = is(KIND.HAZARD);
    c.assign(mix(c, mix(c, lin(0x26231f), 0.9), hz.mul(step(0.5, fract(u.add(v).div(0.9))))));
    // Awnings: two-tone sun-bleached cloth.
    c.mulAssign(float(1).sub(is(KIND.CLOTH).mul(step(0.5, fract(u.div(1.1)))).mul(0.32)));

    // Markings on some containers: a painted band, or a stencilled serial.
    const cream = lin(0xd6caac), paint = U.marks.mul(side).mul(inner).mul(ease(0.2, 0.42, fine)).toVar();
    const band = step(0.62, seed).mul(step(seed, 0.82)).mul(step(abs(u.sub(A.z.mul(0.55))), 0.3));
    const tx = u.add(A.z.mul(0.62)), ty = v.sub(A.w.mul(0.3));
    const cell = tx.div(0.34), glyph = step(0.42, hash(vec2(floor(tx.div(0.085)), floor(ty.div(0.14))).add(seed.mul(53))));
    const serial = step(seed, 0.3).mul(step(0, tx)).mul(step(tx, 2.04)).mul(step(abs(ty), 0.35)).mul(step(fract(cell), 0.76)).mul(glyph);
    c.assign(mix(c, cream, paint.mul(max(band, serial)).mul(0.72)));

    // Rust runs down upright steel, heavier under the top edge; chips to bare steel along the edges.
    const metal = step(0.5, kind).mul(float(1).sub(is(KIND.CLOTH)));
    const run = noise(vec2(across.mul(1.7), p.y.mul(0.22).add(seed.mul(11)))).mul(0.7).add(fine.mul(0.3));
    c.assign(mix(c, lin(0x5c3322), ease(0.56, 0.8, run).mul(upright).mul(metal).mul(U.rust)));
    const chip = ease(0.64, 0.74, fine.add(ease(0.16, 0, edge).mul(0.3)).sub(0.06)).mul(ease(0.24, 0.04, edge));
    c.assign(mix(c, mix(lin(0x9a8f7c), lin(0x4a3226), step(0.55, blotch)), chip.mul(metal).mul(U.chips)));

    // Sand: lying on what faces up, thrown against the foot.
    const sand = lin(0xd9ad7c);
    const lie = ease(0.55, 0.95, n.y).mul(ease(0.1, 0.95, blotch.mul(0.75).add(fine.mul(0.35)).add(ribFade.mul(top.oneMinus()).mul(0.25)))).mul(0.72);
    const hgt = p.y.sub(B.z);
    const foot = ease(1.25, 0.05, hgt.add(blotch.mul(0.9)).sub(0.2)).mul(0.7);
    c.assign(mix(c, sand, max(lie, foot).mul(U.sand)));
    return c;
  })();

  if (!phoneLite) {
    // The ribs' flanks: the normal tilts along u.
    const flank = ease(0.08, 0.15, ph).mul(ease(0.22, 0.15, ph)).sub(ease(0.56, 0.63, ph).mul(ease(0.7, 0.63, ph)));
    const t = transformNormalToView(attribute("kitT", "vec3") as any); // eslint-disable-line @typescript-eslint/no-explicit-any
    mat.normalNode = normalView.sub(t.mul(flank.mul(ribFade).mul(0.95))).normalize();
  }
  return mat;
}

const ax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], o = new THREE.Vector3(), P = new THREE.Vector3(), col = new THREE.Color();
const nm = new THREE.Matrix3(), nv = new THREE.Vector3(), IDENT = new THREE.Matrix4();

export interface PieceOptions {
  /** 0..1, the piece's own dice (markings, shade). */
  seed?: number;
  /** The ground's height under it (local y), for the sand against its foot. */
  base?: number;
}

/** Collects kit pieces into one geometry for kitMaterial. */
export class KitGeo {
  // Grown by doubling: a fortress is about 130k vertices, built in one go as it streams in.
  private pos = new Float32Array(3 * 512); private nor = new Float32Array(3 * 512); private cols = new Float32Array(3 * 512);
  private a = new Float32Array(4 * 512); private b = new Float32Array(3 * 512); private t = new Float32Array(3 * 512);
  private idx = new Uint32Array(1024);
  private n = 0;
  private ni = 0;

  get empty() { return this.ni === 0; }
  /** Triangles so far. */
  get tris() { return this.ni / 3; }

  /** Room for this many more vertices and indices. */
  private room(verts: number, indices: number) {
    let cap = this.pos.length / 3;
    if (this.n + verts > cap) {
      while (cap < this.n + verts) cap *= 2;
      const grow = (d: Float32Array, k: number) => { const e = new Float32Array(cap * k); e.set(d); return e; };
      this.pos = grow(this.pos, 3); this.nor = grow(this.nor, 3); this.cols = grow(this.cols, 3);
      this.a = grow(this.a, 4); this.b = grow(this.b, 3); this.t = grow(this.t, 3);
    }
    let ci = this.idx.length;
    if (this.ni + indices > ci) { while (ci < this.ni + indices) ci *= 2; const e = new Uint32Array(ci); e.set(this.idx); this.idx = e; }
  }

  private vertex(px: number, py: number, pz: number, nx: number, ny: number, nz: number, u: number, v: number, U: number, V: number, kind: number, seed: number, base: number, tx: number, ty: number, tz: number) {
    const i = this.n++, j = i * 3, k = i * 4;
    this.pos[j] = px; this.pos[j + 1] = py; this.pos[j + 2] = pz;
    this.nor[j] = nx; this.nor[j + 1] = ny; this.nor[j + 2] = nz;
    this.cols[j] = col.r; this.cols[j + 1] = col.g; this.cols[j + 2] = col.b;
    this.a[k] = u; this.a[k + 1] = v; this.a[k + 2] = U; this.a[k + 3] = V;
    this.b[j] = kind; this.b[j + 1] = seed; this.b[j + 2] = base;
    this.t[j] = tx; this.t[j + 1] = ty; this.t[j + 2] = tz;
  }

  /**
   * A rectangle: centre c, unit axes along u and v and the normal n (u × v = n), half sizes hu, hv; (fu, fv) is where
   * its middle sits on the whole face and (FU, FV) that face's half size (the rectangle itself by default).
   */
  private quad(c: THREE.Vector3, eu: THREE.Vector3, ev: THREE.Vector3, n: THREE.Vector3, hu: number, hv: number, kind: number, seed: number, base: number, fu = 0, fv = 0, FU = hu, FV = hv) {
    this.room(4, 6);
    const i = this.n;
    for (let k = 0; k < 4; k++) {
      const su = k === 1 || k === 2 ? 1 : -1, sv = k > 1 ? 1 : -1;
      P.copy(c).addScaledVector(eu, su * hu).addScaledVector(ev, sv * hv);
      this.vertex(P.x, P.y, P.z, n.x, n.y, n.z, fu + su * hu, fv + sv * hv, FU, FV, kind, seed, base, eu.x, eu.y, eu.z);
    }
    for (const k of [0, 1, 2, 0, 2, 3]) this.idx[this.ni++] = i + k;
  }

  /** A box of size (x, y, z) at m. kind: every side's; its u runs level where it can. */
  box(m: THREE.Matrix4, size: readonly [number, number, number], color: number, kind: number = KIND.BLOCK, opt: PieceOptions = {}) {
    col.setHex(color);
    m.extractBasis(ax[0], ax[1], ax[2]); o.setFromMatrixPosition(m);
    const n = new THREE.Vector3(), eu = new THREE.Vector3(), c = new THREE.Vector3();
    for (let k = 0; k < 3; k++) for (const s of [1, -1]) {
      // u along x for the ±z and ±y sides, along z for the ±x ones; v completes the hand.
      const ui = k === 0 ? 2 : 0, vi = 3 - k - ui;
      n.copy(ax[k]).multiplyScalar(s);
      const flip = eu.crossVectors(ax[ui], ax[vi]).dot(n) < 0 ? -1 : 1;
      eu.copy(ax[ui]).multiplyScalar(flip);
      c.copy(o).addScaledVector(n, size[k] / 2);
      this.quad(c, eu, ax[vi], n, size[ui] / 2, size[vi] / 2, kind, opt.seed ?? 0.5, opt.base ?? -1e3);
    }
  }

  /**
   * A shipping container of size (x, y, z) at m, long along its longest side: ribbed skin set back in a raised frame.
   * door: the end with the doors (1 at + of the long axis, -1 at -, 0 plain ends). skirt: how far the skin carries on
   * down past the floor, for uneven ground.
   */
  container(m: THREE.Matrix4, size: readonly [number, number, number], color: number, opt: PieceOptions & { door?: -1 | 0 | 1; skirt?: number } = {}) {
    const base = opt.base ?? -1e3, key = `${size[0]},${size[1]},${size[2]},${opt.door ?? 0},${opt.skirt ?? 0},${base > -1e2 ? 1 : 0}`;
    let T = MOULDS.get(key);
    if (!T) { T = new KitGeo(); T.mould(IDENT, size, { ...opt, base: base > -1e2 ? 0 : -1e3 }); MOULDS.set(key, T); }
    this.stamp(T, m, color, opt.seed ?? 0.5, base);
  }

  /** Another set of pieces, made at the origin in greys, put down at m (a turn and a move) in one colour. */
  private stamp(T: KitGeo, m: THREE.Matrix4, color: number, seed: number, base: number) {
    this.room(T.n, T.ni);
    const e = m.elements, c = col.setHex(color), n0 = this.n;
    for (let i = 0; i < T.n; i++) {
      const j = i * 3, o = (n0 + i) * 3, x = T.pos[j], y = T.pos[j + 1], z = T.pos[j + 2], nx = T.nor[j], ny = T.nor[j + 1], nz = T.nor[j + 2], tx = T.t[j], ty = T.t[j + 1], tz = T.t[j + 2];
      for (let k = 0; k < 3; k++) {
        const a = e[k], b = e[4 + k], d = e[8 + k];
        this.pos[o + k] = a * x + b * y + d * z + e[12 + k];
        this.nor[o + k] = a * nx + b * ny + d * nz;
        this.t[o + k] = a * tx + b * ty + d * tz;
      }
      const g = T.cols[j];
      this.cols[o] = c.r * g; this.cols[o + 1] = c.g * g; this.cols[o + 2] = c.b * g;
      this.b[o] = T.b[j]; this.b[o + 1] = seed; this.b[o + 2] = base;
    }
    this.a.set(T.a.subarray(0, T.n * 4), n0 * 4);
    for (let i = 0; i < T.ni; i++) this.idx[this.ni + i] = T.idx[i] + n0;
    this.n += T.n; this.ni += T.ni;
  }

  /** The container itself, in shades of white. */
  private mould(m: THREE.Matrix4, size: readonly [number, number, number], opt: PieceOptions & { door?: -1 | 0 | 1; skirt?: number }) {
    const L = size[1] > size[0] && size[1] > size[2] ? 1 : size[0] > size[2] ? 0 : 2;
    const seed = opt.seed ?? 0.5, base = opt.base ?? -1e3, skirt = opt.skirt ?? 0;
    const paint = new THREE.Color(1, 1, 1), frame = new THREE.Color(0.78, 0.78, 0.78);
    m.extractBasis(ax[0], ax[1], ax[2]); o.setFromMatrixPosition(m);
    const n = new THREE.Vector3(), eu = new THREE.Vector3(), ev = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3(), nn = new THREE.Vector3();
    const T = 0.17, D = phoneLite ? 0 : 0.07;
    for (let k = 0; k < 3; k++) for (const s of [1, -1]) {
      const bottom = k === 1 && s < 0;
      if (bottom && base > -1e2) continue;
      // Sides: u along the container, so the ribs cross it. Ends: u across, level.
      const ui = k !== L ? L : k === 0 ? 2 : 0, vi = 3 - k - ui;
      n.copy(ax[k]).multiplyScalar(s);
      const flip = eu.crossVectors(ax[ui], ax[vi]).dot(n) < 0 ? -1 : 1;
      eu.copy(ax[ui]).multiplyScalar(flip); ev.copy(ax[vi]);
      const hu = size[ui] / 2, hv = size[vi] / 2;
      const end = k === L, kind = end ? (opt.door === s ? KIND.DOOR : KIND.SIDE) : k === 1 ? KIND.ROOF : KIND.SIDE;
      col.copy(paint);
      if (kind === KIND.DOOR) col.multiplyScalar(0.82);
      c.copy(o).addScaledVector(n, size[k] / 2 - D);
      // The skirt: the skin runs on down on the sides whose v (or, on end, u) is up.
      const down = k === 1 ? 0 : skirt / 2;
      const vUp = vi === 1, uUp = ui === 1;
      q.copy(c).addScaledVector(ax[1], -down);
      this.quad(q, eu, ev, n, hu + (uUp ? down : 0), hv + (vUp ? down : 0), kind, seed, base, uUp ? -down * flip : 0, vUp ? -down : 0, hu, hv);
      if (!D) continue;
      // The frame: a strip along each edge, flush with the outer size, and its lip in to the skin.
      col.copy(frame);
      c.addScaledVector(n, D);
      for (const e of [1, -1]) {
        q.copy(c).addScaledVector(ev, e * (hv - T / 2));
        this.quad(q, eu, ev, n, hu, T / 2, KIND.BLOCK, seed, base);
        q.copy(c).addScaledVector(eu, e * (hu - T / 2));
        this.quad(q, eu, ev, n, T / 2, hv - T, KIND.BLOCK, seed, base);
        // Lips: facing the middle of the face.
        nn.copy(ev).multiplyScalar(-e);
        q.copy(c).addScaledVector(ev, e * (hv - T)).addScaledVector(n, -D / 2);
        this.lip(q, eu, n, nn, hu - T, D / 2, seed, base);
        nn.copy(eu).multiplyScalar(-e);
        q.copy(c).addScaledVector(eu, e * (hu - T)).addScaledVector(n, -D / 2);
        this.lip(q, ev, n, nn, hv - T, D / 2, seed, base);
      }
    }
  }

  private le = new THREE.Vector3(); private lc = new THREE.Vector3();
  private lip(c: THREE.Vector3, along: THREE.Vector3, out: THREE.Vector3, n: THREE.Vector3, hl: number, hd: number, seed: number, base: number) {
    const flip = this.lc.crossVectors(along, out).dot(n) < 0 ? -1 : 1;
    this.quad(c, this.le.copy(along).multiplyScalar(flip), out, n, hl, hd, KIND.PLAIN, seed, base, 0, 0, 1e3, 1e3);
  }

  /** Any other shape at m, flat-shaded, in one colour. The geometry is used up. uv: cloth reads its stripes off local x. */
  shape(g0: THREE.BufferGeometry, m: THREE.Matrix4 | null, color: number, opt: PieceOptions & { kind?: number } = {}) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (g !== g0) g0.dispose();
    g.computeVertexNormals();
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), M = m ?? IDENT, i0 = this.n;
    this.room(p.count, p.count);
    nm.getNormalMatrix(M);
    M.extractBasis(ax[0], ax[1], ax[2]);
    col.setHex(color);
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i);
      const u = P.x, v = P.z;
      P.applyMatrix4(M);
      nv.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      this.vertex(P.x, P.y, P.z, nv.x, nv.y, nv.z, u, v, 1e3, 1e3, opt.kind ?? KIND.PLAIN, opt.seed ?? 0.5, opt.base ?? -1e3, ax[0].x, ax[0].y, ax[0].z);
      this.idx[this.ni++] = i0 + i;
    }
    g.dispose();
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.n, set = (k: string, d: Float32Array, w: number) => g.setAttribute(k, new THREE.BufferAttribute(d.slice(0, n * w), w));
    set("position", this.pos, 3); set("normal", this.nor, 3); set("color", this.cols, 3);
    set("kitA", this.a, 4); set("kitB", this.b, 3); set("kitT", this.t, 3);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.idx.slice(0, this.ni) : new Uint16Array(this.idx.subarray(0, this.ni)), 1));
    return g;
  }

  /** The pieces as one shadow-casting mesh. */
  mesh(): THREE.Mesh {
    const m = new THREE.Mesh(this.build(), kitMaterial());
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
}

/** Containers by size, doors and skirt, made once and stamped (KitGeo.container). */
const MOULDS = new Map<string, KitGeo>();

/** A steady 0..1 number from a place, so a piece keeps its look however often it's rebuilt. */
export function dice(x: number, y: number, z = 0) { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return h - Math.floor(h); }
