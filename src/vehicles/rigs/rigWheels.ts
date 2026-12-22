// The code-built vehicles' wheels, about the hub, axle along x: an off-road tyre on a dished steel rim, and the tank's
// road wheel (its track is part of the hull, tank.ts). The outside faces `side`.
import { Piece, cbox, lathe, v, prim } from "../../look/modelKit";

export function rigWheel(R: number, width: number, side: 1 | -1): Piece {
  const P = new Piece("rig-wheel"), h = width / 2, A = v(side, 0, 0), c = (t: number) => v(side * t, 0, 0);
  lathe(P, c(0), A, [[-h * 0.8, R * 0.58], [-h, R * 0.72], [-h * 0.86, R * 0.92], [-h * 0.6, R * 0.965], [h * 0.6, R * 0.965], [h * 0.86, R * 0.92], [h, R * 0.72], [h * 0.8, R * 0.58]], "dark", { n: 20 });
  // Tread blocks, staggered left and right.
  const n = 15;
  for (let i = 0; i < n * 2; i++) {
    const s = i % 2 ? 1 : -1, a = (i / (n * 2)) * Math.PI * 2, da = (Math.PI / n) * 0.5, r0 = R * 0.93, r1 = R;
    const pt = (x: number, r: number, q: number) => v(x, Math.cos(q) * r, Math.sin(q) * r);
    prim(P, [s * h * 0.06, s * h * 0.9].map((x, k) => { const sk = k * 0.1; return [pt(x, r0, a - da + sk), pt(x, r0, a + da + sk), pt(x, r1 - k * R * 0.02, a + da * 0.75 + sk), pt(x, r1 - k * R * 0.02, a - da * 0.75 + sk)]; }), "dark");
  }
  // Rim: a lip, a dished disc, the hub and its bolts.
  lathe(P, c(0), A, [[-h * 0.7, R * 0.5], [h * 0.82, R * 0.6], [h * 0.95, R * 0.58], [h * 0.92, R * 0.5], [h * 0.45, R * 0.42], [h * 0.4, R * 0.26]], "secondary", { n: 16, secs: ["mechanical", "detail", "secondary", "secondary", "mechanical"] });
  lathe(P, c(h * 0.35), A, [[0, R * 0.27], [h * 0.45, R * 0.24], [h * 0.7, R * 0.17], [h * 0.78, R * 0.1]], "mechanical", { n: 10 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cbox(P, v(side * h * 0.5, Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35), h * 0.3, R * 0.09, R * 0.09, i ? "detail" : "trim", { ch: 0.01, rx: 0 }); }
  return P;
}

export function rigRoadWheel(R: number, width: number, side: 1 | -1): Piece {
  const P = new Piece("rig-road-wheel"), h = width / 2, A = v(side, 0, 0);
  // Two discs with a gap for the guide horns.
  for (const s of [-1, 1]) lathe(P, v(side * s * h * 0.56, 0, 0), A, [[-h * 0.4, R * 0.8], [-h * 0.36, R * 0.96], [h * 0.36, R * 0.96], [h * 0.4, R * 0.8]], "dark", { n: 16 });
  lathe(P, v(side * h * 0.9, 0, 0), A, [[0, R * 0.8], [h * 0.12, R * 0.78], [-h * 0.05, R * 0.6], [h * 0.0, R * 0.34], [h * 0.22, R * 0.3], [h * 0.26, R * 0.18]], "secondary", { n: 14, secs: ["detail", "secondary", "mechanical", "mechanical", "detail"] });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; cbox(P, v(side * h * 0.93, Math.cos(a) * R * 0.48, Math.sin(a) * R * 0.48), h * 0.16, R * 0.16, R * 0.16, i ? "dark" : "trim", { ch: 0.01 }); }
  return P;
}
