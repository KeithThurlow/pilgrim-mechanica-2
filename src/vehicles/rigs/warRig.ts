// The war rig (the band's lead truck), in code: an eight-wheel military hauler under bolted-on armour. A cab-over cab
// with a raked, slatted face and a plough, an octagonal pressure hull on its back in armoured bands, a gun tower over
// the rear axles. Follows the kind's own numbers. Turret places are the war band's (it aims and fires from them).
import { Piece, cbox, lathe, louvres, mirrored, octRing, plate, prim, tube, v } from "../../look/modelKit";
import type { CarValues } from "../car";
import type { RigLayout } from "./index";
import { across, bar, jerrycan, mudguard, rigFrame, sidePanel } from "./rigKit";

const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1);

export function warRig(val: CarValues): RigLayout {
  const { T, R, hubY, axles, zF, zR } = rigFrame(val), P = new Piece("war-rig");
  const base = hubY + R * 0.5, w = T * 0.98, front = zF + 1.5, back = zR - 1.4, deck = base + 0.45;
  const cabL = 2.3, cabH = 1.75, cabZ = front - 0.25 - cabL / 2, roof = deck + cabH, cf = cabZ + cabL / 2, cb = cabZ - cabL / 2;

  // Frame: two rails, cross members, axle beams with diffs.
  mirrored((s) => cbox(P, v(s * T * 0.2, base, (front + back) / 2), 0.16, 0.34, front - back, "dark", { ch: 0.03 }));
  for (let i = 0; i < 7; i++) cbox(P, v(0, base, back + 0.4 + (i * (front - back - 0.8)) / 6), T * 0.4, 0.2, 0.14, "mechanical", { ch: 0.03 });
  for (const a of axles) {
    bar(P, [-T / 2 + 0.2, hubY, a.z], [T / 2 - 0.2, hubY, a.z], 0.09, "dark");
    cbox(P, v(0, hubY, a.z), 0.42, 0.36, 0.42, "dark", { ch: 0.1 });
    mirrored((s) => mudguard(P, s, T, R, hubY, a.z, 0.66, "dark"));
  }
  // The deck, its edge plated.
  cbox(P, v(0, deck - 0.08, (cb + back) / 2), w, 0.16, cb - back, "mechanical", { ch: 0.04 });

  // Cab: a faceted shell, raked back over the glass, brow out over it.
  across(P, [[cb, deck - 0.3], [cf - 0.02, deck - 0.3], [cf + 0.06, deck + 0.62], [cf - 0.12, deck + 1.32], [cf - 0.3, roof], [cb, roof]], -w * 0.475, w * 0.475, "plating", 0.16);
  cbox(P, v(0, roof + 0.05, cabZ - 0.12), w * 0.8, 0.1, cabL * 0.82, "secondary", { ch: 0.06 });
  // Face: a slit of glass behind a slatted shutter, a brow, a grille, a unit stripe.
  const lean = Math.atan2(0.18, 0.7);
  cbox(P, v(0, deck + 0.98, cf - 0.02), w * 0.78, 0.44, 0.06, "visor", { ch: 0.03, rx: -lean });
  for (let i = 0; i < 4; i++) cbox(P, v(0, deck + 0.84 + i * 0.105, cf + 0.045 - i * 0.027), w * 0.8, 0.035, 0.07, "mechanical", { ch: 0.01, rx: 0.35 });
  mirrored((s) => cbox(P, v(s * w * 0.27, deck + 0.98, cf + 0.03), 0.09, 0.5, 0.1, "secondary", { ch: 0.02, rx: -lean }));
  cbox(P, v(0, deck + 1.32, cf + 0.02), w * 0.9, 0.09, 0.34, "secondary", { ch: 0.04, rx: 0.12 });
  cbox(P, v(0, deck + 0.18, cf + 0.03), w * 0.62, 0.62, 0.1, "dark", { ch: 0.05 });
  louvres(P, v(0, deck + 0.18, cf + 0.085), X, Y, w * 0.52, 0.5, 6, "mechanical");
  cbox(P, v(0, deck + 0.6, cf + 0.07), w * 0.88, 0.08, 0.06, "trim", { ch: 0.02 });
  mirrored((s) => {
    // Lamps in hoods, tow hooks, mirrors on arms.
    cbox(P, v(s * w * 0.375, deck + 0.4, cf + 0.06), 0.36, 0.32, 0.16, "dark", { ch: 0.05 });
    lathe(P, v(s * w * 0.375, deck + 0.4, cf + 0.13), Z, [[0, 0.11], [0.03, 0.11], [0.04, 0.09]], "lighting", { n: 10 });
    cbox(P, v(s * w * 0.375, deck + 0.57, cf + 0.17), 0.38, 0.04, 0.16, "secondary", { ch: 0.02 });
    tube(P, [v(s * w * 0.46, deck + 1.2, cf - 0.35), v(s * (w * 0.5 + 0.2), deck + 1.25, cf - 0.2), v(s * (w * 0.5 + 0.2), deck + 0.85, cf - 0.2)], 0.02, "dark", { n: 4, bend: 0.06 });
    cbox(P, v(s * (w * 0.5 + 0.2), deck + 1.0, cf - 0.21), 0.2, 0.34, 0.06, "dark", { ch: 0.03 });
    // Doors: two standoff plates and a window slit between them, a step below.
    sidePanel(P, s, w * 0.475, deck + 0.3, cabZ + 0.12, 1.5, 0.78, s > 0 ? "secondary" : "plating", 0.07);
    sidePanel(P, s, w * 0.475, deck + 0.3, cb + 0.28, 0.46, 0.7, "mechanical", 0.05);
    cbox(P, v(s * (w * 0.475 + 0.005), deck + 1.05, cabZ + 0.2), 0.03, 0.3, 1.0, "visor", { ch: 0.01 });
    sidePanel(P, s, w * 0.475, deck + 0.86, cabZ + 0.2, 1.2, 0.09, "mechanical", 0.06);
    sidePanel(P, s, w * 0.475, deck + 1.32, cabZ + 0.12, 1.5, 0.16, "plating", 0.09, 0.15);
    cbox(P, v(s * (w * 0.5), base + 0.02, cabZ - 0.95), 0.3, 0.06, 0.5, "mechanical", { ch: 0.02 });
    // Exhausts behind the cab: a perforated shield round each stack, a raked tip.
    const ex = s * w * 0.4, ez = cb - 0.22;
    lathe(P, v(ex, deck, ez), Y, [[0, 0.1], [cabH + 0.95, 0.1], [cabH + 1.15, 0.08]], "dark", { n: 8 });
    lathe(P, v(ex, deck + 0.35, ez), Y, [[0, 0.13], [0.04, 0.155], [1.15, 0.155], [1.19, 0.13]], "mechanical", { n: 8 });
    // The bull bar, off the frame.
    bar(P, [s * w * 0.4, base + 0.1, front - 0.05], [s * w * 0.33, deck + 0.82, front + 0.06], 0.06, "mechanical");
  });
  bar(P, [-w * 0.34, deck + 0.78, front + 0.06], [w * 0.34, deck + 0.78, front + 0.06], 0.06, "mechanical");

  // The plough: a V of two raked blades with a wear edge, ribs and rams.
  mirrored((s) => {
    const blade = (x: number, z: number): [number, number, number][] => [[x, base - 0.5, z + 0.3], [x, base - 0.28, z + 0.1], [x, base + 0.3, z], [x, base + 0.52, z + 0.14]];
    const a = blade(0, front + 0.62), b = blade(s * w * 0.6, front + 0.22);
    prim(P, [a, b].map((q) => [...q.map(([x, y, z]) => v(x, y, z)), ...q.map(([x, y, z]) => v(x, y, z - 0.07)).reverse()]), "secondary");
    prim(P, [a, b].map((q) => { const [x, y, z] = q[0]; return [v(x, y - 0.1, z + 0.05), v(x, y + 0.04, z + 0.05), v(x, y + 0.04, z - 0.06), v(x, y - 0.1, z - 0.06)]; }), "detail");
    prim(P, [a, b].map((q) => { const [x, y, z] = q[2]; return [v(x, y - 0.06, z + 0.05), v(x, y + 0.03, z + 0.05), v(x, y + 0.03, z - 0.02), v(x, y - 0.06, z - 0.02)]; }), "trim");
    for (const k of [0.25, 0.55, 0.85]) { const x = s * w * 0.6 * k, z = front + 0.62 - 0.4 * k; across(P, [[z + 0.3, base - 0.45], [z + 0.12, base - 0.26], [z + 0.03, base + 0.28], [z + 0.12, base + 0.3], [z + 0.24, base - 0.1], [z + 0.38, base - 0.42]], x - 0.03, x + 0.03, "mechanical", 0.006); }
    bar(P, [s * T * 0.2, base, front - 0.3], [s * T * 0.22, base, front + 0.45], 0.08, "dark");
  });

  // Roof gun ring (turret 0) in a low armoured collar.
  const t0: [number, number, number] = [0, roof + 0.32, cabZ - 0.2];
  lathe(P, v(0, roof + 0.06, t0[2]), Y, [[0, 0.66], [0.08, 0.7], [0.18, 0.62]], "dark", { n: 16 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; cbox(P, v(Math.sin(a) * 0.82, roof + 0.2, t0[2] + Math.cos(a) * 0.82), 0.66, 0.24, 0.07, i % 3 ? "plating" : "secondary", { ch: 0.04, ry: a, rx: -0.25 }); }

  // The pressure hull: an octagon on saddles, capped, in bands with armour between, a spine walkway and hatches.
  const tf = cb - 0.55, tb = back + 1.75, tl = tf - tb, r = 0.96, ty = deck + r + 0.15, oct = (k: number) => octRing(r * k, r * k, r * k * 0.55);
  const at = (z: number, k: number) => oct(k).map(([x, y]) => v(x, y + ty, z));
  prim(P, [at(tb, 0.6), at(tb + 0.18, 0.95), at(tf - 0.18, 0.95), at(tf, 0.6)], "mechanical");
  lathe(P, v(0, ty, tf - 0.02), Z, [[0, 0.3], [0.06, 0.3], [0.09, 0.24]], "dark", { n: 12 });
  const n = 4, step = (tl - 0.36) / n;
  for (let i = 0; i < n; i++) {
    const z0 = tb + 0.18 + i * step + 0.07, z1 = z0 + step - 0.14;
    prim(P, [at(z0, 1.0), at(z0 + 0.05, 1.045), at(z1 - 0.05, 1.045), at(z1, 1.0)], i === 1 ? "detail" : i === 3 ? "secondary" : "plating");
    if (i % 2 === 0) mirrored((s) => cbox(P, v(s * r * 1.045, ty, (z0 + z1) / 2), 0.05, 0.5, (z1 - z0) * 0.62, "secondary", { ch: 0.02 }));
  }
  for (const z of [tf - 0.45, (tf + tb) / 2, tb + 0.45]) across(P, [[z - 0.12, deck], [z + 0.12, deck], [z + 0.12, ty - 0.2], [z - 0.12, ty - 0.2]], -w * 0.42, w * 0.42, "dark", 0.02);
  cbox(P, v(0, ty + r * 1.045 + 0.03, (tf + tb) / 2), 0.5, 0.05, tl * 0.86, "dark", { ch: 0.02 });
  for (let i = 0; i < 9; i++) cbox(P, v(0, ty + r * 1.045 + 0.065, tb + tl * (0.1 + 0.1 * i)), 0.44, 0.02, 0.08, "mechanical", { ch: 0.008 });
  for (const k of [0.3, 0.7]) lathe(P, v(0, ty + r * 1.045, tb + tl * k), Y, [[0, 0.27], [0.12, 0.27], [0.16, 0.2]], "secondary", { n: 12 });
  plate(P, v(r * 1.075, ty + 0.02, tb + tl * 0.5 + step * 0.5), v(0, 0, -1), Y, 0.7, 0.34, 0.012, "trim", { bevel: 0.004 });

  // Between the axle groups: fuel cells in armoured boxes one side, stowage the other.
  const mf = axles[1].z - R - 0.35, mr = axles[2].z + R + 0.35, mz = (mf + mr) / 2, ml = mf - mr;
  mirrored((s) => {
    cbox(P, v(s * (w / 2 - 0.12), base + 0.02, mz), 0.62, 0.62, ml, "dark", { ch: 0.1 });
    for (let i = 0; i < 3; i++) sidePanel(P, s, w / 2 + 0.18, base + 0.02, mr + (ml * (i + 0.5)) / 3, ml / 3 - 0.07, 0.56, (i + (s > 0 ? 0 : 1)) % 3 === 0 ? "secondary" : "plating", 0.06, 0.08);
    for (let i = 0; i < 2; i++) jerrycan(P, s * (w / 2 - 0.12), deck, tb + 0.7 + i * 0.36 + (s > 0 ? 0.8 : 0), i ? "secondary" : "detail", 0);
  });

  // The gun tower over the rear axles (turret 1), high enough to clear the hull.
  const gz = back + 0.9, gd = ty + r - 0.2, t1: [number, number, number] = [0, gd + 0.25, gz];
  mirrored((s) => {
    across(P, [[gz - 0.8, deck], [gz + 0.8, deck], [gz + 0.62, gd], [gz - 0.7, gd]], s * w * 0.3, s * w * 0.44, "plating", 0.05);
    sidePanel(P, s, w * 0.44, (deck + gd) / 2, gz, 1.0, (gd - deck) * 0.6, "secondary", 0.06);
    cbox(P, v(s * w * 0.48, gd + 0.35, gz - 0.02), 0.05, 0.5, 1.35, "plating", { ch: 0.04, rz: s * -0.12 });
    cbox(P, v(s * w * 0.35, base + 0.3, back - 0.03), 0.28, 0.14, 0.06, "dark", { ch: 0.03 });
  });
  cbox(P, v(0, gd, gz), w, 0.14, 1.66, "mechanical", { ch: 0.05 });
  cbox(P, v(0, gd + 0.3, back + 0.06), w * 0.8, 0.44, 0.05, "plating", { ch: 0.04, rx: -0.12 });
  lathe(P, v(0, gd + 0.05, gz), Y, [[0, 0.7], [0.1, 0.7], [0.2, 0.6]], "dark", { n: 16 });
  // Tail: a bumper, a ladder up the tower, a hitch.
  cbox(P, v(0, base + 0.1, back), w, 0.42, 0.14, "secondary", { ch: 0.05 });
  mirrored((s) => bar(P, [s * 0.2, deck, back + 0.02], [s * 0.2, gd, back + 0.1], 0.025, "dark"));
  for (let i = 0; i < 6; i++) bar(P, [-0.2, deck + 0.2 + i * 0.3, back + 0.03], [0.2, deck + 0.2 + i * 0.3, back + 0.03], 0.02, "dark");
  return { body: P, turrets: [{ at: t0, gun: "twin" }, { at: t1, gun: "auto" }], lamps: [w * 0.375, deck + 0.4, cf + 0.14, w * 0.35, base + 0.3, back - 0.02], grime: [hubY - 0.2, deck + 0.3] };
}
