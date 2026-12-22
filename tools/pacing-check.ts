// Headless checks of the pacing of fights (src/expedition/pacing.ts) and the sources that ask it. Run: npx tsx tools/pacing-check.ts
// - A group is let in when there is room, one at a time, a big one only when little else is going on.
// - A heavy fight earns a breather in which nobody comes; a skirmish doesn't. Nobody is held for ever.
// - Roaming packs, lances and columns that aren't let in keep their distance and still come if the mech walks into them.
// - A simulated ten minutes out: fights never stack past the room by more than one group, and there are lulls.
import { Pacing, PACE_DEFAULTS, POINTS, WALKED_IN } from "../src/expedition/pacing";
import { ThreatField, THREAT_DEFAULTS, packPoints } from "../src/expedition/threats";
import { LanceField, LANCE_DEFAULTS } from "../src/expedition/lances";
import { WarColumns, COLUMN_DEFAULTS } from "../src/expedition/warColumns";
import { DEPTH_DEFAULTS } from "../src/expedition/depth";

const problems: string[] = [];
const must = (ok: boolean, msg: string) => { if (!ok) problems.push(msg); };
const DT = 1 / 30;
const V = { ...PACE_DEFAULTS, ...THREAT_DEFAULTS, ...LANCE_DEFAULTS, ...COLUMN_DEFAULTS, ...DEPTH_DEFAULTS };

{ // Room, gap, one bigger than the room.
  const p = new Pacing({ ...V });
  const run = (s: number, load: number) => { for (let t = 0; t < s; t += DT) p.update(DT, load, 0, true); };
  run(1, 0);
  must(p.admit("raid", 90), "a raid bigger than the room was refused with nothing going on");
  must(p.admit("raid", 90), "a group already let in was refused");
  must(!p.admit("b", 5), "a second group was let in in the same breath");
  run(V.paceGap + 0.5, 90);
  must(!p.admit("b", 5), "a group joined a fight past the room");
  p.arrived("raid"); run(9, 90);
  must(p.due === 0, "a group that arrived still counts as coming");
  // The fight thins out: room again for a small one, not yet for a big one.
  run(1, 30);
  must(!p.admit("c", 50), "a 50-point group joined 30 points in a room of 60");
  must(p.admit("b", 20), "a 20-point group was refused beside 30 in a room of 60");
}
{ // Breathers.
  const p = new Pacing({ ...V });
  const run = (s: number, load: number) => { for (let t = 0; t < s; t += DT) p.update(DT, load, 0, true); };
  run(10, 10); run(3, 0);
  must(p.breather === 0 && !p.events.length, "a skirmish earned a breather");
  run(20, 60); run(2.2, 0);
  must(p.events.length === 1 && p.breather > V.paceBreather, `a full fight earned ${p.breather.toFixed(1)} s and ${p.events.length} notes`);
  must(!p.admit("x", 1), "a group was let in during the breather");
  run(V.paceBreatherBig + 1, 0);
  must(p.admit("x", 1), "nobody let in after the breather");
  // Held for ever? One survivor at 40 points and someone asking every tick.
  const q = new Pacing({ ...V });
  let t = 0; for (; t < 200; t += DT) { q.update(DT, 40, 0, true); if (t > 1 && q.admit("y", 50)) break; }
  must(t > V.paceHoldMax * 0.9 && t < V.paceHoldMax + 5, `a refused group was let in after ${t.toFixed(0)} s (want about ${V.paceHoldMax})`);
  const b = new Pacing({ ...V }); let n = 0;
  for (t = 0; t < V.paceQuiet * 2.5; t += DT) { b.update(DT, 0, 0, true); if (b.bored()) n++; }
  must(n === 2, `bored ${n} times in two and a half quiets`);
  const off = new Pacing({ ...V, paceOn: 0 }); off.update(DT, 500, 0, true);
  must(off.admit("z", 500) && !off.bored(), "switched off it still holds or sends groups");
}
{ // Sources refused: they stay out, unless walked into.
  const no = () => false;
  const me = { x: 0, z: 0, out: true, loud: true, danger: 0, gate: no, standoff: V.paceStandoff };
  const th = new ThreatField({ ...V, raidEvery: 5, raidFirst: 5, lanceRaidShare: 0, lanceFirstShare: 0 } as never, 3);
  const la = new LanceField({ ...V }, 3), co = new WarColumns({ ...V }, 3);
  co.place(300, 0, 4, 0, 0).sent = false; la.place(0, 300, 2, me, 0);
  const near = { pack: 1e9, lance: 1e9, col: 1e9 }; let engaged = 0;
  for (let t = 0; t < 120; t += DT) {
    engaged += th.update(DT, me).filter((e) => e.type === "engage" || e.type === "raid").length + la.update(DT, me).length + co.update(DT, me).length;
    for (const q of th.packs) near.pack = Math.min(near.pack, Math.hypot(q.x, q.z));
    for (const q of la.lances) near.lance = Math.min(near.lance, Math.hypot(q.x, q.z));
    for (const q of co.cols) near.col = Math.min(near.col, Math.hypot(q.x, q.z));
  }
  must(engaged === 0, `${engaged} groups came though none was let in`);
  must(near.pack > V.roamEngage && near.lance > V.lanceEngage && near.col > V.colEngage * WALKED_IN, `held groups came as near as ${JSON.stringify(near)}`);
  const q = th.packs.find((k) => k.state === "hunt");
  must(!!q, "no pack hunting to walk into");
  if (q) { const at = { ...me, x: q.x + V.roamEngage * WALKED_IN * 0.9, z: q.z }; must(th.update(DT, at).some((e) => e.type === "engage"), "walking into a held pack didn't start the fight"); }
}
// Ten minutes out at a few depths, with a mech that clears 2 points a second: how the load goes, against no pacing.
function tenMinutes(on: number, danger: number, seed: number) {
  const v = { ...V, paceOn: on }, p = new Pacing(v);
  const th = new ThreatField(v as never, seed), la = new LanceField(v, seed + 1), co = new WarColumns(v, seed + 2);
  co.danger = () => danger;
  const field: number[] = []; const loads: number[] = []; let x = 0, waves = 0;
  for (let t = 0; t < 600; t += DT) {
    x += 2 * DT;
    const load = field.reduce((a, b) => a + b, 0);
    p.update(DT, load, danger, true);
    if (p.bored()) th.pull({ x, z: 0, out: true, loud: false });
    const me = { x, z: 0, out: true, loud: load > 0, danger, gate: p.admit, standoff: v.paceStandoff };
    const inn = (id: string, w: number) => { p.arrived(id); field.push(w); waves++; };
    for (const e of th.update(DT, me)) if (e.type === "engage") { inn(e.pack.id, packPoints(e.pack)); e.pack.n = 0; }
      else if (e.type === "mechRaid") la.hunt(e.first ? "scout" : "raid", me, 340, 390);
    for (const e of la.update(DT, me)) { inn(e.lance.id, e.lance.n * POINTS.mech); e.lance.n = 0; }
    for (const e of co.update(DT, me)) { inn(e.col.id, e.col.kinds.length * POINTS.vehicle); e.col.kinds.length = 0; }
    let kill = 2 * DT; while (kill > 0 && field.length) { const k = Math.min(kill, field[0]); field[0] -= k; kill -= k; if (field[0] <= 1e-6) field.shift(); }
    loads.push(load);
  }
  loads.sort((a, b) => a - b);
  return { waves, quiet: loads.filter((l) => l < 2).length / loads.length, top: loads[loads.length - 1], p90: loads[Math.floor(loads.length * 0.9)] };
}
for (const danger of [0.1, 0.5, 1]) {
  const avg = (on: number) => { const r = [5, 6, 7, 8].map((s) => tenMinutes(on, danger, s)); const m = (k: "waves" | "quiet" | "top" | "p90") => r.reduce((a, b) => a + b[k], 0) / r.length; return { waves: m("waves"), quiet: m("quiet"), top: m("top"), p90: m("p90") }; };
  const a = avg(0), b = avg(1);
  console.log(`danger ${danger}: without ${a.waves.toFixed(0)} groups, most ${a.top.toFixed(0)}, quiet ${(a.quiet * 100).toFixed(0)}% · paced ${b.waves.toFixed(0)} groups, most ${b.top.toFixed(0)}, quiet ${(b.quiet * 100).toFixed(0)}%`);
  must(b.top <= a.top * 1.05 + 5, `danger ${danger}: pacing made the worst moment worse`);
  must(b.waves >= 6, `danger ${danger}: only ${b.waves} groups in ten minutes`);
}
if (problems.length) { console.error("pacing check FAILED:\n" + problems.map((p) => " - " + p).join("\n")); process.exit(1); }
console.log("pacing check passed");
