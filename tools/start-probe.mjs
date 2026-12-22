// Did moving code about change the game? Opens the convoy lab with each start flag on a served build, single-threaded, at a
// fixed step and with Math.random and the date pinned, and writes the game's state after 1 and 21 ticks as JSON. The same
// build gives the same file every time, so two builds that play the same give files that don't differ:
//   npx vite build --outDir /tmp/a && npx vite preview --outDir /tmp/a --port 5191     (the old commit; the new one likewise)
//   node tools/start-probe.mjs http://localhost:5191 a.json; node tools/start-probe.mjs http://localhost:5192 b.json; diff a.json b.json
// About 3 minutes for all of them; name flags after the file for some. Env: CHROME, JOBS (default 2).
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const [base, out, ...own] = process.argv.slice(2);
if (!base || !out) { console.error("usage: node tools/start-probe.mjs <address> <out.json> [flags ...]"); process.exit(1); }
// "" and walkoff play the demo; the rest stand still (?manual is added).
const FLAGS = own.length ? own : ["", "manual", "aboard", "deploy", "park", "drop", "hang", "out", "far", "lowfuel=20", "depth=1500", "pad", "nearcamp", "nearcamp=60",
  "crusher", "banditcamp", "clash", "fortress", "hub=200", "warband=4", "lance=1", "hulk=2", "siege=10", "hvt", "hvt=now&quest=bounty", "quest=tow", "quest=salvage",
  "onfoot", "onfoot&out", "onfoot&hub", "onfoot&pilotat=1,0,0", "onfoot&pilotat=b1,0.5", "out&loot=70", "out&items=3", "out&runthreat=900", "heli=200", "drop=rare,3",
  "drop=rare&siege=10", "field", "unlock=all&bank=300&bay", "inv=hull", "walkoff", "raid", "bigclose"];

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const states = {}, queue = [...FLAGS];

async function probe(flags) {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 } }), page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    let s = 1;
    Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    Date.now = () => 1700000000000;
  });
  const still = flags === "" || flags.startsWith("walkoff") ? flags : `${flags}&manual`;
  await page.goto(`${base}/labs/convoy/?webgl&norender&noworker&dt=0.0333&${still}`);
  const ticks = await page.evaluate(() => new Promise((done) => {
    const line = (name) => (window.__hud().match(new RegExp(`^${name}: .*$`, "m")) ?? [""])[0], round = (x) => Math.round(x * 1000) / 1000;
    const state = () => {
      const g = window.__loop, sim = window.__summons.player.sim;
      return {
        at: [sim.pos.x, sim.pos.y, sim.pos.z, sim.heading].map(round), expedition: g.exp.state, atRisk: g.exp.atRisk.map((a) => `${a.label}: ${a.amount ?? a.item?.id}`),
        bank: g.exp.bank.scrap, fuel: round(g.fuel.left), unlocks: g.unlocks.levels, robots: g.swarms.sw.count, contracts: line("contracts"), mech: line("mech"), pilot: line("pilot"),
      };
    };
    // One tick a frame (?dt); the "mech" line is there once the game's own first tick has run.
    const seen = [];
    let first = 0;
    const frame = () => {
      const tick = window.__app?.clock.tick ?? 0;
      if (!seen.length && window.__loop && window.__summons && /^mech: /m.test(window.__hud())) { first = tick; seen.push(state()); }
      else if (seen.length && tick - first >= 20) { window.__app.hold = true; seen.push(state()); return done(seen); }
      requestAnimationFrame(frame);
    };
    frame();
  }));
  await context.close();
  return errors.length ? { ticks, errors } : ticks;
}

await Promise.all(Array.from({ length: Number(process.env.JOBS || 2) }, async () => {
  while (queue.length) {
    const f = queue.shift();
    states[f] = await probe(f).catch((e) => ({ failed: e.message.split("\n")[0] }));
  }
}));
await browser.close();
writeFileSync(out, JSON.stringify(Object.fromEntries(FLAGS.map((f) => [f, states[f]])), null, 1));
console.log(`${FLAGS.length} starts written to ${out}`);
