// npm run smoke: opens every lab, and the convoy lab in its main situations, in a headless browser, runs the game for a
// few seconds of game time and fails on any error. The headless checks run the systems by themselves; only this runs the
// pages as they are played: the wiring in labs/*/main.ts, the models, the sim worker.
//   npm run smoke                      every page, the ticks only (?norender)
//   npm run smoke -- --draw            drawn too, small and in software (slow): catches shaders that don't build
//   npm run smoke -- --quick           eight pages that between them load most of the game (under a minute)
//   npm run smoke -- convoy duel       only pages whose address contains one of these
//   npm run smoke -- "/labs/duel/?rival=3&left=rail"   your own page
// Env: CHROME=<path> for an installed browser, SMOKE_TICKS (default 150: 5 s of game time), JOBS (default: cores - 1, at most 4).
// Fails on: a page error, a console error, a file that isn't there, too few ticks in time, a sim worker error, or the worker's
// ground or convoy differing from the main thread's, a tuning value read that nobody set (?strict, src/core/strictValues.ts).
import { chromium } from "playwright";
import { createServer } from "vite";
import { existsSync, readdirSync } from "node:fs";
import { cpus } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2), draw = args.includes("--draw"), names = args.filter((a) => !a.startsWith("--"));
const TICKS = Number(process.env.SMOKE_TICKS || (draw ? 20 : 150)), JOBS = Number(process.env.JOBS || Math.min(4, Math.max(1, cpus().length - 1)));
const LIMIT = draw ? 240_000 : 90_000;

// The labs that only forward to another one still get opened: their addresses are in docs and reports.
const labs = readdirSync(join(root, "labs"), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(root, "labs", d.name, "index.html"))).map((d) => `/labs/${d.name}/`);
// The whole game, in the situations that build different parts of it.
const SCENES = [
  "/labs/convoy/?siege&manual", "/labs/convoy/?siege&manual&noworker", "/labs/convoy/?siege&manual&lite=1", "/labs/convoy/?onfoot&manual",
  "/labs/convoy/?nearcamp&manual", "/labs/convoy/?banditcamp&manual&onfoot", "/labs/convoy/?warband&manual", "/labs/convoy/?lance&manual", "/labs/convoy/?fortress&manual",
  "/labs/convoy/?hub&manual", "/labs/convoy/?hvt=now&manual", "/labs/convoy/?quest=tow&manual", "/labs/convoy/?pad&unlock=all&manual", "/labs/convoy/?heli=200",
  "/labs/convoy/?hulk=2&manual", "/labs/convoy/?out&summoner&manual", "/labs/convoy/?crusher&manual",
  "/labs/swarm/?enemy=mix&summon", "/labs/swarm/?enemy=robots&strider=1&barrage", "/labs/weapons/?left=sunder&right=arc&k1=orbital&k2=napalm",
];
const QUICK = ["/labs/convoy/?siege&manual", "/labs/convoy/?fortress&manual", "/labs/convoy/?out&summoner&manual", "/labs/swarm/?enemy=mix&summon", "/labs/duel/", "/labs/walker/", "/labs/weapons/?left=sunder&right=arc&k1=orbital&k2=napalm", "/labs/loadout/"];
const all = args.includes("--quick") ? QUICK : [...labs, ...SCENES];
const own = names.filter((n) => n.startsWith("/")), words = names.filter((n) => !n.startsWith("/"));
const pages = names.length ? [...own, ...all.filter((p) => words.some((w) => p.includes(w)))] : all;
if (!pages.length) { console.error(`no page matches ${names.join(", ")}`); process.exit(1); }

// Its own server on a free port, no file watching: nothing to start first, nothing left behind.
const server = await createServer({ root, logLevel: "error", server: { port: 0, host: "127.0.0.1", open: false, watch: null, hmr: false } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

async function open(path) {
  const t0 = performance.now(), errors = new Set();
  // A fresh context: no saved bay or sliders from the page before.
  const context = await browser.newContext({ viewport: draw ? { width: 320, height: 180 } : { width: 844, height: 390 } });
  const page = await context.newPage();
  let threw;
  const broke = new Promise((r) => { threw = r; });
  page.on("pageerror", (e) => { errors.add((e.stack || e.message).split("\n").slice(0, 4).join("\n      ").replaceAll(base, "")); setTimeout(threw, 3000); });
  page.on("console", (m) => {
    const text = m.text();
    if (/^Failed to load resource/.test(text)) return; // named by the response below
    if (m.type() === "error" || /sim worker: the (ground mirror|worker's convoy) differs/.test(text)) errors.add(text.split("\n").slice(0, 3).join("\n      "));
  });
  page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("/favicon.ico")) errors.add(`${r.status()} ${r.url().replace(base, "")}`); });
  const flags = `webgl&strict&dt=0.0333${draw ? "" : "&norender"}`;
  let ticks = 0;
  try {
    await page.goto(`${base}${path}${path.includes("?") ? "&" : "?"}${flags}`, { timeout: LIMIT });
    // A page that threw gets three more seconds (to say what else is wrong), not the whole time limit.
    const ran = page.waitForFunction((n) => (window.__app?.clock.tick ?? 0) >= n || window.__icons, TICKS, { timeout: LIMIT, polling: 200 });
    ran.catch(() => {});
    await Promise.race([ran, broke]);
  } catch (e) { errors.add(`no ${TICKS} ticks in ${LIMIT / 1000} s (${e.message.split("\n")[0]})`); }
  try { ticks = await page.evaluate(() => window.__app?.clock.tick ?? 0); } catch { /* the page is gone: said above */ }
  await context.close();
  return { path, ticks, s: (performance.now() - t0) / 1000, errors: [...errors] };
}

const t0 = performance.now(), failed = [];
// The first page alone: it has Vite bundle the dependencies, which would reload the others under way.
// Long ones next, so the last page isn't one of them.
const queue = [pages[0], ...pages.slice(1).sort((a, b) => (/fortress|convoy/.test(b) ? 1 : 0) - (/fortress|convoy/.test(a) ? 1 : 0))];
const report = (r) => {
  if (r.errors.length) failed.push(r);
  console.log(`${r.errors.length ? "FAIL" : "ok  "} ${r.path} ${r.s.toFixed(1)} s, ${r.ticks} ticks${r.errors.map((e) => `\n    ${e}`).join("")}`);
};
report(await open(queue.shift()));
await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) report(await open(queue.shift())); }));
await browser.close();
await server.close();
console.log(`\n${pages.length - failed.length}/${pages.length} pages ran clean in ${((performance.now() - t0) / 1000).toFixed(0)} s${failed.length ? `. Failed: ${failed.map((r) => r.path).join(" ")}` : ""}`);
process.exit(failed.length ? 1 : 0);
