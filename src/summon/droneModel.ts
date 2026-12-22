// The attack drone's model: an armed quadcopter in the summoner's paint, 1.1 m across, forward +Z. A faceted pod in
// warm sand plate over gunmetal, a battery on its back, four forked arms to motors in half-ring guards, a twin gun
// slung under the nose with its magazine, landing skids. The rotors and the cyan eye are drawn apart (dronesDraw.ts).
import type * as THREE from "three/webgpu";
import { Piece, bake, cbox, lathe, louvres, mirrored, octRing, prim, prism, shell, tube, v, type Paint } from "../look/modelKit";
import { SUMMON_PAINT } from "./summonPaint";

const Y = v(0, 1, 0), Z = v(0, 0, 1);
/** Rotor hubs in the frame (m). */
export const HUB = 0.42;

const PAINT: Paint = {
  plating: SUMMON_PAINT.plate, secondary: 0x9a6b30, dark: SUMMON_PAINT.dark, mechanical: 0x4a4e55, detail: 0xa4aab0, trim: 0xe8dcc0, visor: 0x10151a, lighting: SUMMON_PAINT.eye,
};

export function droneFrame(): THREE.BufferGeometry {
  const P = new Piece("drone");
  const ring = (z: number, w: number, h: number, y = 0) => octRing(w, h, Math.min(w, h) * 0.45).map(([x, u]) => v(x, u + y, z));
  // Gunmetal belly, a plated back over it split at a seam, a dark nose for the eye.
  prim(P, [ring(-0.36, 0.09, 0.05), ring(-0.28, 0.16, 0.09, -0.01), ring(0.2, 0.17, 0.1, -0.01), ring(0.38, 0.1, 0.05)], "dark");
  prim(P, [ring(-0.37, 0.07, 0.03, 0.06), ring(-0.27, 0.15, 0.055, 0.065), ring(-0.04, 0.19, 0.065, 0.065)], "plating");
  prim(P, [ring(-0.015, 0.19, 0.065, 0.065), ring(0.2, 0.17, 0.06, 0.06), ring(0.37, 0.085, 0.03, 0.06)], "plating");
  // Battery pack, its strap and a vent; a pale stripe to tell which way it faces.
  cbox(P, v(0, 0.15, -0.16), 0.16, 0.07, 0.24, "mechanical", { ch: 0.02 });
  cbox(P, v(0, 0.152, -0.16), 0.175, 0.075, 0.04, "secondary", { ch: 0.02 });
  louvres(P, v(0, 0.187, -0.23), v(1, 0, 0), Z, 0.1, 0.05, 3, "dark");
  cbox(P, v(0, 0.122, 0.13), 0.045, 0.02, 0.2, "trim", { ch: 0.006 });
  tube(P, [v(0.06, 0.12, -0.3), v(0.07, 0.34, -0.38)], 0.007, "dark", { n: 4 });
  mirrored((s) => {
    for (const f of [1, -1]) {
      const hub = v(s * HUB, 0, f * HUB), out = v(s, 0, f).normalize();
      // A forked arm: two thin spars, a sleeve at the root.
      const root = v(s * 0.13, 0.02, f * 0.15), side = v(out.z, 0, -out.x);
      for (const k of [1, -1]) prism(P, root.clone().addScaledVector(side, k * 0.045), hub.clone().addScaledVector(side, k * 0.022).setY(0.02), octRing(0.014, 0.02, 0.006), "mechanical", Y);
      prism(P, root.clone().addScaledVector(out, -0.02), root.clone().addScaledVector(out, 0.12), octRing(0.07, 0.034, 0.018), "plating", Y);
      // Motor can, and a guard round the outer half of the rotor on two struts.
      lathe(P, hub.clone().setY(-0.03), Y, [[0, 0.045], [0.02, 0.062], [0.1, 0.062], [0.125, 0.04], [0.15, 0.018]], "mechanical", { n: 9, secs: ["dark", "mechanical", "plating", "detail"] });
      shell(P, hub.clone().setY(0.09), Y, [[0, 0.262], [0.01, 0.275], [0.05, 0.275], [0.06, 0.262]], [[Math.atan2(out.x, out.z) - 1.45, Math.atan2(out.x, out.z) + 1.45]], "plating", { t: 0.014, seg: 0.42, hollow: true });
      for (const k of [1, -1]) {
        const d = out.clone().multiplyScalar(Math.cos(0.8)).addScaledVector(side, k * Math.sin(0.8));
        prism(P, hub.clone().setY(0.03), hub.clone().addScaledVector(d, 0.266).setY(0.098), octRing(0.009, 0.012, 0.004), "dark", Y);
      }
    }
    // Twin barrels and a skid.
    lathe(P, v(s * 0.045, -0.15, 0.06), Z, [[0, 0.026], [0.22, 0.026], [0.22, 0.016], [0.42, 0.016], [0.42, 0.024], [0.47, 0.024]], "dark", { n: 7, secs: ["mechanical", "mechanical", "dark", "detail", "detail"] });
    tube(P, [v(s * 0.13, -0.07, 0.12), v(s * 0.17, -0.2, 0.14), v(s * 0.17, -0.2, -0.24), v(s * 0.13, -0.07, -0.2)], 0.011, "dark", { n: 4, bend: 0.04 });
  });
  cbox(P, v(0, -0.14, 0.05), 0.15, 0.09, 0.2, "dark", { ch: 0.02 });
  lathe(P, v(0, -0.16, -0.1), v(1, 0, 0), [[-0.05, 0.05], [-0.04, 0.065], [0.04, 0.065], [0.05, 0.05]], "secondary", { n: 9 });
  // The brow over the eye.
  cbox(P, v(0, 0.055, 0.375), 0.2, 0.018, 0.07, "plating", { ch: 0.006 });
  return bake(P, PAINT, { k: 0.35, grime: 0 });
}
