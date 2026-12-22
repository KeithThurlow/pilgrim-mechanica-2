// The medium walkers' leg pieces (cutters and weapon quads), stretched from joint to joint by the drawer: x and z in
// × size, y 0..1 along the bone. -Z is the leg's outside (its top on the thigh).
import * as THREE from "three/webgpu";
import { Piece, bake, lathe, perLength, prim, v, type Section } from "../../look/modelKit";
import { ROBOT_PAINT } from "./paint";

/** Nominal bone lengths, × size (MID_SPEC's shares of the height at the default size and height). */
const THIGH = 0.545, SHIN = 0.784;

/** A tapered slab: stations [y, half width, z out, z in], chamfered along its outer edges. */
function slab(P: Piece, st: [number, number, number, number][], sec: Section, ch = 0.3) {
  prim(P, st.map(([y, w, a, b]) => [v(-w, y, b), v(w, y, b), v(w, y, a + (b - a) * ch), v(w * (1 - ch), y, a), v(-w * (1 - ch), y, a), v(-w, y, a + (b - a) * ch)]), sec);
}

export function midThigh(): THREE.BufferGeometry {
  const P = new Piece("mid-thigh"), L = THIGH, X = v(1, 0, 0);
  slab(P, [[0, 0.026, -0.03, 0.035], [L, 0.026, -0.028, 0.03]], "mechanical", 0.2);
  // Two plates over the top with a gap at the middle, a lighter one under.
  slab(P, [[0.055, 0.05, -0.07, -0.005], [0.075, 0.062, -0.085, 0.005], [L * 0.46, 0.06, -0.08, 0.005], [L * 0.49, 0.05, -0.068, 0]], "plating");
  slab(P, [[L * 0.53, 0.045, -0.062, 0], [L * 0.56, 0.054, -0.074, 0.005], [L * 0.84, 0.044, -0.062, 0.005], [L * 0.88, 0.034, -0.05, 0]], "plating");
  // The ram underneath, sleeve and rod.
  lathe(P, v(0, 0.05, 0.05), v(0, 1, -0.02), [[0, 0.02], [L * 0.42, 0.02]], "dark", { n: 4 });
  lathe(P, v(0, L * 0.45, 0.047), v(0, 1, -0.05), [[0, 0.012], [L * 0.42, 0.012]], "detail", { n: 3 });
  // Knee: a capped drum across the leg.
  lathe(P, v(-0.062, L, 0), X, [[0, 0.035], [0.014, 0.053], [0.11, 0.053], [0.124, 0.035]], "dark", { n: 7 });
  return perLength(bake(P, ROBOT_PAINT, { k: 0.5, grime: 0 }), L);
}

export function midShin(): THREE.BufferGeometry {
  const P = new Piece("mid-shin"), L = SHIN;
  slab(P, [[0, 0.024, -0.026, 0.026], [L * 0.7, 0.021, -0.022, 0.022], [L * 0.93, 0.015, -0.016, 0.016]], "mechanical", 0.2);
  // The flat shin plate, widest below the knee, with a slate chevron band low on it.
  slab(P, [[-0.035, 0.026, -0.075, -0.035], [0.03, 0.05, -0.078, -0.022], [L * 0.24, 0.056, -0.07, -0.018], [L * 0.54, 0.032, -0.054, -0.016], [L * 0.57, 0.024, -0.046, -0.016]], "plating");
  slab(P, [[L * 0.6, 0.027, -0.044, -0.01], [L * 0.66, 0.025, -0.041, -0.01]], "trim");
  slab(P, [[0.09, 0.03, 0.02, 0.044], [L * 0.4, 0.024, 0.018, 0.038]], "secondary", 0.1);
  // Foot: a small splayed pad.
  lathe(P, v(0, L * 0.9, 0), v(0, 1, 0), [[-L * 0.06, 0.026], [-L * 0.03, 0.026], [L * 0.09, 0.05], [L * 0.1, 0.04]], "dark", { n: 6, secs: ["secondary", "dark", "dark"] });
  return perLength(bake(P, ROBOT_PAINT, { k: 0.5, grime: 0.3, y0: L, y1: L * 0.6 }), L);
}
