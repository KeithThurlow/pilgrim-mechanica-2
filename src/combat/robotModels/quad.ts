// The weapon quad (Keith's "medium quad bots with weapons" reference, Keith 2026-11-01: a thorax, a turret with the
// weapons on its sides, a small abdomen behind): the body, the turret that swivels on it, and a pair of weapons per
// loadout. × its size, origin at the body centre, +Z forward.
import * as THREE from "three/webgpu";
import { Piece, bake, cbox, lathe, loftZ, louvres, mirrored, octRing, plate, prism, shell, tube, v, type Section } from "../../look/modelKit";
import { MID_BODY_H as H, QUAD_GUN_X as GX, QUAD_TURRET_Y as TY } from "../robotLegs";
import { midChassis } from "./cutter";
import { ROBOT_PAINT } from "./paint";

const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1);

export function quadBody(): THREE.BufferGeometry {
  const P = new Piece("quad");
  midChassis(P);
  // Thorax: a dark core, a prow, two flanks and a tail plate standing off it.
  lathe(P, v(0, -0.09, 0), Y, [[0, 0.24], [0.09, 0.28], [0.17, 0.2], [0.2, 0.17]], "dark", { n: 14 });
  const prof: [number, number][] = [[-0.02, 0.29], [0.06, 0.325], [0.12, 0.3], [0.185, 0.215], [0.195, 0.19]];
  shell(P, v(0, -0.07, 0.01), Y, prof, [[0.74, 2.4], [-2.4, -0.74]], "plating", { t: 0.035, seg: 0.36 });
  shell(P, v(0, -0.07, 0.03), Y, [[-0.03, 0.29], [0.05, 0.345], [0.11, 0.33], [0.185, 0.215], [0.195, 0.19]], [[-0.64, 0.64]], "plating", { t: 0.04, seg: 0.43 });
  shell(P, v(0, -0.07, 0.01), Y, prof, [[2.5, Math.PI * 2 - 2.5]], "secondary", { t: 0.035, seg: 0.42 });
  plate(P, v(0, -0.012, 0.374), X, v(0, 1, -0.1), 0.13, 0.05, 0.012, "trim", { bevel: 0.004 });
  // Turret ring and neck.
  lathe(P, v(0, 0.1, 0), Y, [[0, 0.2], [0.03, 0.2], [0.035, 0.15], [TY - 0.18, 0.14]], "mechanical", { n: 14 });
  // Abdomen: the power pack, tipped up behind on a stub: two white ribs over a finned dark cell.
  const C = v(0, H * 0.3, -0.5), ax = v(0, Math.sin(0.35), -Math.cos(0.35));
  const along = (d: number, up = 0) => C.clone().addScaledVector(ax, d).add(v(0, up, 0));
  prism(P, v(0, 0.0, -0.24), along(-0.12), octRing(0.05, 0.045, 0.015), "mechanical", Y);
  lathe(P, along(-0.17), ax, [[0, 0.07], [0.03, 0.115], [0.3, 0.115], [0.35, 0.07]], "dark", { n: 10 });
  for (const [d, r0, r1] of [[-0.15, 0.13, 0.155], [0.025, 0.155, 0.125]] as const)
    lathe(P, along(d), ax, [[0, r0 - 0.02], [0.02, r0], [0.12, r1], [0.14, r1 - 0.02]], "plating", { n: 10 });
  lathe(P, along(0.17), ax, [[0, 0.075], [0.03, 0.075], [0.03, 0.05], [0.01, 0.045]], "mechanical", { n: 8 });
  // A cable each side from the pack to the turret ring.
  mirrored((s) => tube(P, [along(-0.1, 0.02).add(v(s * 0.1, 0, 0)), v(s * 0.17, 0.17, -0.3), v(s * 0.15, 0.12, -0.14)], 0.014, "dark", { n: 5, bend: 0.06 }));
  return bake(P, ROBOT_PAINT, { k: 0.7, y0: -0.14, y1: 0.05 });
}

export function quadTurret(): THREE.BufferGeometry {
  const P = new Piece("quad-turret");
  lathe(P, v(0, TY - 0.09, 0), Y, [[0, 0.17], [0.02, 0.185], [0.15, 0.175], [0.185, 0.13]], "dark", { n: 14 });
  // Armour: two cheeks and a bustle, thicker at the front.
  const prof: [number, number][] = [[-0.012, 0.2], [0.02, 0.222], [0.1, 0.215], [0.17, 0.15], [0.18, 0.13]];
  shell(P, v(0, TY - 0.08, 0), Y, prof, [[0.5, 2.05], [-2.05, -0.5]], "plating", { t: 0.034, seg: 0.4 });
  shell(P, v(0, TY - 0.08, -0.02), Y, prof, [[2.2, Math.PI * 2 - 2.2]], "secondary", { t: 0.034, seg: 0.47 });
  // Sensor head: a wedge out the front with a hooded slit across it.
  loftZ(P, [[0.08, octRing(0.1, 0.075, 0.025), TY + 0.01], [0.22, octRing(0.098, 0.06, 0.025), TY + 0.005], [0.265, octRing(0.08, 0.035, 0.02), TY - 0.012]], "plating");
  cbox(P, v(0, TY + 0.03, 0.247), 0.17, 0.04, 0.06, "visor", { ch: 0.012 });
  cbox(P, v(0, TY + 0.06, 0.225), 0.2, 0.018, 0.12, "secondary", { ch: 0.008, rx: 0.08 });
  // Roof: a slate ring, a hatch, a lens pod and an aerial off to one side.
  lathe(P, v(0, TY + 0.085, -0.02), Y, [[0, 0.115], [0.02, 0.11], [0.022, 0.09]], "trim", { n: 12 });
  cbox(P, v(0, TY + 0.115, -0.04), 0.12, 0.028, 0.13, "plating", { ch: 0.012 });
  cbox(P, v(0.1, TY + 0.12, 0.07), 0.055, 0.06, 0.08, "mechanical", { ch: 0.014 });
  cbox(P, v(0.1, TY + 0.125, 0.112), 0.035, 0.03, 0.012, "visor", { ch: 0.004 });
  tube(P, [v(-0.12, TY + 0.08, -0.12), v(-0.14, TY + 0.38, -0.17)], 0.008, "dark", { n: 4, rEnd: 0.003 });
  louvres(P, v(0, TY + 0.005, -0.243), v(-1, 0, 0), Y, 0.14, 0.07, 3, "mechanical");
  // Trunnions out to the weapons.
  mirrored((s) => {
    prism(P, v(s * 0.16, TY - 0.005, 0.02), v(s * (GX - 0.06), TY, 0.03), octRing(0.05, 0.045, 0.014), "mechanical", Y, octRing(0.036, 0.034, 0.01));
    cbox(P, v(s * 0.225, TY + 0.045, 0.02), 0.06, 0.03, 0.13, "plating", { ch: 0.01 });
  });
  return bake(P, ROBOT_PAINT, { k: 0.5, grime: 0 });
}

/** A weapon's housing: a long chamfered box with a dark belly and a plate standing off its outer side. */
function housing(P: Piece, x: number, z0: number, z1: number, w: number, h: number, sec: Section = "plating") {
  const s = Math.sign(x), m = (z0 + z1) / 2;
  loftZ(P, [[z0, octRing(w * 0.36, h * 0.36, 0.016)], [z0 + 0.03, octRing(w / 2, h / 2, 0.022)], [z1 - 0.03, octRing(w / 2, h / 2, 0.022)], [z1, octRing(w * 0.42, h * 0.42, 0.018)]], sec, { x0: x, y0: TY });
  plate(P, v(x + s * w * 0.5, TY, m), v(0, 0, -s), Y, (z1 - z0) * 0.62, h * 0.62, 0.014, "secondary", { bevel: 0.006 });
  cbox(P, v(x, TY - h * 0.5, m - 0.01), w * 0.6, 0.03, (z1 - z0) * 0.7, "dark", { ch: 0.008 });
}

/** A pair of weapons (× size), by Q_* index, on the turret's sides: minigun pods, rocket pods, a laser, a rail gun. */
export function quadWeapon(w: number): THREE.BufferGeometry {
  const P = new Piece("quad-weapon-" + w);
  if (w === 0) mirrored((s) => {
    // Minigun: six barrels through two clamps, a drum magazine on the outside.
    const x = s * GX, c = (z: number) => v(x, TY, z);
    housing(P, x, -0.06, 0.2, 0.13, 0.135);
    lathe(P, c(0.19), Z, [[0, 0.046], [0.03, 0.046], [0.035, 0.03], [0.05, 0.03]], "mechanical", { n: 9 });
    for (let b = 0; b < 6; b++) { const a = (b / 6) * Math.PI * 2; prism(P, v(x + Math.cos(a) * 0.031, TY + Math.sin(a) * 0.031, 0.2), v(x + Math.cos(a) * 0.031, TY + Math.sin(a) * 0.031, 0.52), [[-0.011, -0.011], [0.011, -0.011], [0.011, 0.011], [-0.011, 0.011]], "dark"); }
    for (const z of [0.31, 0.47]) lathe(P, c(z), Z, [[0, 0.03], [0.004, 0.05], [0.024, 0.05], [0.028, 0.03]], "mechanical", { n: 9 });
    lathe(P, v(x, TY + 0.03, 0.01).add(v(s * 0.07, 0, 0)), v(s, 0, 0), [[0, 0.08], [0.05, 0.08], [0.06, 0.065]], "secondary", { n: 10 });
  });
  else if (w === 1) mirrored((s) => {
    // Rockets: a boxed launcher with a framed face, six tubes, noses showing.
    const x = s * (GX + 0.015), y = TY + 0.03;
    loftZ(P, [[-0.1, octRing(0.075, 0.085, 0.025)], [-0.06, octRing(0.092, 0.105, 0.028)], [0.22, octRing(0.092, 0.105, 0.028)], [0.235, octRing(0.084, 0.097, 0.024)]], "plating", { x0: x, y0: y });
    plate(P, v(x, y, 0.232), X, Y, 0.158, 0.182, 0.006, "dark", { bevel: 0 });
    for (let k = 0; k < 6; k++) {
      const c = v(x + (k % 2 ? 0.04 : -0.04), y + (Math.floor(k / 2) - 1) * 0.058, 0.236);
      lathe(P, c, Z, [[0.012, 0.024], [0.012, 0.018], [0.001, 0.018]], "mechanical", { n: 7 });
      lathe(P, c, Z, [[0.0, 0.015], [0.008, 0.012], [0.018, 0.002]], "trim", { n: 5 });
    }
    plate(P, v(x, y + 0.105, 0.05), X, v(0, 0, -1), 0.13, 0.2, 0.012, "secondary", { bevel: 0.005 });
    cbox(P, v(x, TY - 0.09, 0.03), 0.09, 0.04, 0.16, "mechanical", { ch: 0.012 });
    louvres(P, v(x, y, -0.102), v(-1, 0, 0), Y, 0.11, 0.12, 4, "mechanical");
  });
  else {
    // The main gun on the right (the beam leaves at x -GX, z 0.62), its sight and power cell on the left.
    const x = -GX, c = (z: number) => v(x, TY, z);
    housing(P, x, -0.1, 0.2, 0.14, 0.15);
    if (w === 2) {
      // Laser: a finned optical barrel to a hooded lens (the glow is drawn apart).
      lathe(P, c(0.19), Z, [[0, 0.042], [0.36, 0.034]], "mechanical", { n: 9 });
      for (let k = 0; k < 6; k++) lathe(P, c(0.215 + k * 0.037), Z, [[0, 0.036], [0.003, 0.058 - k * 0.002], [0.015, 0.058 - k * 0.002], [0.018, 0.036]], "secondary", { n: 9 });
      lathe(P, c(0.455), Z, [[0, 0.04], [0.02, 0.06], [0.13, 0.064], [0.155, 0.058], [0.155, 0.046], [0.1, 0.04]], "plating", { n: 9 });
    } else {
      // Rail: two long rails in a shroud that opens toward the muzzle, coil blocks along the top.
      mirrored((s) => prism(P, v(x + s * 0.034, TY, 0.18), v(x + s * 0.034, TY, 0.63), octRing(0.014, 0.05, 0.008), "dark", Y, octRing(0.012, 0.036, 0.006)));
      loftZ(P, [[0.18, octRing(0.07, 0.066, 0.02)], [0.36, octRing(0.062, 0.05, 0.016)], [0.375, octRing(0.05, 0.036, 0.012)]], "plating", { x0: x, y0: TY });
      for (let k = 0; k < 3; k++) cbox(P, v(x, TY + 0.045 - k * 0.003, 0.42 + k * 0.07), 0.1, 0.03, 0.036, "secondary", { ch: 0.009 });
    }
    tube(P, [v(x + 0.06, TY - 0.06, -0.04), v(x + 0.14, TY - 0.1, -0.03), v(x + 0.2, TY - 0.05, 0)], 0.014, "dark", { n: 5, bend: 0.05 });
    cbox(P, v(GX - 0.02, TY + 0.02, 0.04), 0.12, 0.13, 0.2, "plating", { ch: 0.026 });
    lathe(P, v(GX - 0.02, TY + 0.035, 0.13), Z, [[0, 0.045], [0.05, 0.045], [0.05, 0.034], [0.02, 0.03]], "mechanical", { n: 9 });
    lathe(P, v(GX - 0.02, TY + 0.035, 0.14), Z, [[0, 0.032], [0.015, 0.026]], "visor", { n: 8 });
    plate(P, v(GX + 0.04, TY + 0.02, 0.03), v(0, 0, -1), Y, 0.11, 0.07, 0.012, "trim", { bevel: 0.005 });
  }
  return bake(P, ROBOT_PAINT, { k: 0.4, grime: 0 });
}
