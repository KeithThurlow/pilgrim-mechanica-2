// The tank, in code: a low faceted hull between two real track runs, a raked glacis with spare links on it, spaced
// skirts, an engine deck. The convoy's escorts and later the rival military drive it. Follows the kind's own numbers;
// the turret's place is the sim's.
import { Piece, cbox, lathe, louvres, mirrored, prim, tube, v, type V3 } from "../../look/modelKit";
import type { CarValues } from "../car";
import type { RigLayout } from "./index";
import { across, bar, rigFrame, sidePanel } from "./rigKit";

const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1);
const TRACK_W = 0.6;

/** A track as links along its closed loop round idler, road wheels and sprocket. */
function track(P: Piece, x: number, loop: V3[], pitch: number) {
  const pts = [...loop, loop[0]], len: number[] = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = len[len.length - 1], n = Math.round(total / pitch), a = v(0, 0, 0), b = v(0, 0, 0);
  const at = (d: number, out: V3) => { d = (d + total) % total; let i = 1; while (len[i] < d) i++; return out.copy(pts[i - 1]).lerp(pts[i], (d - len[i - 1]) / (len[i] - len[i - 1])); };
  for (let i = 0; i < n; i++) {
    at((i / n) * total + pitch * 0.42, a); at((i / n) * total - pitch * 0.42, b);
    const d = a.clone().sub(b).normalize(), up = v(0, d.z, -d.y), h = i % 2 ? 0.045 : 0.034, hw = TRACK_W / 2;
    prim(P, [-hw, hw].map((s) => [b.clone().addScaledVector(up, -h), a.clone().addScaledVector(up, -h), a.clone().addScaledVector(up, h), b.clone().addScaledVector(up, h)].map((q) => q.setX(x + s))), i % 2 ? "dark" : "mechanical");
  }
}

export function tank(val: CarValues): RigLayout {
  const { T, R, hubY, ground, zF, zR, axles } = rigFrame(val), P = new Piece("tank");
  const front = zF + 1.0, back = zR - 0.8, belly = hubY + 0.05, top = belly + 1.0, mid = (front + back) / 2;
  const hw = T - TRACK_W - 0.1, full = T + TRACK_W;

  // Hull tub and glacis in one profile; the upper hull runs out over the tracks.
  across(P, [[back + 0.25, belly + 0.1], [back + 0.6, belly - 0.12], [front - 0.8, belly - 0.12], [front - 0.12, belly + 0.38], [front - 0.45, belly + 0.62], [back + 0.1, belly + 0.62]], -hw / 2, hw / 2, "mechanical", 0.05);
  across(P, [[back + 0.12, belly + 0.56], [front - 0.3, belly + 0.56], [front - 0.42, belly + 0.7], [front - 1.75, top], [back + 0.35, top], [back + 0.12, top - 0.2]], -full / 2 + 0.03, full / 2 - 0.03, "plating", 0.09);
  // Glacis: two applique plates, driver's visor and hatch, a rack of spare links.
  const gl = Math.atan2(top - belly - 0.7, 1.33);
  const onGlacis = (k: number, off: number) => [front - 0.42 - 1.33 * k + Math.sin(gl) * off, belly + 0.7 + (top - belly - 0.7) * k + Math.cos(gl) * off] as const;
  mirrored((s) => { const [z, y] = onGlacis(0.5, 0.04); cbox(P, v(s * full * 0.27, y, z), full * 0.36, 0.07, 1.0, s > 0 ? "secondary" : "plating", { ch: 0.03, rx: gl }); });
  { const [z, y] = onGlacis(0.72, 0.1); cbox(P, v(0, y, z), 0.5, 0.16, 0.34, "mechanical", { ch: 0.05, rx: gl }); cbox(P, v(0, y + 0.03, z + 0.17), 0.36, 0.08, 0.05, "visor", { ch: 0.015 }); }
  for (let i = 0; i < 4; i++) { const [z, y] = onGlacis(0.32, 0.12); cbox(P, v(-full * 0.36 + i * 0.17, y, z), 0.15, 0.09, 0.5, "dark", { ch: 0.02, rx: gl }); }
  { const [z, y] = onGlacis(0.12, 0.02); cbox(P, v(0, y, z), full * 0.9, 0.05, 0.12, "trim", { ch: 0.015, rx: gl }); }

  // Engine deck: raised grilles, a fan ring, exhausts out of the back plate, a stowed cable.
  for (const s of [1, -1]) { cbox(P, v(s * hw * 0.26, top + 0.03, back + 0.95), hw * 0.42, 0.07, 0.95, "secondary", { ch: 0.03 }); louvres(P, v(s * hw * 0.26, top + 0.07, back + 0.95), X, Z, hw * 0.34, 0.8, 6, "dark"); }
  mirrored((s) => {
    lathe(P, v(s * hw * 0.3, belly + 0.46, back + 0.2), v(0, 0.1, -1), [[0, 0.13], [0.22, 0.13], [0.23, 0.09], [0.12, 0.08]], "dark", { n: 9 });
    cbox(P, v(s * (hw / 2 + 0.05), top + 0.13, back + 0.7), 0.5, 0.26, 0.75, s > 0 ? "secondary" : "mechanical", { ch: 0.06 });
    cbox(P, v(s * hw * 0.4, belly + 0.82, back + 0.12), 0.3, 0.12, 0.06, "dark", { ch: 0.03 });
    // Lamps in guards on the fenders.
    cbox(P, v(s * hw * 0.38, belly + 0.84, front - 0.5), 0.26, 0.2, 0.2, "dark", { ch: 0.05 });
    lathe(P, v(s * hw * 0.38, belly + 0.85, front - 0.41), Z, [[0, 0.075], [0.03, 0.075], [0.04, 0.06]], "lighting", { n: 9 });
    bar(P, [s * hw * 0.38 - 0.15, belly + 0.7, front - 0.36], [s * hw * 0.38 - 0.15, belly + 0.98, front - 0.36], 0.018, "dark");
    bar(P, [s * hw * 0.38 + 0.15, belly + 0.7, front - 0.36], [s * hw * 0.38 + 0.15, belly + 0.98, front - 0.36], 0.018, "dark");
    // Tow hooks, and a tow cable along one side of the deck.
    cbox(P, v(s * hw * 0.3, belly + 0.32, front - 0.12), 0.1, 0.18, 0.22, "detail", { ch: 0.03 });

    // Running gear: idler, sprocket, return rollers, the track round them all.
    const x = s * T / 2, iy = hubY + 0.16, sy = hubY + 0.16, zi = front - 0.36, zs = back + 0.36;
    lathe(P, v(x - 0.2, iy, zi), X, [[0, 0.22], [0.03, 0.27], [0.37, 0.27], [0.4, 0.22]], "mechanical", { n: 12 });
    lathe(P, v(x - 0.2, sy, zs), X, [[0, 0.2], [0.03, 0.28], [0.37, 0.28], [0.4, 0.2]], "dark", { n: 9 });
    lathe(P, v(x + (s > 0 ? 0.2 : -0.2), sy, zs), v(s, 0, 0), [[0, 0.16], [0.08, 0.14], [0.1, 0.08]], "detail", { n: 9 });
    for (const a of axles.slice(0, -1)) { const z = a.z - (axles[0].z - axles[1].z) / 2; lathe(P, v(x - 0.16, hubY + R + 0.02, z), X, [[0, 0.08], [0.32, 0.08]], "dark", { n: 7 }); }
    const loop: V3[] = [], ring = (z: number, y: number, r: number, a0: number, a1: number) => { for (let i = 0; i <= 5; i++) { const a = a0 + ((a1 - a0) * i) / 5; loop.push(v(x, y + Math.cos(a) * r, z + Math.sin(a) * r)); } };
    ring(zi, iy, 0.31, 0, 2.3); // over the idler and down
    loop.push(v(x, ground + 0.05, zF + 0.12), v(x, ground + 0.05, zR - 0.12));
    ring(zs, sy, 0.32, Math.PI * 2 - 2.3, Math.PI * 2);
    track(P, x, loop, 0.17);

    // Skirts: spaced plates on hangers, one from another vehicle, the last one short.
    const len = front - back - 1.1, n = 5, pl = len / n;
    for (let i = 0; i < n; i++) sidePanel(P, s, full / 2 + 0.05, hubY + R - (i === 0 ? 0.0 : 0.05), back + 0.55 + pl * (i + 0.5), pl - 0.05, i === 0 ? 0.42 : 0.58, (i + (s > 0 ? 1 : 3)) % 5 === 0 ? "detail" : i % 2 ? "secondary" : "plating", 0.07, 0.07);
    cbox(P, v(s * (full / 2 + 0.04), top - 0.32, mid - 0.1), 0.08, 0.07, len, "dark", { ch: 0.02 });
    // Front and rear mudflaps.
    cbox(P, v(x, belly + 0.6, front - 0.18), TRACK_W, 0.05, 0.42, "secondary", { ch: 0.02, rx: 0.5 });
  });
  tube(P, [v(-full * 0.46, top + 0.03, back + 0.6), v(-full * 0.46, top + 0.03, mid - 0.4), v(-full * 0.4, top + 0.03, mid + 0.1)], 0.03, "detail", { n: 5, bend: 0.1 });

  const tz = mid + 0.15;
  lathe(P, v(0, top - 0.02, tz), Y, [[0, 1.02], [0.12, 1.02], [0.2, 0.92]], "dark", { n: 22 });
  return { body: P, turrets: [{ at: [0, top + 0.2, tz], gun: "tank" }], lamps: [hw * 0.38, belly + 0.85, front - 0.36, hw * 0.4, belly + 0.82, back + 0.1], grime: [hubY - 0.3, top] };
}
