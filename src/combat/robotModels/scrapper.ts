// The scrapper's body and leg pieces (× its size, origin at the body centre, +Z forward). Read from above it is an
// arrow: two swept nose plates over a visor, cutting jaws out in front, a segmented abdomen tapering away behind
// (Keith 2026-11-01: thorax and abdomen; it has a heading since the flocking, so the front must read).
import * as THREE from "three/webgpu";
import { Piece, bake, cbox, loftZ, octRing, perLength, prim, sweep, v, type Ring2 } from "../../look/modelKit";
import { HUB_R as R, HUB_H as H, S_SHIN, S_THIGH } from "../robotLegs";
import { ROBOT_PAINT } from "./paint";

export function scrapperBody(): THREE.BufferGeometry {
  const P = new Piece("scrapper");
  // Chassis: a dark block the hips hang on.
  cbox(P, v(0, -H * 0.12, 0.02), R * 1.3, H * 0.62, R * 1.5, "mechanical", { ch: 0.05, topW: 0.8 });
  // Nose: a plate either side of a dark spine, swept back like an arrowhead, sloping down to the front.
  for (const s of [1, -1]) {
    const st = (z: number, w: number, y0: number, h: number, x0 = 0.014) => ([[x0, y0], [x0, h], [w * 0.55, h - 0.012], [w, y0 + 0.02], [w * 0.92, y0]] as Ring2).map(([x, y]) => v(s * x, y, z));
    prim(P, [st(-0.09, 0.2, 0.0, 0.14), st(0.05, 0.19, 0.0, 0.145), st(0.2, 0.125, 0.012, 0.1), st(0.3, 0.06, 0.02, 0.055)], "plating");
  }
  cbox(P, v(0, 0.075, 0.03), 0.05, 0.12, 0.3, "dark", { ch: 0.012 });
  // Visor under the nose: the red eye glows across it (drawn apart).
  cbox(P, v(0, 0.005, 0.24), 0.2, 0.06, 0.12, "visor", { ch: 0.03 });
  // Jaws: two bent cutters reaching ahead.
  for (const s of [1, -1]) {
    sweep(P, [v(s * 0.1, -0.03, 0.16), v(s * 0.15, -0.045, 0.32), v(s * 0.05, -0.055, 0.46)], [[-0.022, -0.016], [0.022, -0.016], [0.022, 0.016], [-0.022, 0.016]], "mechanical", { scale: (i) => (i === 2 ? [0.3, 0.5] : [1.15 - i * 0.1, 1]) });
  }
  // Abdomen: two ringed white segments on a dark core, tipped up a little, narrowing to a vented tail.
  const seg = (z0: number, z1: number, r0: number, r1: number, y: number) => {
    const m = (z0 + z1) / 2, k = Math.max(r0, r1) * 1.06, o = (r: number) => octRing(r, r * 0.8, r * 0.42);
    loftZ(P, [[z1, o(r1), y], [m, o(k), y], [z0, o(r0), y]], "plating");
  };
  loftZ(P, [[-0.5, octRing(0.05, 0.045, 0.02), 0.045], [-0.1, octRing(0.115, 0.09, 0.04), 0.02]], "dark");
  seg(-0.13, -0.285, 0.145, 0.15, 0.03);
  seg(-0.315, -0.455, 0.135, 0.085, 0.045);
  // The slate band and a spine fin.
  cbox(P, v(0, 0.155, -0.21), 0.07, 0.03, 0.12, "trim", { ch: 0.01 });
  cbox(P, v(0, 0.14, -0.385), 0.05, 0.05, 0.1, "dark", { ch: 0.012, topD: 0.6 });
  // An aerial raked back off one shoulder.
  prim(P, [[v(0.12, 0.11, -0.08), v(0.132, 0.11, -0.08), v(0.126, 0.11, -0.068)], [v(0.15, 0.36, -0.22), v(0.153, 0.36, -0.22), v(0.1515, 0.36, -0.217)]], "dark");
  return bake(P, ROBOT_PAINT, { k: 0.5, y0: -0.12, y1: 0.02 });
}

/** The thigh, hip (y 0) to knee (y 1): a white blade over a dark rod, the knee's drum at its end. -Z is the leg's top. */
export function scrapperThigh(): THREE.BufferGeometry {
  const P = new Piece("scrapper-thigh"), L = S_THIGH;
  const b = (y: number, w: number, z0: number, z1: number) => [v(-w, y, z1), v(w, y, z1), v(w * 0.55, y, z0), v(-w * 0.55, y, z0)];
  prim(P, [b(0, 0.022, -0.02, 0.025), b(L, 0.022, -0.02, 0.025)], "mechanical");
  prim(P, [b(0.045, 0.03, -0.05, -0.005), b(L * 0.45, 0.048, -0.062, 0.008), b(L * 0.86, 0.036, -0.05, 0)], "plating");
  cbox(P, v(0, L, 0), 0.075, 0.075, 0.075, "dark", { ch: 0.022 });
  return perLength(bake(P, ROBOT_PAINT, { k: 0.3, grime: 0 }), L);
}

/** The shin, knee to a point on the sand: a dark spike with a flat pale guard down its outside (-Z). */
export function scrapperShin(): THREE.BufferGeometry {
  const P = new Piece("scrapper-shin"), L = S_SHIN;
  const b = (y: number, w: number, z0: number, z1: number) => [v(-w, y, z1), v(w, y, z1), v(w, y, z0), v(-w, y, z0)];
  prim(P, [b(0, 0.026, -0.025, 0.025), b(L * 0.62, 0.02, -0.03, 0.02), b(L, 0.004, -0.004, 0.004)], "mechanical");
  prim(P, [b(0.03, 0.03, -0.045, -0.02), b(L * 0.22, 0.042, -0.055, -0.02), b(L * 0.66, 0.016, -0.042, -0.02)], "secondary");
  return perLength(bake(P, ROBOT_PAINT, { k: 0.3, y0: L, y1: L * 0.5, grime: 0 }), L);
}
