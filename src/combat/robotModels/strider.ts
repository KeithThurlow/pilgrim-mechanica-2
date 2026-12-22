// The strider's model pieces (Keith 2026-11-01: wiry, a wide disc head on long thin legs, white cylindrical plate, the
// mechanics dark and squarish), in the sim's own metres (STRIDER_FRAME; the body scales the root). striderBody.ts
// poses them: the pelvis, the spine with its shoulders, the disc, two arms with hinged claws, two legs. +Z forward.
import * as THREE from "three/webgpu";
import { Piece, arcs, bake, cbox, lathe, louvres, mirrored, octRing, perLength, plate, prim, prism, shell, tube, v, type Section } from "../../look/modelKit";
import { STRIDER_FRAME as F } from "../strider";
import { ROBOT_PAINT } from "./paint";

const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1), TAU = Math.PI * 2;
const R = F.headR;

export function striderPelvis(): THREE.BufferGeometry {
  const P = new Piece("strider-pelvis");
  cbox(P, v(0, 0, 0), 0.62, 0.34, 0.44, "mechanical", { ch: 0.1 });
  // A white saddle plate over it, a tail block with a vent, and a capped drum over each hip.
  prim(P, [[-0.26, 0.2], [-0.2, 0.25], [0.2, 0.25], [0.26, 0.2]].map(([z, w]) => octRing(w, 0.09, 0.05).map(([x, y]) => v(x, y + 0.16, z))), "plating");
  cbox(P, v(0, 0.03, -0.29), 0.3, 0.2, 0.16, "dark", { ch: 0.04 });
  louvres(P, v(0, 0.03, -0.372), v(-1, 0, 0), Y, 0.22, 0.13, 3, "mechanical");
  cbox(P, v(0, -0.02, 0.25), 0.26, 0.16, 0.1, "secondary", { ch: 0.03 });
  mirrored((s) => {
    lathe(P, v(s * 0.3, 0.02, 0), v(s, 0, 0), [[0, 0.17], [0.05, 0.2], [0.24, 0.2], [0.28, 0.16]], "dark", { n: 14 });
    lathe(P, v(s * 0.53, 0.02, 0), v(s, 0, 0), [[0, 0.215], [0.03, 0.225], [0.1, 0.2], [0.13, 0.12]], "plating", { n: 14, secs: ["plating", "plating", "secondary"] });
    shell(P, v(s * 0.33, 0.02, 0), X.clone().multiplyScalar(s), [[0, 0.215], [0.015, 0.235], [0.155, 0.235], [0.17, 0.215]], [[-0.4, 2.2]], "plating", { t: 0.03, seg: 0.45, up: Y });
  });
  return bake(P, ROBOT_PAINT, { k: 1.2, y0: -0.2, y1: 0 });
}

/** The spine from the hips to under the disc, and the shoulders' housings out at the disc's rim. */
export function striderSpine(): THREE.BufferGeometry {
  const P = new Piece("strider-spine");
  const top = F.head - 0.12;
  // A dark column with vertebrae, two thin rams either side.
  prism(P, v(0, 0.1, -0.02), v(0, top, 0), octRing(0.075, 0.075, 0.025), "dark", Z);
  for (let k = 0; k < 5; k++) { const y = 0.36 + k * 0.105; cbox(P, v(0, y, -0.05), 0.21 - k * 0.008, 0.06, 0.2, k === 2 ? "secondary" : "mechanical", { ch: 0.022 }); }
  mirrored((s) => {
    lathe(P, v(s * 0.17, 0.14, 0.03), v(-s * 0.06, 1, 0), [[0, 0.03], [0.4, 0.03], [0.4, 0.016], [0.74, 0.016]], "detail", { n: 6, secs: ["dark", "dark", "detail"] });
  });
  // The abdomen: a segmented white ring round its foot.
  shell(P, v(0, F.waist - 0.06, 0), Y, [[0, 0.21], [0.025, 0.245], [0.12, 0.235], [0.15, 0.19]], arcs(5, 0.16), "plating", { t: 0.045, seg: 0.4 });
  lathe(P, v(0, F.waist - 0.07, 0), Y, [[0, 0.13], [0.03, 0.19], [0.12, 0.18], [0.17, 0.1]], "dark", { n: 12 });
  // The neck's collar.
  lathe(P, v(0, F.head - 0.24, 0), Y, [[0, 0.1], [0.04, 0.19], [0.1, 0.21], [0.13, 0.16]], "mechanical", { n: 14 });
  // Shoulders on the rim: a bracket in, a boxed housing, a white pauldron lapped over it.
  mirrored((s) => {
    const c = v(s * F.shoulderX, F.shoulderY, 0);
    prism(P, v(s * (R - 0.16), F.shoulderY - 0.02, 0), v(s * (F.shoulderX - 0.02), F.shoulderY, 0), octRing(0.15, 0.06, 0.025), "dark");
    lathe(P, c.clone().add(v(-s * 0.11, 0, 0)), v(s, 0, 0), [[0, 0.12], [0.02, 0.16], [0.2, 0.16], [0.23, 0.12]], "mechanical", { n: 12 });
    shell(P, c.clone().add(v(-s * 0.1, 0, 0)), v(1, 0, 0).multiplyScalar(s), [[0, 0.185], [0.02, 0.21], [0.2, 0.21], [0.24, 0.175]], [[-0.35, Math.PI + 0.35]], "plating", { t: 0.035, seg: 0.42, up: Y });
    lathe(P, c.clone().add(v(s * 0.12, 0, 0)), v(s, 0, 0), [[0, 0.105], [0.03, 0.095], [0.045, 0.06]], "trim", { n: 10 });
  });
  return bake(P, ROBOT_PAINT, { k: 1.2, grime: 0 });
}

/** The disc about its own middle: a saucer in white segments over a dark rim channel (the red eye runs round it), a
 * smaller disc under it with the emitter's hood at its front. */
export function striderDisc(): THREE.BufferGeometry {
  const P = new Piece("strider-disc");
  lathe(P, v(0, 0, 0), Y, [[-0.11, R * 0.5], [-0.045, R * 0.95], [-0.03, R * 0.99], [0.03, R * 0.99], [0.05, R * 0.94], [0.12, R * 0.4]], "dark", { n: 36 });
  // The top: eight long plates and an inner ring of four, a shade apart.
  arcs(8, 0.055, Math.PI / 8).forEach((a) => shell(P, v(0, 0, 0), Y, [[0.036, R * 1.0], [0.052, R * 1.015], [0.075, R * 0.96], [0.125, R * 0.63], [0.135, R * 0.6]], [a], "plating", { t: 0.05, seg: 0.27 }));
  arcs(4, 0.09).forEach((a, i) => shell(P, v(0, 0, 0), Y, [[0.12, R * 0.565], [0.135, R * 0.56], [0.17, R * 0.38], [0.178, R * 0.34]], [a], i % 2 ? "plating" : "secondary", { t: 0.04, seg: 0.4 }));
  lathe(P, v(0, 0.14, 0), Y, [[0, R * 0.31], [0.05, R * 0.3], [0.062, R * 0.26]], "trim", { n: 20 });
  lathe(P, v(0, 0.17, 0), Y, [[0, R * 0.24], [0.045, R * 0.23], [0.075, R * 0.16], [0.08, R * 0.08]], "plating", { n: 16 });
  // Vents in every other outer plate, hatches in the rest.
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + Math.PI / 8, s = Math.sin(a), c = Math.cos(a), at = v(s * R * 0.8, 0.103, c * R * 0.8), side = v(c, 0, -s), inn = v(-s, 0.14, -c);
    if (k % 2) louvres(P, at, side, inn, 0.22, 0.13, 4, "mechanical");
    else plate(P, at, side, inn, 0.16, 0.16, 0.012, "secondary", { bevel: 0.006 });
  }
  // Under: a ring of plates, then the smaller disc.
  shell(P, v(0, 0, 0), Y, [[-0.12, R * 0.62], [-0.108, R * 0.66], [-0.06, R * 0.93], [-0.045, R * 0.985], [-0.034, R * 0.99]], arcs(8, 0.07), "secondary", { t: 0.04, seg: 0.4 });
  lathe(P, v(0, 0, 0), Y, [[-0.23, R * 0.3], [-0.2, R * 0.42], [-0.15, R * 0.45], [-0.1, R * 0.42]], "mechanical", { n: 20 });
  shell(P, v(0, 0, 0), Y, [[-0.215, R * 0.42], [-0.2, R * 0.47], [-0.15, R * 0.495], [-0.135, R * 0.47]], arcs(4, 0.3, Math.PI / 4), "plating", { t: 0.035, seg: 0.4 });
  // The emitter's hood: a dark collar in a white horseshoe, open to the front.
  const e = v(0, F.emitY - F.head, F.emitZ);
  prism(P, v(0, -0.13, 0.42), v(0, e.y + 0.05, F.emitZ), octRing(0.12, 0.05, 0.02), "mechanical");
  lathe(P, e, v(0, -1, 0), [[-0.1, 0.13], [0.0, 0.14], [0.02, 0.125], [0.02, 0.1], [-0.02, 0.095]], "dark", { n: 14 });
  shell(P, e, Y, [[-0.03, 0.155], [-0.015, 0.175], [0.08, 0.165], [0.1, 0.14]], [[0.7, TAU - 0.7]], "plating", { t: 0.03, seg: 0.45, hollow: true });
  // Aerials raked off the back.
  mirrored((s) => tube(P, [v(s * 0.3, 0.13, -0.75), v(s * 0.36, 0.13 + (s > 0 ? 0.75 : 0.45), -1.05)], 0.014, "dark", { n: 4, rEnd: 0.005 }));
  return bake(P, ROBOT_PAINT, { k: 1.5, grime: 0 });
}

/** A tapered plate round a bone hanging along -Y: stations [y, half width, front z, back z]. */
function slab(P: Piece, st: [number, number, number, number][], sec: Section, ch = 0.32) {
  prim(P, st.map(([y, w, a, b]) => [v(-w, y, b), v(w, y, b), v(w, y, a + (b - a) * ch), v(w * (1 - ch), y, a), v(-w * (1 - ch), y, a), v(-w, y, a + (b - a) * ch)]), sec);
}

/** The upper arm, shoulder (the origin) down to the elbow. */
export function striderUpperArm(side: number): THREE.BufferGeometry {
  const P = new Piece("strider-upper-arm"), L = F.upperArm;
  prism(P, v(0, 0, 0), v(0, -L, 0), octRing(0.045, 0.05, 0.015), "mechanical", Z);
  slab(P, [[-0.17, 0.08, 0.1, -0.09], [-0.21, 0.115, 0.13, -0.12], [-0.72, 0.105, 0.12, -0.105], [-0.76, 0.08, 0.095, -0.08]], "plating");
  slab(P, [[-0.81, 0.075, 0.09, -0.08], [-0.85, 0.095, 0.11, -0.095], [-1.32, 0.075, 0.09, -0.07], [-1.36, 0.055, 0.07, -0.05]], "plating");
  slab(P, [[-0.36, 0.05, 0.138, 0.1], [-0.52, 0.05, 0.135, 0.1]], "trim", 0.1);
  lathe(P, v(-side * 0.075, -0.95, -0.02), v(0, -1, 0), [[0, 0.028], [0.35, 0.028], [0.35, 0.015], [0.8, 0.015]], "detail", { n: 6, secs: ["dark", "dark", "detail"] });
  lathe(P, v(-0.11, -L, 0), X, [[0, 0.07], [0.02, 0.1], [0.2, 0.1], [0.22, 0.07]], "dark", { n: 10 });
  mirrored((s) => lathe(P, v(s * 0.1, -L, 0), v(s, 0, 0), [[0, 0.085], [0.025, 0.08], [0.035, 0.05]], "secondary", { n: 10 }));
  return bake(P, ROBOT_PAINT, { k: 0.9, grime: 0 });
}

/** The forearm from the elbow (the origin): a long gauntlet, the blade down its outside past the wrist. */
export function striderForearm(side: number): THREE.BufferGeometry {
  const P = new Piece("strider-forearm"), L = F.foreArm;
  prism(P, v(0, 0, 0), v(0, -L, 0), octRing(0.045, 0.045, 0.015), "mechanical", Z);
  slab(P, [[-0.1, 0.07, 0.09, -0.08], [-0.15, 0.11, 0.125, -0.115], [-0.65, 0.115, 0.13, -0.12], [-0.7, 0.09, 0.105, -0.095]], "plating");
  slab(P, [[-0.74, 0.085, 0.1, -0.09], [-0.78, 0.105, 0.12, -0.105], [-1.46, 0.08, 0.095, -0.08], [-1.52, 0.06, 0.075, -0.06]], "plating");
  // The blade: a clamped spine, a steel edge, tapering past the claws.
  const x = side * 0.145, bl = (y: number, z0: number, z1: number, t: number) => [v(x - t, y, z0), v(x + t, y, z0), v(x + t * 0.15, y, z1), v(x - t * 0.15, y, z1)];
  prim(P, [bl(-0.42, -0.08, 0.02, 0.02), bl(-0.62, -0.1, 0.1, 0.024), bl(-1.75, -0.09, 0.13, 0.02), bl(-2.2, -0.05, 0.0, 0.006)], "dark");
  prim(P, [bl(-0.66, 0.085, 0.15, 0.012), bl(-1.74, 0.105, 0.17, 0.011), bl(-2.24, -0.02, 0.01, 0.003)], "detail");
  for (const y of [-0.55, -1.0, -1.4]) cbox(P, v(side * 0.12, y, -0.01), 0.1, 0.07, 0.14, "mechanical", { ch: 0.02 });
  // Wrist: a boxed cuff with a slot for the cutter lamp.
  cbox(P, v(0, -L + 0.02, 0), 0.22, 0.2, 0.22, "dark", { ch: 0.05 });
  cbox(P, v(0, -L + 0.12, 0), 0.25, 0.05, 0.25, "plating", { ch: 0.05 });
  return bake(P, ROBOT_PAINT, { k: 0.9, grime: 0 });
}

/** One claw from its hinge (the origin) down -Y: a boxed finger and a long hooked tip. */
export function striderClaw(): THREE.BufferGeometry {
  const P = new Piece("strider-claw");
  const st = (y: number, z: number, w: number, d: number) => [v(-w, y, z - d), v(w, y, z - d), v(w, y, z + d), v(-w, y, z + d)];
  cbox(P, v(0, 0, 0), 0.075, 0.075, 0.075, "dark", { ch: 0.02 });
  prim(P, [st(-0.02, 0, 0.024, 0.026), st(-0.4, 0.03, 0.02, 0.022)], "mechanical");
  prim(P, [st(-0.07, 0.035, 0.026, 0.012), st(-0.1, 0.045, 0.034, 0.018), st(-0.34, 0.062, 0.028, 0.016), st(-0.38, 0.055, 0.018, 0.01)], "plating");
  prim(P, [st(-0.38, 0.03, 0.026, 0.034), st(-0.5, 0.025, 0.022, 0.03), st(-0.62, -0.04, 0.014, 0.02), st(-0.7, -0.12, 0.003, 0.004)], "detail");
  return bake(P, ROBOT_PAINT, { k: 0.5, grime: 0 });
}

/** Nominal bone lengths (striderWalker). Leg pieces run y 0..1 along the bone, -Z the front. */
const FEMUR = 1.9, SHIN = 1.75, CANNON = 1.12;

export function striderThigh(): THREE.BufferGeometry {
  const P = new Piece("strider-thigh"), L = FEMUR;
  mirrored((s) => prism(P, v(s * 0.04, 0, 0), v(s * 0.04, L, 0), octRing(0.028, 0.045, 0.012), "mechanical", Z));
  slab(P, [[0.16, 0.1, -0.13, 0.1], [0.22, 0.145, -0.17, 0.14], [0.8, 0.135, -0.155, 0.125], [0.85, 0.1, -0.12, 0.09]], "plating");
  slab(P, [[0.91, 0.095, -0.115, 0.08], [0.96, 0.125, -0.145, 0.11], [1.42, 0.095, -0.115, 0.08], [1.48, 0.07, -0.085, 0.06]], "plating");
  slab(P, [[0.42, 0.06, -0.182, -0.14], [0.62, 0.06, -0.178, -0.14]], "trim", 0.1);
  lathe(P, v(0, 1.0, 0.13), v(0, 1, -0.02), [[0, 0.035], [0.4, 0.035], [0.4, 0.018], [0.8, 0.018]], "detail", { n: 6, secs: ["dark", "dark", "detail"] });
  // Knee: a drum across, white caps, and a cable bundle looped round the outside.
  lathe(P, v(-0.14, L, 0), X, [[0, 0.09], [0.02, 0.125], [0.26, 0.125], [0.28, 0.09]], "dark", { n: 12 });
  mirrored((s) => lathe(P, v(s * 0.13, L, 0), v(s, 0, 0), [[0, 0.11], [0.03, 0.105], [0.045, 0.065]], "plating", { n: 11 }));
  for (const x of [-0.05, 0, 0.05]) tube(P, [v(x, 1.5, 0.07), v(x, 1.72, 0.2), v(x, 1.95, 0.17)], 0.018, "dark", { n: 4, bend: 0.12 });
  return perLength(bake(P, ROBOT_PAINT, { k: 1, grime: 0 }), L);
}

export function striderShin(): THREE.BufferGeometry {
  const P = new Piece("strider-shin"), L = SHIN;
  mirrored((s) => prism(P, v(s * 0.055, 0, 0), v(s * 0.045, L, 0), octRing(0.026, 0.036, 0.01), "mechanical", Z));
  // A knee cap and a long flat shin plate in two, narrowing to the hock.
  slab(P, [[-0.17, 0.06, -0.18, -0.1], [-0.08, 0.105, -0.205, -0.06], [0.14, 0.11, -0.165, -0.03], [0.18, 0.085, -0.14, -0.03]], "plating");
  slab(P, [[0.23, 0.09, -0.125, 0.0], [0.28, 0.115, -0.145, 0.03], [0.92, 0.095, -0.115, 0.03], [0.97, 0.07, -0.09, 0.01]], "plating");
  slab(P, [[1.03, 0.066, -0.08, 0.0], [1.07, 0.085, -0.1, 0.025], [1.42, 0.066, -0.078, 0.025], [1.46, 0.05, -0.06, 0.01]], "secondary");
  lathe(P, v(0, 0.2, 0.09), v(0, 1, -0.02), [[0, 0.032], [0.6, 0.032], [0.6, 0.016], [1.3, 0.016]], "detail", { n: 6, secs: ["dark", "dark", "detail"] });
  lathe(P, v(-0.1, L, 0), X, [[0, 0.06], [0.015, 0.088], [0.185, 0.088], [0.2, 0.06]], "dark", { n: 10 });
  return perLength(bake(P, ROBOT_PAINT, { k: 1, grime: 0 }), L);
}

export function striderCannon(): THREE.BufferGeometry {
  const P = new Piece("strider-cannon"), L = CANNON;
  slab(P, [[0, 0.04, -0.04, 0.04], [L, 0.035, -0.035, 0.035]], "mechanical", 0.25);
  slab(P, [[0.1, 0.055, -0.085, 0.03], [0.14, 0.08, -0.105, 0.05], [0.66, 0.06, -0.08, 0.045], [0.7, 0.045, -0.06, 0.03]], "plating");
  slab(P, [[0.76, 0.05, -0.062, 0.045], [0.84, 0.05, -0.06, 0.045]], "trim");
  lathe(P, v(0, L - 0.1, 0), Y, [[0, 0.045], [0.03, 0.062], [0.12, 0.062], [0.15, 0.045]], "dark", { n: 9 });
  return perLength(bake(P, ROBOT_PAINT, { k: 0.8, y0: L, y1: L * 0.5 }), L);
}

/** The peg it stands on (the ground at y 0): a white cuff on a broad dark pad. */
export function striderFoot(): THREE.BufferGeometry {
  const P = new Piece("strider-foot");
  lathe(P, v(0, 0, 0), Y, [[0, 0.115], [0.03, 0.13], [0.07, 0.12], [0.11, 0.06], [0.38, 0.045]], "dark", { n: 12 });
  shell(P, v(0, 0, 0), Y, [[0.12, 0.075], [0.14, 0.098], [0.32, 0.075], [0.35, 0.055]], arcs(3, 0.3), "plating", { t: 0.03, seg: 0.6 });
  return bake(P, ROBOT_PAINT, { k: 0.4, y0: 0, y1: 0.3, grime: 0.3 });
}
