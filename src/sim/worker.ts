// The sim worker (plan docs/proposal-simworker.md): runs alongside the main thread's drawing. It holds the ground's copy
// (src/sim/groundMirror.ts), kept in step by the main thread's events and sampled for the parity check, and works out
// the terrain chunks' vertices from it (step 2: builds and patches, src/world/chunkFill.ts; 2b: the fine rows of the ground window under the detail patch). Step 3: the
// convoy's copy and the escorts beside it (src/sim/escortsRemote.ts), stepped inside the ground's events. Later steps
// move the robot swarm in here.
import { GroundMirror } from "./groundMirror";
import { chunkArrays, fillChunkRows, patchBlocks, PatchCache } from "../world/chunkFill";
import { convoyPoses } from "./escortsRemote";
import { snapshotTransfer } from "./robotsRemote";
import { infantryFrameTransfer } from "./infantryRemote";
import type { FromWorker, ToWorker } from "./messages";

let ground: GroundMirror | null = null;
let busy = 0;
// The patch caches (the ground under the dents per chunk vertex): a crater's redraw reads the crater lattice only.
const patchCache = new PatchCache();
const post = (m: FromWorker, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(m, transfer);

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  const t0 = performance.now();
  try {
    if (m.type === "init") { ground = new GroundMirror(m.ground); post({ type: "ready" }); return; }
    if (!ground) throw new Error(`${m.type} before init`);
    if (m.type === "ground") ground.apply(m.ground);
    else if (m.type === "chunk") {
      const q = m.req, a = chunkArrays(q.n, q.water);
      // Built again: its ground may have changed under the dents (as the main thread's chunk loses its cache).
      patchCache.seen(q.epoch);
      patchCache.drop(q.cx, q.cz);
      fillChunkRows(ground.field, q.cx, q.cz, q.n, q.size, a, 0, q.n + 1);
      const t: Transferable[] = [a.pos.buffer, a.nor.buffer, a.col.buffer, a.hs.buffer];
      if (a.wsA) t.push(a.wsA.buffer);
      post({ type: "chunk", res: { ...a, epoch: q.epoch, seq: q.seq, cx: q.cx, cz: q.cz, n: q.n, size: q.size } }, t);
    } else if (m.type === "patch") {
      const q = m.req, b = q.box;
      patchCache.seen(q.epoch);
      const blocks = patchBlocks(ground.field, b[0], b[1], b[2], b[3], q.n, q.size, patchCache, q.dentsOnly);
      post({ type: "patch", res: { ...q, blocks } }, blocks.flatMap((B) => [B.h.buffer, B.nor.buffer, B.col.buffer, B.ws.buffer]));
    } else if (m.type === "fine") {
      const q = m.req, f = q.f;
      let len = 0;
      for (const r of q.runs) len += r.i1 - r.i0 + 1;
      const heights = new Float32Array(len), field = ground.field;
      let o = 0;
      field.skin = true;
      for (const r of q.runs) { const z = r.j * f; for (let i = r.i0; i <= r.i1; i++) heights[o++] = field.height(i * f, z); }
      field.skin = false;
      post({ type: "fine", req: q, heights }, [heights.buffer]);
    } else if (m.type === "frame") {
      const rf = ground.robots?.frame() ?? null, robots = rf ? { ...rf, ms: ground.robots!.ms } : null;
      const inf = ground.infantry, infantry = inf ? { swarms: inf.frame(), ms: inf.ms } : null;
      const deaths = ground.deaths?.frame() ?? null;
      const heights = ground.heights(m.sample);
      const escorts = ground.escorts?.snapshot() ?? null, convoy = ground.convoy ? convoyPoses(ground.convoy) : null;
      busy += performance.now() - t0;
      const t: Transferable[] = [heights.buffer];
      if (escorts) t.push(escorts.buffer);
      if (convoy) t.push(convoy.buffer);
      if (robots) t.push(...snapshotTransfer(robots.snap));
      if (infantry) t.push(...infantryFrameTransfer(infantry.swarms));
      if (deaths) t.push(deaths.poses.buffer, deaths.thuds.buffer);
      post({ type: "frame", id: m.id, heights, ms: busy, escorts, convoy, robots, infantry, deaths }, t);
      busy = 0;
      return;
    }
  } catch (err) {
    post({ type: "error", message: err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err) });
  }
  busy += performance.now() - t0;
};
