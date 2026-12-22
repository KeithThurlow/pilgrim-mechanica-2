// The excavator, the big beam walker (Keith's tall-walker reference, 2026-11-01: a wide thorax disc high on four long
// legs, a slung abdomen): its body, leg pieces and foot. × its size, origin at the body centre, +Z forward. The
// reactor orb on the mast, the emitter's lens, the eye and the rim lamps are drawn apart (robotsDraw.ts).
import * as THREE from "three/webgpu";
import { Piece, arcs, bake, cbox, lathe, loftZ, louvres, mirrored, octRing, perLength, plate, prim, prism, shell, tube, v, type Section } from "../../look/modelKit";
import { BIG_BODY_H as H, BIG_SPEC } from "../robotLegs";
import { BIG_CORE_R as CR, BIG_CORE_Y as CY } from "../robotWeakPoints";
import { ROBOT_PAINT } from "./paint";

const X = v(1, 0, 0), Y = v(0, 1, 0);
const TAU = Math.PI * 2;

export function excavatorBody(): THREE.BufferGeometry {
  const P = new Piece("excavator");
  // ---- Thorax: a dark core with a lamp channel round its rim, armour in segments above and below it.
  lathe(P, v(0, 0, 0), Y, [[-0.12, 0.34], [-0.05, 0.54], [-0.028, 0.572], [0.018, 0.572], [0.04, 0.54], [0.1, 0.24]], "dark", { n: 28 });
  const top: [number, number][] = [[0.026, 0.575], [0.036, 0.585], [0.052, 0.565], [0.088, 0.42], [0.1, 0.33], [0.1, 0.29]];
  const under: [number, number][] = [[-0.115, 0.4], [-0.105, 0.44], [-0.056, 0.56], [-0.04, 0.582], [-0.03, 0.575]];
  // Six top plates (the front one split by the brow), every other one a shade down.
  arcs(6, 0.05).forEach((a, i) => { if (i) shell(P, v(0, 0, 0), Y, top, [a], i % 2 ? "plating" : "secondary", { t: 0.035, seg: 0.27 }); });
  shell(P, v(0, 0.004, 0.012), Y, top, [[-0.46, 0.46]], "plating", { t: 0.04, seg: 0.24 });
  shell(P, v(0, 0, 0), Y, under, arcs(8, 0.05, Math.PI / 8), "plating", { t: 0.03, seg: 0.4 });
  // Vents and markings set into the top plates.
  for (const a of [Math.PI / 3, -Math.PI / 3, Math.PI]) {
    const s = Math.sin(a), c = Math.cos(a), out = v(s, 0, c), side = v(c, 0, -s);
    louvres(P, v(s * 0.47, 0.081, c * 0.47), side, out.clone().multiplyScalar(-1).add(v(0, 0.24, 0)), 0.17, 0.07, 3, "mechanical");
  }
  mirrored((s) => plate(P, v(s * 0.13, 0.081, 0.485), X, v(0, 0.24, -1), 0.1, 0.035, 0.005, "trim", { bevel: 0 }));
  // Crown: a slate ring, a raised drum, hatches, and the reactor's mast and cradle.
  lathe(P, v(0, 0, -0.02), Y, [[0.09, 0.25], [0.118, 0.245], [0.124, 0.215]], "trim", { n: 20 });
  lathe(P, v(0, 0, -0.02), Y, [[0.11, 0.205], [0.135, 0.205], [0.155, 0.18], [0.16, 0.12]], "plating", { n: 16 });
  for (const a of [0.8, 2.3, -2.3, -0.8]) cbox(P, v(Math.sin(a) * 0.165, 0.155, Math.cos(a) * 0.165 - 0.02), 0.06, 0.03, 0.05, "mechanical", { ch: 0.012, ry: a });
  lathe(P, v(0, 0, 0), Y, [[0.15, 0.075], [0.18, 0.05], [CY - CR * 1.25, 0.035], [CY - CR * 1.0, 0.06], [CY - CR * 0.7, CR * 1.05], [CY - CR * 0.62, CR * 0.95]], "mechanical", { n: 10 });
  for (let j = 0; j < 3; j++) {
    // Three armoured claws cup the orb, open enough to hit it.
    const a = (j / 3) * TAU + Math.PI / 3, s = Math.sin(a), c = Math.cos(a), at = (r: number, y: number) => v(s * r, CY + y, c * r);
    prim(P, [[-0.72, 1.0], [-0.1, 1.24], [0.55, 1.08], [0.72, 0.9]].map(([y, r], i) => {
      const w = [0.03, 0.034, 0.024, 0.012][i], sd = v(c * w, 0, -s * w), i0 = at(CR * r, CR * y), o0 = at(CR * r + 0.022, CR * y);
      return [i0.clone().sub(sd), i0.clone().add(sd), o0.clone().add(sd), o0.clone().sub(sd)];
    }), "plating");
  }
  // ---- Sensor head: a wedge out the front under a brow, a glass slit across it.
  loftZ(P, [[0.5, octRing(0.15, 0.075, 0.03), 0.0], [0.62, octRing(0.14, 0.07, 0.03), 0.0], [0.69, octRing(0.115, 0.045, 0.025), -0.012]], "plating");
  cbox(P, v(0, 0.012, 0.672), 0.235, 0.045, 0.075, "visor", { ch: 0.016 });
  cbox(P, v(0, 0.05, 0.64), 0.27, 0.022, 0.16, "secondary", { ch: 0.01, rx: 0.07 });
  mirrored((s) => { cbox(P, v(s * 0.165, -0.005, 0.6), 0.045, 0.07, 0.1, "mechanical", { ch: 0.014 }); });
  prism(P, v(0, -0.06, 0.52), v(0, -0.07, 0.66), octRing(0.07, 0.022, 0.01), "mechanical");
  // ---- Undercarriage: a dark block, a collar, and a capped housing over each hip.
  cbox(P, v(0, -0.16, 0), 0.5, 0.12, 0.5, "mechanical", { ch: 0.13 });
  for (const a of BIG_SPEC.angles) {
    const s = Math.sin(a), c = Math.cos(a), at = (r: number, y: number) => v(s * r, y, c * r);
    prism(P, at(0.18, -0.13), at(BIG_SPEC.hipR, -BIG_SPEC.hipDrop - 0.01), octRing(0.075, 0.055, 0.02), "mechanical");
    // The hip's drum lies across the leg, white caps on its ends.
    const ax = v(c, 0, -s), h = at(BIG_SPEC.hipR, -BIG_SPEC.hipDrop);
    lathe(P, h.clone().addScaledVector(ax, -0.1), ax, [[0, 0.05], [0.012, 0.075], [0.188, 0.075], [0.2, 0.05]], "dark", { n: 10 });
    for (const e of [-1, 1]) lathe(P, h.clone().addScaledVector(ax, e * 0.1), ax.clone().multiplyScalar(e), [[-0.03, 0.084], [0.005, 0.084], [0.018, 0.06]], "plating", { n: 10 });
  }
  // The emitter: a hooded collar under the front (the lens glows at y -0.23).
  lathe(P, v(0, 0, 0.2), v(0, -1, 0), [[0.15, 0.15], [0.19, 0.15], [0.236, 0.135], [0.236, 0.105], [0.222, 0.1]], "mechanical", { n: 14 });
  shell(P, v(0, 0, 0.2), v(0, -1, 0), [[0.16, 0.165], [0.21, 0.165], [0.245, 0.15]], [[0.35, Math.PI - 0.35], [Math.PI + 0.35, TAU - 0.35]], "plating", { t: 0.02, seg: 0.5, hollow: true });
  // ---- Abdomen: slung behind and below, tail down: three white ribs over a dark tank, a finned vent at the tail.
  const C = v(0, -H * 0.85, -0.48), ax = v(0, -Math.sin(0.55), -Math.cos(0.55)), at = (d: number) => C.clone().addScaledVector(ax, d);
  prism(P, v(0, -0.13, -0.18), at(-0.3), octRing(0.1, 0.07, 0.025), "mechanical");
  lathe(P, at(-0.4), ax, [[0, 0.1], [0.06, 0.19], [0.2, 0.235], [0.55, 0.225], [0.72, 0.15], [0.78, 0.11]], "dark", { n: 16 });
  const ribs: [number, [number, number][]][] = [
    [-0.35, [[0, 0.19], [0.02, 0.215], [0.13, 0.268], [0.15, 0.262]]],
    [-0.17, [[0, 0.265], [0.02, 0.278], [0.19, 0.278], [0.21, 0.265]]],
    [0.07, [[0, 0.262], [0.02, 0.27], [0.17, 0.225], [0.2, 0.19]]],
  ];
  // Each rib is two side plates, open along the back (a dark spine) and the belly (where the hoses hang).
  for (const [d, prof] of ribs) shell(P, at(d), ax, prof, [[Math.PI / 2 + 0.24, Math.PI * 1.5 - 0.3], [-Math.PI / 2 + 0.3, Math.PI / 2 - 0.24]], "plating", { t: 0.035, seg: 0.42, up: v(0, 1, 0) });
  const back = v(0, Math.cos(0.55), -Math.sin(0.55));
  for (const d of [-0.27, -0.06, 0.15]) {
    const c = at(d).addScaledVector(back, d > 0.1 ? 0.235 : d < -0.2 ? 0.225 : 0.255);
    plate(P, c, X, ax.clone().multiplyScalar(-1), 0.075, 0.12, 0.022, "mechanical", { bevel: 0.01 });
  }
  lathe(P, at(0.36), ax, [[0, 0.13], [0.03, 0.13], [0.05, 0.1], [0.05, 0.07], [0.02, 0.06]], "secondary", { n: 12 });
  // Conduits from the thorax into the abdomen, one each side; an aerial.
  mirrored((s) => tube(P, [v(s * 0.2, -0.1, -0.3), v(s * 0.24, -0.12, -0.46), at(-0.22).add(v(s * 0.2, 0.06, 0))], 0.024, "dark", { n: 6, bend: 0.08 }));
  tube(P, [v(-0.17, 0.1, -0.2), v(-0.2, 0.46, -0.27)], 0.008, "dark", { n: 4, rEnd: 0.003 });
  return bake(P, ROBOT_PAINT, { k: 1, y0: -0.6, y1: -0.1, grime: 0.1 });
}

/** Nominal bone lengths, × size (BIG_SPEC's shares of the height at the default size and height). */
const THIGH = 0.825, SHIN = 3.56;
function slab(P: Piece, st: [y: number, halfW: number, out: number, inn: number][], sec: Section, ch = 0.32) {
  prim(P, st.map(([y, w, a, b]) => [v(-w, y, b), v(w, y, b), v(w, y, a + (b - a) * ch), v(w * (1 - ch), y, a), v(-w * (1 - ch), y, a), v(-w, y, a + (b - a) * ch)]), sec);
}

/** Hip (y 0) to knee (y 1), x and z in × size; -Z is its top. */
export function excavatorThigh(): THREE.BufferGeometry {
  const P = new Piece("excavator-thigh"), L = THIGH;
  slab(P, [[0, 0.05, -0.045, 0.05], [L, 0.045, -0.045, 0.045]], "mechanical", 0.2);
  slab(P, [[0.09, 0.07, -0.1, 0], [0.115, 0.088, -0.12, 0.02], [L * 0.52, 0.084, -0.112, 0.02], [L * 0.55, 0.07, -0.095, 0.01]], "plating");
  slab(P, [[L * 0.585, 0.066, -0.09, 0.01], [L * 0.61, 0.08, -0.106, 0.02], [L * 0.86, 0.072, -0.092, 0.02], [L * 0.89, 0.056, -0.076, 0.01]], "plating");
  slab(P, [[L * 0.3, 0.045, -0.128, -0.1], [L * 0.42, 0.045, -0.125, -0.1]], "trim", 0.1);
  mirrored((s) => {
    lathe(P, v(s * 0.05, 0.1, 0.07), v(0, 1, 0), [[0, 0.024], [0.3, 0.024]], "dark", { n: 6 });
    lathe(P, v(s * 0.05, 0.4, 0.07), v(0, 1, -0.05), [[0, 0.013], [0.32, 0.013]], "detail", { n: 5 });
  });
  // Knee drum across the leg, white caps.
  lathe(P, v(-0.1, L, 0), X, [[0, 0.06], [0.015, 0.085], [0.185, 0.085], [0.2, 0.06]], "dark", { n: 10 });
  mirrored((s) => lathe(P, v(s * 0.1, L, 0), v(s, 0, 0), [[-0.02, 0.07], [0.012, 0.066], [0.02, 0.045]], "secondary", { n: 9 }));
  return perLength(bake(P, ROBOT_PAINT, { k: 0.8, grime: 0 }), L);
}

/** Knee (y 0) to ankle (y 1): a long greave down the upper half, then twin struts through two collars. */
export function excavatorShin(): THREE.BufferGeometry {
  const P = new Piece("excavator-shin"), L = SHIN;
  // Struts, the length of the shin, closing toward the ankle.
  mirrored((s) => prim(P, [[0.02, 0.034, 0.024], [L * 0.6, 0.034, 0.022], [L * 0.96, 0.018, 0.02]].map(([y, x, r]) => [v(s * x - r, y, -r), v(s * x + r, y, -r), v(s * x + r, y, r), v(s * x - r, y, r)]), "mechanical"));
  // Knee cowl and greave: three overlapping plates, flat-faced, widest at the calf.
  slab(P, [[-0.1, 0.045, -0.13, -0.07], [-0.02, 0.085, -0.15, -0.03], [0.24, 0.092, -0.13, -0.01], [0.27, 0.078, -0.115, -0.01]], "plating");
  slab(P, [[0.31, 0.078, -0.1, 0.02], [0.35, 0.095, -0.115, 0.03], [L * 0.27, 0.1, -0.105, 0.035], [L * 0.29, 0.086, -0.09, 0.02]], "plating");
  slab(P, [[L * 0.305, 0.08, -0.086, 0.02], [L * 0.32, 0.09, -0.096, 0.03], [L * 0.47, 0.062, -0.07, 0.025], [L * 0.49, 0.048, -0.055, 0.015]], "plating");
  slab(P, [[L * 0.38, 0.05, -0.1, -0.07], [L * 0.425, 0.046, -0.094, -0.06]], "trim", 0.1);
  // Calf ram behind, and a conduit down the side.
  lathe(P, v(0, 0.12, 0.075), v(0, 1, -0.02), [[0, 0.03], [0.62, 0.03]], "dark", { n: 7 });
  lathe(P, v(0, 0.72, 0.063), v(0, 1, -0.02), [[0, 0.016], [0.75, 0.016]], "detail", { n: 5 });
  tube(P, [v(0.105, 0.2, 0.02), v(0.112, L * 0.24, 0.02), v(0.05, L * 0.52, 0.03), v(0.03, L * 0.66, 0.03)], 0.013, "dark", { n: 4, bend: 0.1 });
  // Collars on the struts, the upper dark, the lower white with a band.
  slab(P, [[L * 0.53, 0.068, -0.045, 0.045], [L * 0.555, 0.068, -0.045, 0.045]], "dark");
  slab(P, [[L * 0.72, 0.05, -0.04, 0.036], [L * 0.73, 0.06, -0.05, 0.044], [L * 0.775, 0.056, -0.047, 0.041], [L * 0.785, 0.044, -0.036, 0.032]], "plating");
  // Ankle.
  slab(P, [[L * 0.925, 0.036, -0.036, 0.036], [L * 0.94, 0.05, -0.05, 0.05], [L * 0.99, 0.058, -0.058, 0.058], [L, 0.045, -0.045, 0.045]], "dark");
  return perLength(bake(P, ROBOT_PAINT, { k: 1, grime: 0.25, y0: L, y1: L * 0.65 }), L);
}

/** The foot (× its height): pivot at the shin's end, down to the sand at y -1: an ankle boss over three splayed claws. */
export function excavatorFoot(): THREE.BufferGeometry {
  const P = new Piece("excavator-foot");
  lathe(P, v(0, -1, 0), Y, [[0.12, 0.42], [0.3, 0.44], [0.62, 0.3], [0.95, 0.24], [1.05, 0.16]], "mechanical", { n: 9 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU, s = Math.sin(a), c = Math.cos(a);
    const st = (r: number, y0: number, y1: number, w: number) => [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(([x, y]) => v(s * r + c * x, y, c * r - s * x));
    prim(P, [st(0.18, -0.85, -0.42, 0.17), st(0.55, -0.98, -0.6, 0.17), st(0.95, -1, -0.93, 0.08)], "dark");
    prim(P, [st(0.24, -0.45, -0.32, 0.13), st(0.56, -0.64, -0.5, 0.14), st(0.74, -0.8, -0.72, 0.09)], "plating");
  }
  return bake(P, ROBOT_PAINT, { k: 1, grime: 0.3, y0: -1, y1: -0.4 });
}
