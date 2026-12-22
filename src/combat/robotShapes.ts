// The robots' shared shapes: palette names, cables and the cutter's disc (the models: robotModels/). Keith's look (Keith 2026-11-01, restyled from the yellow construction look:
// "sci-fi modern tech ... white is the key plate feature, typically cylindrical in shape, mechanical aspects still
// squarish, pipes and things dangling"). White plates over dark grey mechanical bits; red eyes for seeking, blue for
// the weapons (lamps and beams are drawn apart, lit). Each body is one merged geometry (× its size, origin at the
// body centre, facing +Z, +X left) drawn instanced; the drawer tints each robot a little. Dangling cables are drawn
// by robotsDraw.ts (procedural sway, no physics).
import * as THREE from "three/webgpu";
import { ROBOT_PALETTE } from "./robotPalette";

export { ROBOT_PALETTE };
export const WHITE = ROBOT_PALETTE.plate, JOINT = ROBOT_PALETTE.joint, DARK = ROBOT_PALETTE.dark;
/** Ragdoll colours per kind (small, medium, big): body, legs. */
export const ROBOT_RAG: [number, number][] = [[WHITE, JOINT], [WHITE, JOINT], [WHITE, JOINT]];

/** A plain white-coloured geometry (tinted entirely by the instance colour). */
function white(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = g.index ? g.toNonIndexed() : g;
  geo.deleteAttribute("uv");
  const n = geo.getAttribute("position").count;
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return geo;
}

/** A round pipe from y 0 to 1, unit diameter (rams, rods, hoses, small legs). */
export function pipeGeometry(sides = 6): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, sides, 1);
  g.translate(0, 0.5, 0);
  return white(g);
}

/** The medium walker's cutter (× size): a toothed disc of radius 1, upright (spins about X), drawn lit in blue. */
export function sawGeometry(): THREE.BufferGeometry {
  const sh = new THREE.Shape(), teeth = 14;
  for (let t = 0; t < teeth; t++) {
    const a0 = (t / teeth) * Math.PI * 2, a1 = ((t + 0.6) / teeth) * Math.PI * 2;
    const p = (r: number, a: number) => [Math.cos(a) * r, Math.sin(a) * r] as const;
    const [x0, y0] = p(0.82, a0), [x1, y1] = p(1, a1);
    if (t === 0) sh.moveTo(x0, y0); else sh.lineTo(x0, y0);
    sh.lineTo(x1, y1);
  }
  sh.closePath();
  // A hole in the middle so it reads as a ring of energy.
  const hole = new THREE.Path();
  for (let t = 0; t <= 12; t++) { const a = -(t / 12) * Math.PI * 2; if (t === 0) hole.moveTo(Math.cos(a) * 0.45, Math.sin(a) * 0.45); else hole.lineTo(Math.cos(a) * 0.45, Math.sin(a) * 0.45); }
  sh.holes.push(hole);
  const disc = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 1 });
  disc.translate(0, 0, -0.02);
  disc.rotateY(Math.PI / 2);
  disc.deleteAttribute("uv");
  return disc;
}
