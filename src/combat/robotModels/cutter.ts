// The cutter's body (Keith's "small quad" reference): a low drum hull in separate white armour segments over a dark
// core, a visor wrapped round its brow, the cutter arm and its blade guard on the right (the blue disc is drawn
// apart so it can spin), a cell pack and a slug gun on the left. × its size, origin at the body centre, +Z forward.
import * as THREE from "three/webgpu";
import { Piece, bake, mirrored, cbox, lathe, louvres, plate, prism, octRing, shell, tube, v } from "../../look/modelKit";
import { MID_BODY_H as H, MID_SAW_R, MID_SAW_X, MID_SAW_Y, MID_SAW_Z, MID_SPEC } from "../robotLegs";
import { ROBOT_PAINT } from "./paint";

const Y = v(0, 1, 0), X = v(1, 0, 0);

/** The dark undercarriage every medium walker shares: a belly block and a capped hip housing over each leg. */
export function midChassis(P: Piece) {
  cbox(P, v(0, -MID_SPEC.hipDrop, 0), 0.46, 0.13, 0.5, "mechanical", { ch: 0.05 });
  for (const a of MID_SPEC.angles) {
    const s = Math.sin(a), c = Math.cos(a), at = (r: number, y: number) => v(s * r, y, c * r);
    cbox(P, at(MID_SPEC.hipR - 0.01, -MID_SPEC.hipDrop), 0.13, 0.13, 0.16, "dark", { ch: 0.03, ry: a });
    cbox(P, at(MID_SPEC.hipR + 0.005, -MID_SPEC.hipDrop + 0.075), 0.17, 0.045, 0.19, "plating", { ch: 0.018, ry: a, rx: 0.18, topW: 0.8, topD: 0.85 });
  }
}

export function cutterBody(): THREE.BufferGeometry {
  const P = new Piece("cutter");
  midChassis(P);
  // The dark core the shell stands off.
  lathe(P, v(0, -0.08, -0.02), Y, [[0, 0.24], [0.1, 0.285], [0.2, 0.24], [0.255, 0.12]], "dark", { n: 14 });
  // The shell: a brow low over the visor, two flanks, a tail; gaps between show the core.
  const prof = (top: number): [number, number][] => [[0.055, 0.315], [0.09, 0.335], [0.16, 0.3], [top, 0.17], [top + 0.012, 0.13]];
  const flank = (s: 1 | -1): [number, number] => (s > 0 ? [0.95, 2.35] : [-2.35, -0.95]);
  shell(P, v(0, -0.06, -0.02), Y, prof(0.245), [flank(1), flank(-1)], "plating", { t: 0.035, seg: 0.36 });
  shell(P, v(0, -0.06, -0.02), Y, [[-0.02, 0.32], [0.09, 0.34], [0.16, 0.31], [0.235, 0.19], [0.25, 0.13]], [[2.45, Math.PI * 2 - 2.45]], "secondary", { t: 0.035, seg: 0.4 });
  shell(P, v(0, -0.06, 0.0), Y, [[0.125, 0.355], [0.15, 0.35], [0.24, 0.19], [0.255, 0.13]], [[-0.85, 0.85]], "plating", { t: 0.04, seg: 0.34 });
  // Visor: a glass band wrapped under the brow; the chin below it.
  shell(P, v(0, -0.06, 0.0), Y, [[0.06, 0.335], [0.13, 0.335]], [[-0.8, 0.8]], "visor", { t: 0.05, seg: 0.34, bevel: 0.004 });
  shell(P, v(0, -0.06, 0.0), Y, [[-0.03, 0.27], [0.01, 0.33], [0.055, 0.345]], [[-0.62, 0.62]], "secondary", { t: 0.04, seg: 0.42 });
  // Crown: a slate ring, a hatch, two lifting lugs.
  lathe(P, v(0, 0.17, -0.02), Y, [[0, 0.135], [0.025, 0.125], [0.03, 0.1]], "trim", { n: 14 });
  cbox(P, v(0, 0.21, -0.02), 0.13, 0.03, 0.15, "plating", { ch: 0.012 });
  // Tail: a louvre bank between the rear hips and an exhaust stub.
  louvres(P, v(0, 0.02, -0.375), v(-1, 0, 0), v(0, 1, 0), 0.2, 0.09, 4, "mechanical");
  // Left flank: a finned cell pack with the slug gun slung under it.
  cbox(P, v(0.345, 0.05, 0.0), 0.07, 0.11, 0.2, "mechanical", { ch: 0.02 });
  for (let k = 0; k < 4; k++) cbox(P, v(0.385, 0.05, -0.07 + k * 0.047), 0.03, 0.1, 0.02, "dark", { ch: 0.006 });
  cbox(P, v(0.16, -0.075, 0.3), 0.09, 0.085, 0.16, "secondary", { ch: 0.02 });
  lathe(P, v(0.16, -0.08, 0.37), v(0, 0, 1), [[0, 0.02], [0.13, 0.02], [0.13, 0.03], [0.19, 0.03], [0.19, 0.016]], "dark", { n: 7 });
  // Cutter arm, right: a boxed beam to the hub, a ram along it, the motor, and a guard round the disc's back.
  const hub = v(MID_SAW_X, MID_SAW_Y, MID_SAW_Z), out = -0.055;
  prism(P, v(MID_SAW_X + out, 0.0, 0.2), v(MID_SAW_X + out, MID_SAW_Y, MID_SAW_Z + 0.03), octRing(0.026, 0.05, 0.016), "secondary", Y, octRing(0.022, 0.034, 0.012));
  tube(P, [v(MID_SAW_X + out, 0.075, 0.22), v(MID_SAW_X + out, 0.045, 0.52)], 0.014, "detail", { n: 5 });
  lathe(P, hub.clone().add(v(-0.115, 0, 0)), X, [[0, 0.035], [0.02, 0.055], [0.075, 0.055], [0.085, 0.03]], "dark", { n: 8 });
  // The guard: a white arc over the disc's rear top, held by the arm (angles from straight back, up).
  const g = MID_SAW_R + 0.028;
  shell(P, hub.clone().add(v(-0.045, 0, 0)), X, [[0, g + 0.012], [0.012, g + 0.026], [0.078, g + 0.026], [0.09, g + 0.012]], [[-0.15, 1.95]], "plating", { t: 0.026, seg: 0.36, up: v(0, 1, 0), hollow: true });
  // Mast with its box, back left (the blinking tip is drawn apart).
  cbox(P, v(0.17, H * 0.62, -0.16), 0.06, 0.09, 0.06, "dark", { ch: 0.015 });
  tube(P, [v(0.17, H * 0.7, -0.16), v(0.17, H * 0.7 + 0.33, -0.16)], 0.009, "dark", { n: 4, rEnd: 0.004 });
  mirrored((s) => plate(P, v(s * 0.115, 0.187, 0.14), v(1, 0, 0), v(0, 0.5, -0.87), 0.06, 0.03, 0.004, "trim", { bevel: 0 }));
  return bake(P, ROBOT_PAINT, { k: 0.7, y0: -0.14, y1: 0.05 });
}
