// What the code-built vehicle models share (war rig, tank, party bus, every turret and wheel): the paint, a frame of
// the kind's own numbers, and a few solids on top of the modelling kit. Metres, +Z forward, origin at the sim's body
// centre. The look: docs/art-style.md (military parts, patched; no junk ornament).
import type * as THREE from "three/webgpu";
import { Piece, bake, cbox, octRing, prim, v, type Paint, type Section } from "../../look/modelKit";
import { carAxles, type CarValues } from "../car";

const shade = (hex: number, k: number, grey = 0) => {
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255], m = (c[0] + c[1] + c[2]) / 3;
  return c.reduce((o, x) => (o << 8) | Math.max(0, Math.min(255, Math.round((x + (m - x) * grey) * k))), 0);
};
/** A vehicle's paint from its own colour: second is a panel colour from another vehicle, light the lamps and stencils. */
export const rigPaint = (color: number, second = shade(color, 0.72, 0.35), light = 0xe6dcc0): Paint => ({
  plating: color, secondary: second, dark: 0x2b2825, mechanical: 0x4f4b46, detail: 0x7f7b73, trim: 0xc99720, visor: 0x14161a, lighting: light,
});

/** Where a kind's axles, deck and ends are, as its boxes had them. */
export function rigFrame(val: CarValues) {
  const axles = carAxles(val), hubY = val.wheelRadius - val.rideHeight;
  return { T: val.track, R: val.wheelRadius, hubY, ground: -val.rideHeight, axles, zF: axles[0].z, zR: axles[axles.length - 1].z };
}

export const finish = (P: Piece, paint: Paint, y0: number, y1: number): THREE.BufferGeometry => bake(P, paint, { k: 2.5, wear: 0.6, grime: 0.3, y0, y1 });

/** A side profile [z, y] carried across from x0 to x1, its two faces' edges cut back by bevel. */
export function across(P: Piece, prof: [number, number][], x0: number, x1: number, sec: Section, bevel = 0.05) {
  const cz = prof.reduce((s, p) => s + p[0], 0) / prof.length, cy = prof.reduce((s, p) => s + p[1], 0) / prof.length;
  const at = (x: number, b: number) => prof.map(([z, y]) => {
    const dz = z - cz, dy = y - cy, l = Math.hypot(dz, dy) || 1;
    return v(x, y - (dy / l) * b, z - (dz / l) * b);
  });
  const s = Math.sign(x1 - x0);
  prim(P, [at(x0, bevel), at(x0 + s * bevel, 0), at(x1 - s * bevel, 0), at(x1, bevel)], sec);
}

/** A flat panel standing on a side wall (normal +-X): centre, length along Z, height, thickness. */
export function sidePanel(P: Piece, s: 1 | -1, x: number, y: number, z: number, len: number, h: number, sec: Section, t = 0.05, lean = 0) {
  cbox(P, v(s * (x + t / 2), y, z), h, t, len, sec, { ch: Math.min(0.05, h * 0.2, len * 0.2), rz: s * (-Math.PI / 2 + lean) });
}

/** A round bar as an octagon from a to b. */
export function bar(P: Piece, a: [number, number, number], b: [number, number, number], r: number, sec: Section) {
  const A = v(...a), B = v(...b), w = B.clone().sub(A).normalize(), up = Math.abs(w.y) > 0.9 ? v(0, 0, 1) : v(0, 1, 0);
  const u = up.clone().cross(w).normalize(), t = w.clone().cross(u);
  const ring = octRing(r, r, r * 0.55);
  prim(P, [A, B].map((c) => ring.map(([x, y]) => c.clone().addScaledVector(u, x).addScaledVector(t, y))), sec);
}

/** A jerrycan standing at (x, y, z). */
export function jerrycan(P: Piece, x: number, y: number, z: number, sec: Section, ry = 0) {
  cbox(P, v(x, y + 0.2, z), 0.17, 0.4, 0.3, sec, { ch: 0.04, ry });
  cbox(P, v(x, y + 0.43, z), 0.05, 0.06, 0.18, "dark", { ch: 0.015, ry });
}

/** A mudguard: three plates over a wheel at (side, axle z). */
export function mudguard(P: Piece, s: 1 | -1, T: number, R: number, hubY: number, z: number, w: number, sec: Section) {
  const r = R + 0.16, x0 = s * (T / 2 - w / 2), x1 = s * (T / 2 + w / 2 + 0.05), t = 0.05;
  const a = [-1.15, -0.45, 0.45, 1.15].map((k) => [z + Math.sin(k) * (r + 0.1), hubY + Math.cos(k) * r] as [number, number]);
  across(P, [...a, ...a.map(([q, y]) => [q, y + t] as [number, number]).reverse()], x0, x1, sec, 0.015);
}
