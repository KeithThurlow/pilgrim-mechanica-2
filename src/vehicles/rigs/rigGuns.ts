// The vehicles' turrets, in code: each a housing (turns) and a gun (turns and pitches about the pivot), +Z down the
// barrel. Pivots and muzzles are the sims' (they aim and fire from them); only the looks live here.
import { Piece, arcs, cbox, lathe, louvres, mirrored, octRing, plate, prim, shell, tube, v, type Section } from "../../look/modelKit";
import { across, bar } from "./rigKit";

export type V3n = [number, number, number];
export interface RigGun { housing: Piece; gun: Piece; pivot: V3n; muzzle: V3n; low: number }
export type GunKind = "light" | "twin" | "auto" | "tank" | "salvaged";

const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1);
/** A turned barrel along +Z. */
const barrel = (P: Piece, x: number, y: number, z: number, prof: [number, number][], sec: Section, n = 9, secs?: Section[]) => lathe(P, v(x, y, z), Z, prof, sec, { n, secs });
/** A slotted muzzle brake: a box with two dark side ports. */
function brake(P: Piece, y: number, z: number, w: number, h: number, d: number, sec: Section) {
  prim(P, [[z, 0.8], [z + d * 0.2, 1], [z + d * 0.85, 1], [z + d, 0.85]].map(([q, k]) => octRing((w / 2) * k, (h / 2) * k, h * 0.16).map(([a, b]) => v(a, b + y, q))), sec);
  mirrored((s) => { for (const t of [0.36, 0.66]) plate(P, v(s * w * 0.5, y, z + d * t), v(0, 0, -s), Y, d * 0.16, h * 0.6, 0.012, "dark", { bevel: 0.004 }); });
  lathe(P, v(0, y, z + d), Z, [[-0.03, h * 0.28], [0.006, h * 0.28], [0.006, h * 0.2], [-0.06, h * 0.18]], "dark", { n: 9 });
}

function light(): RigGun {
  const H = new Piece("gun-light-mount"), G = new Piece("gun-light");
  lathe(H, v(0, -0.13, 0), Y, [[0, 0.09], [0.03, 0.12], [0.1, 0.12], [0.13, 0.09]], "dark", { n: 10 });
  mirrored((s) => across(H, [[-0.1, 0], [0.1, 0], [0.07, 0.2], [-0.07, 0.2]], s * 0.1, s * 0.13, "mechanical", 0.008));
  cbox(G, v(0, 0.03, 0.05), 0.15, 0.18, 0.72, "dark", { ch: 0.035 });
  cbox(G, v(0, 0.135, -0.02), 0.11, 0.04, 0.4, "mechanical", { ch: 0.012 });
  barrel(G, 0, 0.05, 0.4, [[0, 0.055], [0.42, 0.055], [0.43, 0.032], [0.82, 0.032], [0.83, 0.05], [0.93, 0.05]], "dark", 8, ["mechanical", "mechanical", "dark", "detail", "detail"]);
  cbox(G, v(0.19, -0.02, 0.05), 0.17, 0.2, 0.28, "secondary", { ch: 0.03 });
  tube(G, [v(0.16, 0.08, 0.06), v(0.12, 0.13, 0.06), v(0.06, 0.1, 0.06)], 0.028, "trim", { n: 4, bend: 0.03 });
  // A folded shield in three plates, a sight slot left open, spade grips.
  mirrored((s) => cbox(G, v(s * 0.24, 0.1, 0.36), 0.24, 0.44, 0.035, "plating", { ch: 0.03, ry: s * 0.32, rx: -0.12 }));
  cbox(G, v(0, -0.06, 0.4), 0.28, 0.14, 0.035, "plating", { ch: 0.03 });
  cbox(G, v(0, 0.29, 0.38), 0.28, 0.08, 0.035, "plating", { ch: 0.02 });
  mirrored((s) => bar(G, [s * 0.05, 0.0, -0.32], [s * 0.09, 0.08, -0.45], 0.016, "dark"));
  return { housing: H, gun: G, pivot: [0, 0.06, 0], muzzle: [0, 0.05, 1.33], low: -0.2 };
}

/** The faceted turret shell the heavier ones share: a low prism with sloped cheeks, open for the gun at its front. */
function shellBox(P: Piece, w: number, h: number, zB: number, zF: number, sec: Section, y = 0) {
  prim(P, [[0, 0.86], [h * 0.16, 1], [h * 0.8, 0.86], [h, 0.78]].map(([q, k]) => {
    const a = (w / 2) * k, f = zF - (1 - k) * w * 0.9, b = zB + (1 - k) * w * 0.35;
    return [v(-a, y + q, b), v(a, y + q, b), v(a, y + q, f - w * 0.28), v(a * 0.5, y + q, f), v(-a * 0.5, y + q, f), v(-a, y + q, f - w * 0.28)];
  }), sec);
}

function twin(): RigGun {
  const H = new Piece("gun-twin-mount"), G = new Piece("gun-twin");
  lathe(H, v(0, -0.08, -0.05), Y, [[0, 0.5], [0.06, 0.56], [0.12, 0.52]], "dark", { n: 16 });
  shellBox(H, 1.22, 0.5, -0.62, 0.42, "plating", 0.03);
  cbox(H, v(0, 0.55, -0.12), 0.62, 0.05, 0.56, "secondary", { ch: 0.04 });
  lathe(H, v(-0.2, 0.55, -0.16), Y, [[0, 0.19], [0.07, 0.2], [0.09, 0.16]], "mechanical", { n: 10 });
  cbox(H, v(0.24, 0.62, 0.02), 0.16, 0.12, 0.2, "dark", { ch: 0.03 });
  plate(H, v(0.24, 0.62, 0.121), X, Y, 0.1, 0.06, 0.008, "visor", { bevel: 0.003 });
  // Ammunition bins on the back, a hazard band on them.
  cbox(H, v(0, 0.3, -0.76), 0.9, 0.36, 0.34, "mechanical", { ch: 0.05 });
  cbox(H, v(0, 0.36, -0.76), 0.92, 0.07, 0.36, "trim", { ch: 0.05 });
  louvres(H, v(0, 0.24, -0.935), v(-1, 0, 0), Y, 0.5, 0.14, 3, "dark");
  // The guns: a mantlet, shrouded twin barrels, feeds.
  cbox(G, v(0, 0, 0.02), 0.72, 0.36, 0.3, "secondary", { ch: 0.08 });
  mirrored((s) => {
    cbox(G, v(s * 0.17, 0, 0.34), 0.21, 0.22, 0.46, "dark", { ch: 0.05 });
    barrel(G, s * 0.17, 0, 0.55, [[0, 0.075], [0.55, 0.075], [0.56, 0.045], [1.1, 0.045], [1.11, 0.075], [1.33, 0.075], [1.35, 0.055]], "dark", 9, ["mechanical", "mechanical", "dark", "dark", "detail", "detail"]);
    for (const z of [0.66, 0.8, 0.94]) lathe(G, v(s * 0.17, 0, z), Z, [[0, 0.086], [0.05, 0.086]], "dark", { n: 9 });
    tube(G, [v(s * 0.4, -0.02, -0.2), v(s * 0.42, 0.04, 0.1), v(s * 0.26, 0.05, 0.28)], 0.05, "dark", { n: 5, bend: 0.12 });
  });
  return { housing: H, gun: G, pivot: [0, 0.32, 0.35], muzzle: [0, 0, 1.9], low: -0.1 };
}

function auto(): RigGun {
  const H = new Piece("gun-auto-mount"), G = new Piece("gun-auto");
  lathe(H, v(0, 0, 0), Y, [[0, 0.68], [0.05, 0.76], [0.15, 0.76], [0.2, 0.66]], "dark", { n: 18 });
  shell(H, v(0, 0.02, 0), Y, [[0, 0.78], [0.02, 0.81], [0.12, 0.81], [0.15, 0.77]], arcs(6, 0.14), "mechanical", { t: 0.05, seg: 0.5 });
  // An open mount: two trunnion cheeks, a raked shield in two leaves with side wings, the gunner's seat behind.
  mirrored((s) => {
    across(H, [[-0.45, 0.18], [0.45, 0.18], [0.34, 0.6], [-0.1, 0.72], [-0.4, 0.45]], s * 0.27, s * 0.35, "mechanical", 0.02);
    cbox(H, v(s * 0.42, 0.62, 0.55), 0.46, 0.84, 0.07, "plating", { ch: 0.06, rx: -0.18, ry: s * 0.14 });
    cbox(H, v(s * 0.69, 0.5, 0.12), 0.06, 0.62, 0.72, "secondary", { ch: 0.05, topD: 0.7 });
    bar(H, [s * 0.3, 0.3, 0.1], [s * 0.6, 0.4, 0.45], 0.03, "dark");
  });
  cbox(H, v(0, 0.3, 0.6), 0.42, 0.24, 0.07, "plating", { ch: 0.04 });
  cbox(H, v(-0.42, 0.93, 0.47), 0.34, 0.05, 0.09, "trim", { ch: 0.02, rx: -0.18 });
  cbox(H, v(0, 0.34, -0.6), 0.4, 0.08, 0.36, "dark", { ch: 0.03 });
  cbox(H, v(0, 0.56, -0.77), 0.38, 0.4, 0.07, "dark", { ch: 0.03, rx: -0.15 });
  // The cannon: a long receiver, a drum on its side, a sleeved barrel, a brake.
  cbox(G, v(0, 0.02, -0.05), 0.36, 0.34, 1.05, "dark", { ch: 0.07 });
  cbox(G, v(0, 0.2, 0.0), 0.24, 0.06, 0.62, "mechanical", { ch: 0.02 });
  lathe(G, v(0.19, -0.04, -0.12), X, [[0, 0.2], [0.03, 0.235], [0.25, 0.235], [0.28, 0.19]], "secondary", { n: 14 });
  lathe(G, v(0.47, -0.04, -0.12), X, [[0, 0.1], [0.03, 0.08]], "detail", { n: 8 });
  barrel(G, 0, 0.03, 0.47, [[0, 0.13], [0.05, 0.14], [0.35, 0.12], [0.36, 0.09], [1.15, 0.082], [1.16, 0.062], [2.15, 0.056]], "dark", 10, ["mechanical", "mechanical", "mechanical", "dark", "dark", "dark"]);
  mirrored((s) => bar(G, [s * 0.1, -0.11, 0.35], [s * 0.1, -0.09, 1.15], 0.025, "detail"));
  cbox(G, v(0, -0.09, 1.18), 0.28, 0.12, 0.1, "mechanical", { ch: 0.03 });
  brake(G, 0.03, 2.58, 0.24, 0.17, 0.32, "mechanical");
  return { housing: H, gun: G, pivot: [0, 0.5, 0.05], muzzle: [0, 0.03, 2.9], low: 0 };
}

/** A tank's turret: a faceted casting under spaced plates, a stowage bustle, a hooded sight; sizes for the two of them. */
function tankHousing(H: Piece, w: number, h: number, zB: number, zF: number, hull: Section, applique: boolean) {
  shellBox(H, w, h, zB, zF, hull, 0.04);
  lathe(H, v(0, -0.02, (zB + zF) / 2), Y, [[0, w * 0.4], [0.07, w * 0.4]], "dark", { n: 18 });
  // The cheek plates stand off the shell.
  mirrored((s) => {
    const p = (k: number, y: number, z: number) => v(s * k, y, z);
    const a = p(w * 0.29, h * 0.18, zF + 0.05), b = p(w * 0.52, h * 0.18, zF - w * 0.27), c = p(w * 0.46, h * 0.82, zF - w * 0.36), d = p(w * 0.25, h * 0.82, zF - 0.09);
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize().multiplyScalar(s > 0 ? -1 : 1);
    if (n.z < 0) n.negate();
    if (applique || s > 0) prim(H, [[a, b, c, d].map((q) => q.clone().addScaledVector(n, 0.015)), [a, b, c, d].map((q) => q.clone().addScaledVector(n, 0.085))], s > 0 ? "secondary" : hull);
    for (let i = 0; i < (applique ? 3 : 2); i++) sidePlate(H, s, w * 0.5, h * 0.5, zF - w * 0.52 - i * 0.52, h * 0.52, i === 1 ? "secondary" : hull);
  });
  // Hatches, a hooded sight, smoke launchers, an aerial.
  lathe(H, v(w * 0.2, h + 0.02, zB + 0.75), Y, [[0, 0.3], [0.09, 0.3], [0.12, 0.25]], "mechanical", { n: 12 });
  cbox(H, v(w * 0.2, h + 0.17, zB + 0.72), 0.36, 0.05, 0.4, "dark", { ch: 0.08 });
  cbox(H, v(-w * 0.21, h + 0.12, zF - 0.62), 0.3, 0.24, 0.36, "mechanical", { ch: 0.05 });
  plate(H, v(-w * 0.21, h + 0.13, zF - 0.44), X, Y, 0.2, 0.12, 0.012, "visor", { bevel: 0.004 });
  mirrored((s) => { for (let i = 0; i < 3; i++) lathe(H, v(s * w * 0.43, h * 0.72 + 0.03, zF - w * 0.3 - i * 0.13), v(s * 0.75, 0.45, 0.5), [[0, 0.045], [0.2, 0.045], [0.2, 0.03]], "dark", { n: 7 }); });
  tube(H, [v(w * 0.3, h, zB + 0.25), v(w * 0.32, h + 1.05, zB + 0.05)], 0.018, "dark", { n: 4, rEnd: 0.007 });
}
const sidePlate = (P: Piece, s: 1 | -1, x: number, y: number, z: number, h: number, sec: Section) =>
  cbox(P, v(s * (x - 0.01), y, z), h, 0.06, 0.48, sec, { ch: 0.05, rz: s * (-Math.PI / 2 + 0.2) });

function tank(): RigGun {
  const H = new Piece("gun-tank-mount"), G = new Piece("gun-tank");
  tankHousing(H, 2.2, 0.76, -1.45, 1.05, "plating", true);
  // The bustle: a rack of stowage boxes behind bars.
  cbox(H, v(0, 0.4, -1.72), 1.5, 0.46, 0.62, "mechanical", { ch: 0.07 });
  for (const [x, w, s] of [[-0.5, 0.42, "secondary"], [0, 0.5, "dark"], [0.5, 0.4, "secondary"]] as const) cbox(H, v(x, 0.68, -1.74), w, 0.2, 0.5, s, { ch: 0.05 });
  for (const y of [0.3, 0.52]) bar(H, [-0.78, y, -2.08], [0.78, y, -2.08], 0.022, "dark");
  cbox(H, v(-0.45, 0.83, 0.18), 0.5, 0.03, 0.12, "trim", { ch: 0.02 });
  mantlet(G, 0.95, 0.56);
  barrel(G, 0, 0, 0.42, [[0, 0.21], [0.1, 0.22], [0.3, 0.17], [0.32, 0.135], [0.95, 0.13], [0.97, 0.18], [1.4, 0.18], [1.42, 0.125], [2.5, 0.118], [2.52, 0.108], [3.92, 0.1]], "dark", 12, ["mechanical", "mechanical", "mechanical", "plating", "secondary", "secondary", "secondary", "plating", "dark", "dark"]);
  brake(G, 0, 4.28, 0.36, 0.25, 0.46, "mechanical");
  return { housing: H, gun: G, pivot: [0, 0.4, 0.95], muzzle: [0, 0, 4.75], low: 0 };
}
function mantlet(G: Piece, w: number, h: number) {
  prim(G, [[-0.12, 0.8], [0.02, 1], [0.24, 0.9], [0.42, 0.52]].map(([z, k]) => octRing((w / 2) * k, (h / 2) * k, 0.12 * k).map(([x, y]) => v(x, y, z))), "secondary");
  lathe(G, v(w * 0.3, h * 0.12, 0.2), Z, [[0, 0.05], [0.16, 0.045], [0.16, 0.03]], "dark", { n: 7 });
}

/** Off a wreck and onto a truck (Keith 2026-10-29): smaller, one cheek plate gone, patched, a tarp roll on its back. */
function salvaged(): RigGun {
  const H = new Piece("gun-salvaged-mount"), G = new Piece("gun-salvaged");
  tankHousing(H, 1.9, 0.68, -1.25, 0.92, "detail", false);
  plate(H, v(0.3, 0.735, 0.0), X, v(0, 0, -1), 0.62, 0.5, 0.03, "plating", { bevel: 0.012 });
  plate(H, v(-0.38, 0.735, -0.5), v(0.97, 0, 0.24), v(0.24, 0, -0.97), 0.5, 0.42, 0.03, "secondary", { bevel: 0.012 });
  cbox(H, v(0, 0.34, -1.42), 1.25, 0.4, 0.5, "mechanical", { ch: 0.06 });
  lathe(H, v(-0.66, 0.64, -1.4), X, [[0, 0.1], [0.05, 0.15], [1.27, 0.15], [1.32, 0.1]], "lighting", { n: 9 });
  for (const x of [-0.4, 0.4]) lathe(H, v(x - 0.03, 0.64, -1.4), X, [[0, 0.16], [0.06, 0.16]], "dark", { n: 9 });
  mantlet(G, 0.82, 0.48);
  barrel(G, 0, 0, 0.4, [[0, 0.18], [0.12, 0.18], [0.14, 0.12], [0.5, 0.12], [0.51, 0.16], [0.72, 0.16], [0.73, 0.115], [2.78, 0.1]], "dark", 11, ["mechanical", "mechanical", "detail", "trim", "trim", "trim", "detail"]);
  brake(G, 0, 3.16, 0.4, 0.27, 0.38, "mechanical");
  return { housing: H, gun: G, pivot: [0, 0.4, 0.85], muzzle: [0, 0, 3.55], low: 0 };
}

export const RIG_GUNS: Record<GunKind, () => RigGun> = { light, twin, auto, tank, salvaged };
