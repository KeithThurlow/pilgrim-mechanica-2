// The party bus (Keith 2026-10-29: an old coach full of bandits, lit up and loud), in code: a chamfered coach body in
// faded teal over a rust skirt, a recessed window band with some panes plated over, a slatted windscreen and ram,
// loudspeaker stacks and stowage on the roof, the back door hanging open. Its bulbs are drawn apart (carBody.ts).
import { Piece, cbox, lathe, louvres, mirrored, plate, prim, v, type Section } from "../../look/modelKit";
import type { CarValues } from "../car";
import type { RigLayout } from "./index";
import { across, bar, jerrycan, mudguard, rigFrame, sidePanel } from "./rigKit";

const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1);

/** Where the coach's shell is, for the bulbs too. */
export function busFrame(val: CarValues) {
  const f = rigFrame(val), base = f.hubY + f.R * 0.4, floor = base + 0.25;
  const front = f.zF + 1.6, back = f.zR - 1.9;
  return { ...f, base, floor, w: f.T * 1.02, front, back, mid: (front + back) / 2, roof: floor + 2.3, H: 2.3 };
}

export function partyBus(val: CarValues): RigLayout {
  const { T, R, hubY, axles, base, floor, w, front, back, mid, roof, H } = busFrame(val), P = new Piece("party-bus"), len = front - back;
  mirrored((s) => cbox(P, v(s * T * 0.2, base, mid), 0.16, 0.3, len - 0.4, "dark", { ch: 0.03 }));
  for (const a of axles) { bar(P, [-T / 2 + 0.2, hubY, a.z], [T / 2 - 0.2, hubY, a.z], 0.08, "dark"); cbox(P, v(0, hubY, a.z), 0.36, 0.3, 0.36, "dark", { ch: 0.08 }); }

  // The coach: one section carried front to back; chamfered roof edges, sides tucked in at the skirt and over the windows.
  const sec = (z: number, k: number, d = 0) => ([[-0.46, 0], [0.46, 0], [0.5, 0.18], [0.5, 1.12], [0.485, 1.92], [0.4, H], [-0.4, H], [-0.485, 1.92], [-0.5, 1.12], [-0.5, 0.18]] as const).map(([x, y]) => v(x * w * k, floor + y, z + d * y));
  prim(P, [sec(back, 0.95), sec(back + 0.12, 1), sec(front - 0.3, 1, -0.05), sec(front, 0.9, -0.09)], "plating");
  // Roof: a pale strip, ribs, two hatches.
  cbox(P, v(0, roof + 0.02, mid - 0.1), w * 0.74, 0.06, len * 0.93, "lighting", { ch: 0.03 });
  for (let i = 0; i < 7; i++) cbox(P, v(0, roof + 0.05, back + 0.6 + (i * (len - 1.4)) / 6), w * 0.76, 0.04, 0.08, "detail", { ch: 0.015 });

  mirrored((s) => {
    const x = w / 2;
    // Skirt in panels between the wheels, arches, a stripe.
    const stops = [back + 0.1, ...axles.map((a) => a.z).reverse(), front - 0.2];
    for (let i = 0; i + 1 < stops.length; i++) {
      const a = stops[i] + (i ? R + 0.28 : 0), b = stops[i + 1] - (i + 2 < stops.length ? R + 0.28 : 0), n = Math.max(1, Math.round((b - a) / 1.3));
      if (b - a > 0.25) for (let k = 0; k < n; k++) sidePanel(P, s, x - 0.02, floor + 0.02, a + ((b - a) * (k + 0.5)) / n, (b - a) / n - 0.04, 0.62, (k + i) % 3 === 1 ? "mechanical" : "secondary", 0.06, 0.05);
    }
    for (const a of axles) mudguard(P, s, T, R, hubY, a.z, 0.6, "dark");
    cbox(P, v(s * (x + 0.005), floor + 0.78, mid), 0.03, 0.13, len * 0.93, "trim", { ch: 0.01 });
    // Window band: dark glass sunk behind pillars, some panes plated or slatted over, a gutter above.
    const n = Math.floor((len - 1.9) / 1.05), z0 = back + 1.1, pw = (len - 1.9) / n;
    cbox(P, v(s * (x * 0.985), floor + 1.5, z0 + (n * pw) / 2), 0.05, 0.72, n * pw, "visor", { ch: 0.015 });
    for (let i = 0; i <= n; i++) sidePanel(P, s, x * 0.985, floor + 1.5, z0 + i * pw, 0.12, 0.8, "plating", 0.06);
    for (const y of [1.12, 1.89]) sidePanel(P, s, x * 0.985, floor + y, z0 + (n * pw) / 2, n * pw + 0.12, 0.09, "plating", 0.07);
    for (let i = 0; i < n; i++) {
      const z = z0 + (i + 0.5) * pw, k = (i + (s > 0 ? 0 : 1)) % 3;
      if (k === 0) sidePanel(P, s, x + 0.015, floor + 1.5, z, pw * 0.96, 0.7, i % 2 ? "secondary" : "mechanical", 0.04);
      else if (k === 1) for (const y of [1.3, 1.5, 1.7]) sidePanel(P, s, x + 0.02, floor + y, z, pw * 0.9, 0.06, "detail", 0.03, 0.4);
    }
    // Patches of other vehicles' paint.
    sidePanel(P, s, x - 0.01, floor + 0.6, mid + s * 1.4, 1.1, 0.66, "detail", 0.04);
    // Speaker stacks at the corners of the roof: horn over cone.
    for (const [z, f] of [[front - 1.1, 1], [back + 1.2, -1]] as const) {
      cbox(P, v(s * w * 0.27, roof + 0.5, z), 0.64, 0.92, 0.52, "dark", { ch: 0.05 });
      lathe(P, v(s * w * 0.27, roof + 0.3, z + f * 0.255), v(0, 0, f), [[0, 0.25], [0.035, 0.25], [0.035, 0.21], [-0.04, 0.08], [0.0, 0.05]], "mechanical", { n: 14, secs: ["detail", "detail", "mechanical", "detail"] });
      lathe(P, v(s * w * 0.27, roof + 0.74, z + f * 0.255), v(0, 0, f), [[0, 0.14], [0.03, 0.14], [0.03, 0.11], [-0.03, 0.04]], "mechanical", { n: 10, secs: ["detail", "detail", "mechanical"] });
    }
    bar(P, [s * w * 0.42, roof + 0.3, back + 0.6], [s * w * 0.42, roof + 0.3, front - 0.7], 0.028, "mechanical");
    for (let i = 0; i < 5; i++) { const z = back + 0.6 + (i * (len - 1.3)) / 4; bar(P, [s * w * 0.42, roof - 0.1, z], [s * w * 0.42, roof + 0.3, z], 0.024, "mechanical"); }
    // Exhausts up the back corners.
    lathe(P, v(s * (w / 2 - 0.12), floor + 0.1, back - 0.06), Y, [[0, 0.07], [H + 0.45, 0.07], [H + 0.6, 0.055]], "dark", { n: 8 });
    lathe(P, v(s * (w / 2 - 0.12), floor + 0.7, back - 0.06), Y, [[0, 0.09], [0.03, 0.115], [0.9, 0.115], [0.93, 0.09]], "mechanical", { n: 8 });
    // Head and tail lamps.
    cbox(P, v(s * w * 0.38, floor + 0.35, front - 0.01), 0.36, 0.3, 0.12, "dark", { ch: 0.05 });
    lathe(P, v(s * w * 0.38, floor + 0.35, front + 0.04), Z, [[0, 0.1], [0.03, 0.1], [0.04, 0.08]], "lighting", { n: 10 });
    cbox(P, v(s * w * 0.38, floor + 0.35, back - 0.02), 0.24, 0.16, 0.06, "dark", { ch: 0.03 });
  });

  // Face: a raked windscreen in two panes behind slats, the destination board, a grille.
  mirrored((s) => cbox(P, v(s * w * 0.215, floor + 1.42, front - 0.11), w * 0.4, 0.84, 0.06, "visor", { ch: 0.03, rx: -0.09 }));
  for (let i = 0; i < 4; i++) cbox(P, v(0, floor + 1.14 + i * 0.2, front - 0.04 - i * 0.018), w * 0.84, 0.045, 0.07, "mechanical", { ch: 0.012, rx: 0.35 });
  cbox(P, v(0, floor + 1.98, front - 0.14), w * 0.66, 0.26, 0.1, "dark", { ch: 0.04, rx: -0.09 });
  for (let i = 0; i < 7; i++) cbox(P, v(-w * 0.24 + i * w * 0.08, floor + 1.98, front - 0.085), w * (i % 3 ? 0.05 : 0.03), 0.12, 0.02, "trim", { ch: 0.006, rx: -0.09 });
  cbox(P, v(0, floor + 0.38, front - 0.02), w * 0.46, 0.44, 0.08, "dark", { ch: 0.04 });
  louvres(P, v(0, floor + 0.38, front + 0.022), X, Y, w * 0.4, 0.34, 5, "detail");
  // The ram: a raked beam on struts with wedge teeth.
  cbox(P, v(0, base + 0.05, front + 0.34), w * 1.08, 0.46, 0.14, "secondary", { ch: 0.05, rx: 0.4 });
  cbox(P, v(0, base + 0.27, front + 0.32), w * 1.1, 0.07, 0.16, "trim", { ch: 0.02, rx: 0.4 });
  for (let i = 0; i < 6; i++) { const x = -w * 0.46 + (i * w * 0.92) / 5; across(P, [[front + 0.3, base - 0.12], [front + 0.86, base - 0.02], [front + 0.36, base + 0.2]], x - 0.05, x + 0.05, "detail", 0.02); }
  mirrored((s) => bar(P, [s * T * 0.2, base, front - 0.3], [s * T * 0.22, base, front + 0.3], 0.07, "dark"));

  // Back: a dark way in, the door hanging open on one hinge, a ladder.
  cbox(P, v(w * 0.2, floor + 1.0, back - 0.005), 0.92, 1.85, 0.04, "visor", { ch: 0.03 });
  cbox(P, v(w * 0.5 + 0.35, floor + 0.98, back - 0.3), 0.9, 1.85, 0.07, "plating", { ch: 0.05, ry: -1.1, rz: 0.05 });
  plate(P, v(-w * 0.24, floor + 1.45, back - 0.012), v(-1, 0, 0), Y, 0.8, 0.6, 0.02, "visor", { bevel: 0.006 });
  mirrored((s) => bar(P, [-w * 0.24 + s * 0.22, floor + 0.15, back - 0.1], [-w * 0.24 + s * 0.22, roof + 0.3, back - 0.1], 0.024, "detail"));
  for (let i = 0; i < 8; i++) bar(P, [-w * 0.24 - 0.22, floor + 0.25 + i * 0.29, back - 0.1], [-w * 0.24 + 0.22, floor + 0.25 + i * 0.29, back - 0.1], 0.018, "detail");

  // On the rack: two tyres, a crate under a strap, cans, the pole for the ball.
  for (const [dy, dz] of [[0.09, -1], [0.38, -1.12]]) lathe(P, v(0.42, roof + dy, mid + dz), Y, [[0, R * 0.62], [0.03, R * 0.82], [0.24, R * 0.82], [0.27, R * 0.62], [0.2, R * 0.42], [0.07, R * 0.42]], "dark", { n: 14 });
  const crate: Section = "detail";
  cbox(P, v(-0.5, roof + 0.32, mid + 0.1), 0.85, 0.52, 0.7, crate, { ch: 0.05 });
  cbox(P, v(-0.5, roof + 0.33, mid + 0.1), 0.88, 0.55, 0.09, "dark", { ch: 0.05 });
  jerrycan(P, -0.62, roof + 0.05, mid - 0.7, "secondary"); jerrycan(P, -0.4, roof + 0.05, mid - 0.7, "mechanical");
  bar(P, [0, roof, mid + 1], [0, roof + 1.0, mid + 1], 0.035, "detail");
  return { body: P, turrets: [], lamps: [w * 0.38, floor + 0.35, front + 0.05, w * 0.38, floor + 0.35, back - 0.03], grime: [hubY - 0.2, floor + 0.7] };
}
