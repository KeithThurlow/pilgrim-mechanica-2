// The crusher's model pieces (Keith 2026-11-01: a heavy quad, a crab feel, a mouth like a jet turbine that sucks things
// up): an industrial harvester in the robots' white armour. × the body's width (CRUSHER_FRAME's units), +Z forward.
// crusherBody.ts poses them: the hull, the maw's duct, its fan, inner teeth and hinged fangs, two pincers, four legs.
import * as THREE from "three/webgpu";
import { Piece, arcs, bake, cbox, lathe, louvres, mirrored, octRing, perLength, plate, prim, prism, shell, tube, v, type Ring2, type Section } from "../../look/modelKit";
import { CRUSHER_FRAME as F, CRUSHER_SPEC } from "../crusher";
import { ROBOT_PAINT } from "./paint";

const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1), TAU = Math.PI * 2, R = F.mawR;

/** One armour band arched across the back: stations [z, half width, height], the ends chamfered. */
function band(P: Piece, st: [number, number, number][], y: number, sec: Section) {
  const arch: Ring2 = [[-1, -0.25], [-0.97, 0.3], [-0.74, 0.76], [-0.3, 1], [0.3, 1], [0.74, 0.76], [0.97, 0.3], [1, -0.25], [0.8, -0.25], [-0.8, -0.25]];
  const ring = (z: number, w: number, h: number) => arch.map(([a, b]) => v(a * w, y + b * h, z));
  const [a, b] = [st[0], st[st.length - 1]], e = 0.014;
  prim(P, [ring(a[0], a[1] - e, a[2] - e), ...st.map(([z, w, h], i) => ring(i === 0 ? z + e : i === st.length - 1 ? z - e : z, w, h)), ring(b[0], b[1] - e, b[2] - e)], sec);
}

export function crusherHull(): THREE.BufferGeometry {
  const P = new Piece("crusher-hull");
  // Dark core: a wide, low drum, a belly block and the hopper under it.
  lathe(P, v(0, -0.02, -0.1), Y, [[-0.13, 0.22], [-0.1, 0.29], [0.05, 0.33], [0.14, 0.25]], "dark", { n: 22, squash: 1.36 });
  cbox(P, v(0, -0.18, -0.06), 0.56, 0.1, 0.52, "mechanical", { ch: 0.05 });
  // Carapace: four bands lapped like a crab's, a dark gap between each.
  band(P, [[-0.42, 0.27, 0.11], [-0.33, 0.37, 0.15], [-0.265, 0.41, 0.168]], 0.0, "plating");
  band(P, [[-0.245, 0.43, 0.185], [-0.15, 0.47, 0.205], [-0.06, 0.485, 0.212]], 0.0, "plating");
  band(P, [[-0.04, 0.485, 0.212], [0.06, 0.475, 0.205], [0.14, 0.45, 0.19]], 0.0, "plating");
  band(P, [[0.16, 0.435, 0.18], [0.22, 0.4, 0.165], [0.275, 0.35, 0.145]], 0.0, "plating");
  // A spine down the middle: hatches between slate rails.
  for (const [z, y, d, rx] of [[-0.155, 0.208, 0.14, 0.06], [0.05, 0.212, 0.14, -0.06]] as const) {
    cbox(P, v(0, y, z), 0.2, 0.026, d, "secondary", { ch: 0.012, rx: -rx });
    cbox(P, v(0, y + 0.016, z), 0.1, 0.02, d * 0.6, "mechanical", { ch: 0.008, rx: -rx });
  }
  mirrored((s) => {
    plate(P, v(s * 0.24, 0.198, 0.05), X, v(0, 0.08, -1), 0.05, 0.15, 0.006, "trim", { bevel: 0 });
    // Rear deck: a louvre bank each side of the spine.
    louvres(P, v(s * 0.12, 0.164, -0.34), X, v(0, -0.42, -1), 0.14, 0.09, 4, "mechanical");
    // Flank turbines: a white cylinder in three shells, a dark intake ahead and a nozzle behind.
    const c = (z: number) => v(s * 0.475, -0.015, z);
    lathe(P, c(-0.27), Z, [[-0.06, 0.045], [-0.06, 0.066], [0, 0.082], [0.42, 0.082], [0.45, 0.07], [0.45, 0.05], [0.4, 0.03]], "dark", { n: 14 });
    for (const [z0, l] of [[-0.255, 0.1], [-0.135, 0.13], [0.015, 0.13]] as const) lathe(P, c(z0), Z, [[0, 0.088], [0.012, 0.102], [l - 0.012, 0.102], [l, 0.088]], z0 > -0.2 && z0 < 0 ? "secondary" : "plating", { n: 14 });
    // Exhaust stacks, raked back.
    const e = v(s * 0.27, 0.12, -0.3), up = v(0, 0.86, -0.5);
    lathe(P, e, up, [[0, 0.045], [0.05, 0.05], [0.06, 0.036], [0.17, 0.036], [0.17, 0.026], [0.1, 0.022]], "dark", { n: 9 });
    shell(P, e.clone(), up, [[0.075, 0.046], [0.085, 0.052], [0.135, 0.052], [0.145, 0.046]], arcs(3, 0.35), "plating", { t: 0.012, seg: 0.6 });
    // Ducts from the maw's housing back over the shoulders into the turbines.
    tube(P, [v(s * 0.24, -0.02, 0.36), v(s * 0.4, 0.0, 0.33), v(s * 0.47, -0.01, 0.2)], 0.034, "mechanical", { n: 8, bend: 0.09 });
  });
  // Hips: a drum across each leg's root, white caps.
  for (const a of CRUSHER_SPEC.angles) {
    const s = Math.sin(a), c = Math.cos(a), h = v(s * CRUSHER_SPEC.hipR, -CRUSHER_SPEC.hipDrop, c * CRUSHER_SPEC.hipR), ax = v(c, 0, -s);
    prism(P, v(s * 0.2, -0.09, c * 0.2), h, octRing(0.085, 0.06, 0.02), "mechanical");
    lathe(P, h.clone().addScaledVector(ax, -0.095), ax, [[0, 0.06], [0.012, 0.085], [0.178, 0.085], [0.19, 0.06]], "dark", { n: 10 });
    for (const e of [-1, 1]) lathe(P, h.clone().addScaledVector(ax, e * 0.095), ax.clone().multiplyScalar(e), [[-0.03, 0.094], [0.006, 0.094], [0.02, 0.066]], "plating", { n: 10 });
  }
  // Brow: a hooded lamp bar over the maw (the red lamps are drawn apart).
  cbox(P, v(0, 0.24, 0.318), 0.4, 0.055, 0.045, "dark", { ch: 0.014, rx: -0.5 });
  cbox(P, v(0, 0.275, 0.305), 0.44, 0.022, 0.09, "plating", { ch: 0.01, rx: 0.22 });
  mirrored((s) => { cbox(P, v(s * 0.215, 0.2, 0.3), 0.035, 0.13, 0.08, "secondary", { ch: 0.01, rx: -0.4 }); });
  return bake(P, ROBOT_PAINT, { k: 1, y0: -0.25, y1: 0 });
}

/** The maw's housing, round the fan's axis (+Z out): an armoured cowl over a dark duct, a lip of alternating teeth. */
export function crusherCowl(): THREE.BufferGeometry {
  const P = new Piece("crusher-cowl");
  // The duct: open ended, so its inside wall shows down to the fan.
  lathe(P, v(0, 0, 0), Z, [[-0.13, R * 1.02], [-0.13, R * 1.22], [0.07, R * 1.22], [0.095, R * 1.12], [0.095, R * 1.04], [0.06, R * 0.99]], "mechanical", { n: 28, ring: true });
  shell(P, v(0, 0, 0), Z, [[-0.14, R * 1.2], [-0.12, R * 1.32], [0.02, R * 1.36], [0.05, R * 1.3], [0.055, R * 1.2]], arcs(8, 0.07, Math.PI / 8), "plating", { t: 0.035, seg: 0.27 });
  // Round the lip: slate and white blocks, the machine's own warning ring.
  arcs(16, 0.05).forEach((a, i) => shell(P, v(0, 0, 0), Z, [[0.058, R * 1.16], [0.062, R * 1.27], [0.09, R * 1.25], [0.1, R * 1.14]], [a], i % 2 ? "plating" : "trim", { t: 0.03, seg: 0.4 }));
  // Fang hinges.
  for (let k = 0; k < FANGS; k++) { const a = (k / FANGS) * TAU, c = v(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1, 0.1); cbox(P, c, 0.05, 0.03, 0.03, "dark", { ch: 0.008, rz: a - Math.PI / 2 }); }
  return bake(P, ROBOT_PAINT, { k: 1, grime: 0 });
}
export const FANGS = 8;

/** The fan: eight pitched blades round a spinner. */
export function crusherFan(): THREE.BufferGeometry {
  const P = new Piece("crusher-fan");
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU, o = v(Math.cos(a), Math.sin(a), 0), t = v(-Math.sin(a), Math.cos(a), 0);
    const sec = (r: number, w: number, pitch: number, lean: number) => {
      const c = o.clone().multiplyScalar(r).addScaledVector(t, lean), d = t.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(Z, Math.sin(pitch)), n = o.clone().cross(d);
      return [c.clone().addScaledVector(d, -w), c.clone().addScaledVector(n, 0.004), c.clone().addScaledVector(d, w), c.clone().addScaledVector(n, -0.004)];
    };
    prim(P, [sec(R * 0.2, 0.018, 0.95, 0), sec(R * 0.6, 0.026, 0.75, 0.008), sec(R * 0.96, 0.03, 0.55, 0.03)], "detail");
  }
  lathe(P, v(0, 0, -0.02), Z, [[0, 0.05], [0.03, 0.055], [0.07, 0.04], [0.1, 0.008]], "plating", { n: 12, secs: ["mechanical", "plating", "trim"] });
  return bake(P, ROBOT_PAINT, { k: 0.4, grime: 0, shade: 0.4 });
}

/** The inner ring of cutters, turning against the fan. */
export function crusherCutters(): THREE.BufferGeometry {
  const P = new Piece("crusher-cutters");
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU, o = v(Math.cos(a), Math.sin(a), 0), t = v(-Math.sin(a), Math.cos(a), 0);
    const at = (r: number, s: number, z: number) => o.clone().multiplyScalar(r).addScaledVector(t, s).add(v(0, 0, z));
    prim(P, [[at(R, -0.028, 0), at(R, 0.02, 0), at(R, 0.02, 0.02), at(R, -0.028, 0.02)], [at(R * 0.66, 0.02, 0.022), at(R * 0.68, 0.027, 0.022), at(R * 0.68, 0.027, 0.026), at(R * 0.66, 0.02, 0.026)]], "secondary");
  }
  return bake(P, ROBOT_PAINT, { k: 0.4, grime: 0, shade: 0.3 });
}

/** One fang: a hooked, armoured plate from its hinge (the origin) inward along -Y, curling out (+Z) at the tip. */
export function crusherFang(): THREE.BufferGeometry {
  const P = new Piece("crusher-fang");
  const st = (y: number, w: number, z: number, t: number) => [v(-w, y, z), v(w, y, z), v(w * 0.6, y, z + t), v(-w * 0.6, y, z + t)];
  prim(P, [st(0.012, 0.046, -0.012, 0.024), st(-0.03, 0.062, -0.012, 0.032), st(-0.085, 0.046, -0.008, 0.028), st(-0.105, 0.036, -0.004, 0.022)], "secondary");
  prim(P, [st(-0.095, 0.036, -0.004, 0.02), st(-0.15, 0.018, 0.006, 0.014), st(-0.185, 0.003, 0.022, 0.004)], "mechanical");
  return bake(P, ROBOT_PAINT, { k: 0.3, grime: 0 });
}

/** A pincer's upper arm from its shoulder (the origin) along +Z, 0.16 to the elbow. side mirrors it. */
export function crusherArm(side: number): THREE.BufferGeometry {
  const P = new Piece("crusher-arm");
  lathe(P, v(-0.06, 0, 0), X, [[0, 0.04], [0.012, 0.058], [0.108, 0.058], [0.12, 0.04]], "dark", { n: 10 });
  prism(P, v(0, 0, 0), v(0, 0, 0.165), octRing(0.03, 0.034, 0.01), "mechanical");
  prim(P, [[0.03, 0.036, 0.04], [0.045, 0.05, 0.054], [0.115, 0.046, 0.05], [0.13, 0.034, 0.038]].map(([z, w, h]) => octRing(w, h, w * 0.45).map(([x, y]) => v(x, y + 0.008, z))), "plating");
  lathe(P, v(side * 0.03, -0.05, 0.01), v(0, 0.12, 1), [[0, 0.016], [0.1, 0.016], [0.1, 0.009], [0.17, 0.009]], "dark", { n: 6 });
  return bake(P, ROBOT_PAINT, { k: 0.4, grime: 0 });
}

/** The forearm from the elbow (the origin) along +Z, 0.11 to the jaws' hinge. */
export function crusherForearm(): THREE.BufferGeometry {
  const P = new Piece("crusher-forearm");
  lathe(P, v(-0.052, 0, 0), X, [[0, 0.032], [0.01, 0.046], [0.094, 0.046], [0.104, 0.032]], "dark", { n: 9 });
  prim(P, [[0.025, 0.034, 0.03], [0.04, 0.05, 0.05], [0.1, 0.056, 0.058], [0.118, 0.044, 0.044]].map(([z, w, h]) => octRing(w, h, w * 0.4).map(([x, y]) => v(x, y, z))), "plating");
  plate(P, v(0, 0.056, 0.072), X, v(0, 0.08, -1), 0.05, 0.045, 0.01, "trim", { bevel: 0.003 });
  lathe(P, v(-0.05, 0, 0.12), X, [[0, 0.03], [0.1, 0.03]], "mechanical", { n: 8 });
  return bake(P, ROBOT_PAINT, { k: 0.4, grime: 0 });
}

/** A jaw from its hinge along +Z (up 1: the upper): a deep hooked plate with steel teeth on its inner edge. */
export function crusherJaw(up: number): THREE.BufferGeometry {
  const P = new Piece("crusher-jaw");
  const st = (z: number, y0: number, y1: number, w: number) => [v(-w, up * y0, z), v(w, up * y0, z), v(w * 0.7, up * y1, z), v(-w * 0.7, up * y1, z)];
  prim(P, [st(-0.005, 0.0, 0.034, 0.034), st(0.05, 0.012, 0.062, 0.036), st(0.12, 0.012, 0.055, 0.03), st(0.165, -0.002, 0.032, 0.02)], "plating");
  prim(P, [st(0.155, -0.002, 0.026, 0.016), st(0.205, -0.03, -0.012, 0.004)], "mechanical");
  for (const z of [0.07, 0.1, 0.13]) prim(P, [[v(-0.012, up * 0.016, z - 0.012), v(0.012, up * 0.016, z - 0.012), v(0.012, up * 0.016, z + 0.012), v(-0.012, up * 0.016, z + 0.012)], [v(-0.002, up * -0.01, z), v(0.002, up * -0.01, z), v(0.002, up * -0.01, z + 0.003), v(-0.002, up * -0.01, z + 0.003)]], "detail");
  return bake(P, ROBOT_PAINT, { k: 0.3, grime: 0 });
}

/** Nominal bone lengths, × width (CRUSHER_SPEC's shares of the height, at the default size and height). */
const THIGH = 0.507, SHIN = 0.56;
function slab(P: Piece, st: [y: number, halfW: number, out: number, inn: number][], sec: Section, ch = 0.35) {
  prim(P, st.map(([y, w, a, b]) => [v(-w, y, b), v(w, y, b), v(w, y, a + (b - a) * ch), v(w * (1 - ch), y, a), v(-w * (1 - ch), y, a), v(-w, y, a + (b - a) * ch)]), sec);
}

export function crusherThigh(): THREE.BufferGeometry {
  const P = new Piece("crusher-thigh"), L = THIGH;
  slab(P, [[0, 0.055, -0.05, 0.06], [L, 0.05, -0.05, 0.05]], "mechanical", 0.2);
  // Three lapped plates, thick over the top, and a pair of rams under.
  slab(P, [[0.075, 0.075, -0.105, 0.01], [0.09, 0.094, -0.124, 0.03], [0.2, 0.096, -0.122, 0.03], [0.215, 0.08, -0.105, 0.02]], "plating");
  slab(P, [[0.235, 0.078, -0.1, 0.02], [0.25, 0.092, -0.116, 0.03], [0.34, 0.086, -0.108, 0.03], [0.355, 0.07, -0.09, 0.02]], "plating");
  slab(P, [[0.375, 0.068, -0.086, 0.02], [0.39, 0.08, -0.1, 0.03], [0.44, 0.074, -0.092, 0.03], [0.455, 0.06, -0.078, 0.02]], "secondary");
  slab(P, [[0.27, 0.045, -0.124, -0.1], [0.32, 0.045, -0.12, -0.1]], "trim", 0.1);
  mirrored((s) => {
    lathe(P, v(s * 0.045, 0.08, 0.075), Y, [[0, 0.024], [0.2, 0.024]], "dark", { n: 6 });
    lathe(P, v(s * 0.045, 0.27, 0.075), v(0, 1, -0.06), [[0, 0.013], [0.2, 0.013]], "detail", { n: 5 });
  });
  lathe(P, v(-0.095, L, 0), X, [[0, 0.06], [0.014, 0.085], [0.176, 0.085], [0.19, 0.06]], "dark", { n: 11 });
  mirrored((s) => lathe(P, v(s * 0.095, L, 0), v(s, 0, 0), [[-0.02, 0.072], [0.012, 0.068], [0.02, 0.045]], "plating", { n: 10 }));
  return perLength(bake(P, ROBOT_PAINT, { k: 0.8, grime: 0 }), L);
}

/** Knee to the ground: a heavy greave, then a steel spike driven into the sand. */
export function crusherShin(): THREE.BufferGeometry {
  const P = new Piece("crusher-shin"), L = SHIN;
  slab(P, [[0, 0.045, -0.045, 0.05], [L * 0.62, 0.045, -0.045, 0.045]], "mechanical", 0.2);
  slab(P, [[-0.085, 0.045, -0.13, -0.07], [-0.03, 0.082, -0.15, -0.03], [0.1, 0.098, -0.13, 0.0], [0.12, 0.084, -0.114, 0.0]], "plating");
  slab(P, [[0.14, 0.082, -0.108, 0.02], [0.155, 0.096, -0.12, 0.035], [L * 0.54, 0.082, -0.098, 0.035], [L * 0.57, 0.066, -0.08, 0.02]], "plating");
  slab(P, [[0.03, 0.05, 0.03, 0.075], [0.05, 0.062, 0.03, 0.088], [L * 0.5, 0.05, 0.03, 0.074], [L * 0.53, 0.04, 0.03, 0.06]], "secondary", 0);
  // Collar and spike: faceted, three steps to a point.
  slab(P, [[L * 0.6, 0.06, -0.062, 0.062], [L * 0.63, 0.07, -0.072, 0.072], [L * 0.68, 0.064, -0.066, 0.066], [L * 0.7, 0.05, -0.052, 0.052]], "dark");
  lathe(P, v(0, L * 0.68, 0), Y, [[0, 0.05], [L * 0.16, 0.044], [L * 0.3, 0.026], [L * 0.37, 0.006]], "mechanical", { n: 7, secs: ["mechanical", "mechanical", "detail"] });
  return perLength(bake(P, ROBOT_PAINT, { k: 0.8, grime: 0.25, y0: L, y1: L * 0.5 }), L);
}
