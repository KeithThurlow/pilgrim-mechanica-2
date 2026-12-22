// Code-built models for enemies and vehicles, on the weapon kit's solids (src/weapons/kit/: lofts, plates, lathes,
// sweeps, louvres). A Piece's paint sections become vertex colours here, with the shade of its own shape baked in
// (how closed-in each corner is, read off a coarse voxel copy) and a lighter chamfer, so a merged, instanced
// geometry with one material still shows its layers from the game camera. Pure geometry: runs headless.
// Frame: +Z forward, +Y up, +X left. The method: docs/asset-pipeline.md; the look: docs/art-style.md.
import * as THREE from "three/webgpu";
import { Piece, emit, prim, v, type V3 } from "../weapons/kit/piece";
import { frame } from "../weapons/kit/solids";
import { SECTIONS, type Section } from "../weapons/palette";

export * from "../weapons/kit/index";
export type { Section };

/** A colour per paint section. */
export type Paint = Record<Section, number>;

export interface BakeOpts {
  /** Characteristic size (the grime's grain). */
  k?: number;
  /** How dark a fully closed-in corner goes (0 no shade, 1 black). */
  shade?: number;
  wear?: number;
  /** Grime: everything under y0 darkens toward `grime`, clean above y1. */
  grime?: number; y0?: number; y1?: number;
}

/** 14 directions over the sphere (the cube's faces and corners): enough for a soft shade. */
const DIRS: [number, number, number][] = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
  const n = Math.abs(x) + Math.abs(y) + Math.abs(z);
  if (n === 1 || n === 3) DIRS.push([x / Math.sqrt(n), y / Math.sqrt(n), z / Math.sqrt(n)]);
}
const GRID = 44, REACH = 9;

/** How closed-in each vertex is, 0 (open) to 1, from a voxel copy of the mesh itself. */
function closedIn(pos: ArrayLike<number>, nrm: ArrayLike<number>): Float32Array {
  const n = pos.length / 3, out = new Float32Array(n);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], pos[i * 3 + a]); hi[a] = Math.max(hi[a], pos[i * 3 + a]); }
  const cell = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-6) / GRID, D = GRID + 3;
  const vox = new Uint8Array(D * D * D);
  const at = (x: number, y: number, z: number) => {
    const i = Math.floor((x - lo[0]) / cell) + 1, j = Math.floor((y - lo[1]) / cell) + 1, k = Math.floor((z - lo[2]) / cell) + 1;
    return i < 0 || j < 0 || k < 0 || i >= D || j >= D || k >= D ? -1 : (k * D + j) * D + i;
  };
  for (let t = 0; t < n; t += 3) {
    const a = t * 3, b = a + 3, c = a + 6;
    const e = Math.max(Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]));
    const s = Math.max(1, Math.ceil((e / cell) * 1.5));
    for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) {
      const u = i / s, w = j / s, q = 1 - u - w;
      const o = at(pos[a] * q + pos[b] * u + pos[c] * w, pos[a + 1] * q + pos[b + 1] * u + pos[c + 1] * w, pos[a + 2] * q + pos[b + 2] * u + pos[c + 2] * w);
      if (o >= 0) vox[o] = 1;
    }
  }
  for (let i = 0; i < n; i++) {
    const nx = nrm[i * 3], ny = nrm[i * 3 + 1], nz = nrm[i * 3 + 2];
    let sum = 0, all = 0;
    for (const [dx, dy, dz] of DIRS) {
      const w = dx * nx + dy * ny + dz * nz;
      if (w < 0.15) continue;
      all += w;
      // Start clear of the vertex's own surface, along the normal.
      for (let s = 1; s <= REACH; s++) {
        const o = at(pos[i * 3] + (nx * 1.6 + dx * s) * cell, pos[i * 3 + 1] + (ny * 1.6 + dy * s) * cell, pos[i * 3 + 2] + (nz * 1.6 + dz * s) * cell);
        if (o < 0) break;
        if (vox[o]) { sum += w * (1 - (s - 1) / REACH); break; }
      }
    }
    out[i] = all ? sum / all : 0;
  }
  return out;
}

/** A piece as a painted geometry: position, normal and colour only (what the instanced drawers take). */
export function bake(P: Piece, paint: Paint, o: BakeOpts = {}): THREE.BufferGeometry {
  const src = emit(P, { k: o.k ?? 1, wear: o.wear ?? 0.5 });
  const pos = src.getAttribute("position").array, nrm = src.getAttribute("normal").array;
  const wear = src.getAttribute("color").array, sec = src.getAttribute("section").array;
  const n = sec.length, col = new Float32Array(n * 3), shut = closedIn(pos, nrm);
  const cols = SECTIONS.map((s) => new THREE.Color(paint[s]));
  const shade = o.shade ?? 0.6, grime = o.grime ?? 0.15, y0 = o.y0 ?? -0.5, y1 = o.y1 ?? 0;
  for (let i = 0; i < n; i++) {
    const c = cols[sec[i]], y = pos[i * 3 + 1];
    const low = Math.min(1, Math.max(0, (y1 - y) / Math.max(1e-4, y1 - y0)));
    const k = (1 - shade * shut[i]) * (1 - grime * low);
    col[i * 3] = c.r * wear[i * 3] * k;
    col[i * 3 + 1] = c.g * wear[i * 3 + 1] * k * (1 - 0.03 * low);
    col[i * 3 + 2] = c.b * wear[i * 3 + 2] * k * (1 - 0.08 * low);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", src.getAttribute("position"));
  g.setAttribute("normal", src.getAttribute("normal"));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  src.dispose();
  return g;
}

/**
 * Curved armour plates round an axis: prof [t, r] along the axis from c, one plate per arc [from, to] (radians, 0 along
 * `frame`'s u: with axis +Y, 0 is +Z and a quarter turn is +X), each standing `t` thick with chamfered sides, so the
 * gaps between them show what's behind; hollow: the inside follows the arc too. squash scales the radius across (the frame's v).
 */
export function shell(P: Piece, c: V3, axis: V3, prof: [number, number][], arcs: [number, number][], sec: Section,
  o: { t?: number; bevel?: number; seg?: number; squash?: number; secs?: Section[]; up?: V3; hollow?: boolean } = {}) {
  const [u, w2, w] = shellFrame(axis, o.up), t = o.t ?? 0.03, bevel = o.bevel ?? t * 0.6, sq = o.squash ?? 1;
  for (const [a0, a1] of arcs) {
    const n = Math.max(1, Math.round((a1 - a0) / (o.seg ?? Math.PI / 6)));
    const rings = prof.map(([d, r]) => {
      const pt = (a: number, rr: number) => c.clone().addScaledVector(w, d).addScaledVector(u, Math.cos(a) * rr).addScaledVector(w2, Math.sin(a) * rr * sq);
      const rr = Math.max(1e-3, r), da = Math.min((a1 - a0) * 0.2, bevel / Math.max(rr, bevel * 2));
      const ring = [pt(a0, Math.max(1e-3, rr - bevel))];
      for (let i = 0; i <= n; i++) ring.push(pt(a0 + da + ((a1 - a0 - 2 * da) * i) / n, rr));
      ring.push(pt(a1, Math.max(1e-3, rr - bevel)));
      const ri = Math.max(5e-4, rr - t);
      // Inside: straight across (it's buried in a core), or following the arc where the inside shows.
      if (o.hollow) for (let i = n; i >= 0; i--) ring.push(pt(a0 + ((a1 - a0) * i) / n, ri)); else ring.push(pt(a1, ri), pt(a0, ri));
      return ring;
    });
    prim(P, rings, sec, { secs: o.secs });
  }
}
/** Axis +Y gives u +Z, v +X (headings); any other axis the kit's frame. */
function shellFrame(axis: V3, up?: V3): [V3, V3, V3] {
  if (!up && Math.abs(axis.y) > 0.99) return [v(0, 0, 1), v(axis.y > 0 ? 1 : -1, 0, 0), v(0, Math.sign(axis.y), 0)];
  return frame(axis, up);
}

/** n even arcs round a circle with `gap` radians between, the first centred on `at`. */
export function arcs(n: number, gap: number, at = 0): [number, number][] {
  const s = (Math.PI * 2) / n;
  return Array.from({ length: n }, (_, i) => [at + s * (i - 0.5) + gap / 2, at + s * (i + 0.5) - gap / 2]);
}

/** A chamfered box: centre, full size, chamfer; pitched about X by rx, then turned about Y by ry. 28 triangles. */
export function cbox(P: Piece, c: V3, w: number, h: number, d: number, sec: Section, o: { ch?: number; rx?: number; ry?: number; rz?: number; topW?: number; topD?: number } = {}) {
  const ch = Math.min(o.ch ?? Math.min(w, h, d) * 0.22, w * 0.45, d * 0.45, h * 0.9), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, "YXZ"));
  const ring = (y: number, hw: number, hd: number, k: number) => [[-hw + k, -hd], [hw - k, -hd], [hw, -hd + k], [hw, hd - k], [hw - k, hd], [-hw + k, hd], [-hw, hd - k], [-hw, -hd + k]]
    .map(([x, z]) => v(x, y, z).applyQuaternion(q).add(c));
  const tw = (w / 2) * (o.topW ?? 1), td = (d / 2) * (o.topD ?? 1);
  // The top's inset never crosses its middle on a thin plate.
  const inset = Math.min(ch, tw * 0.6, td * 0.6), k = Math.min(ch * 0.5, (tw - inset) * 0.8, (td - inset) * 0.8);
  prim(P, [ring(-h / 2, w / 2, d / 2, ch), ring(h / 2 - ch, w / 2 + (tw - w / 2) * (1 - ch / h), d / 2 + (td - d / 2) * (1 - ch / h), ch), ring(h / 2, tw - inset, td - inset, k)], sec);
}

/** Build something on both sides (x mirrored by the side's sign). */
export function mirrored(build: (side: 1 | -1) => void) { build(1); build(-1); }

/** Divide a leg piece's y by its nominal length, so the drawer can stretch it from joint to joint. */
export function perLength(g: THREE.BufferGeometry, len: number): THREE.BufferGeometry {
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), t = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    p.setY(i, p.getY(i) / len);
    t.set(n.getX(i), n.getY(i) * len, n.getZ(i)).normalize();
    n.setXYZ(i, t.x, t.y, t.z);
  }
  g.computeBoundingSphere();
  return g;
}
