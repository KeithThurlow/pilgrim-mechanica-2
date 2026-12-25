// The passive tree and survey (src/progression/), headless: every node reachable from the core, links both ways, ids
// unique, costs rise with every node, nothing bought out of reach or without the survey, a respec gives the survey
// back for scrap, the sums land on a fitted mech as they should, and survey is earned once per square, at risk until
// banked, lost with a lost run (and that ground pays again), saved and read back.
import { CORE_ID, PassiveTree, TREE_BY_ID, TREE_DEFAULTS, TREE_NODES, TREE_STATS, modValue } from "../src/progression/tree";
import { applyTree } from "../src/progression/treeApply";
import { Survey, SURVEY_DEFAULTS } from "../src/progression/survey";
import { defaultLoadout, resolve, LOADOUT_DEFAULTS } from "../src/items/loadout";

const fails: string[] = [];
const must = (ok: boolean, what: string) => { if (!ok) fails.push(what); };
const v = { ...TREE_DEFAULTS };

// ---- Shape ----
must(new Set(TREE_NODES.map((n) => n.id)).size === TREE_NODES.length, "node ids unique");
for (const n of TREE_NODES) for (const l of n.links) must(!!TREE_BY_ID[l]?.links.includes(n.id), `link ${n.id}-${l} both ways`);
{
  const seen = new Set([CORE_ID]), q = [CORE_ID];
  while (q.length) for (const l of TREE_BY_ID[q.pop()!].links) if (!seen.has(l)) { seen.add(l); q.push(l); }
  must(seen.size === TREE_NODES.length, `every node reachable from the core (${seen.size} of ${TREE_NODES.length})`);
}
must(TREE_NODES.filter((n) => n.keystone).length === 6, "six keystones");
for (const n of TREE_NODES) for (const m of n.mods) {
  must((TREE_STATS as readonly string[]).includes(m.stat), `${n.id}: known stat ${m.stat}`);
  must(m.key in v, `${n.id}: slider ${m.key} exists`);
}
// Keystones trade: each has a plus and (but Hose, whose cost is its spread) a minus.
for (const n of TREE_NODES.filter((x) => x.keystone)) {
  must(n.mods.some((m) => modValue(v, m) > 0), `${n.name} gives something`);
  must(n.mods.some((m) => modValue(v, m) < 0 || m.stat === "spread"), `${n.name} costs something`);
}

// ---- Buying ----
const t = new PassiveTree(), w = { survey: 0 };
must(!t.buy(v, "scout1", w), "no buy without survey");
w.survey = 1e6;
must(!t.buy(v, "scoutK", w), "no buy out of reach");
let last = 0, bought = 0;
// Buy everything, breadth first from the core.
for (let pass = 0; pass < 20 && t.count < TREE_NODES.length - 1; pass++) for (const n of TREE_NODES) if (t.reachable(n.id)) {
  const p = t.price(v);
  must(p > last || p === last && p === 1, `cost rises (${last} then ${p})`);
  last = p;
  must(t.buy(v, n.id, w), `buy ${n.id}`); bought++;
}
must(t.count === TREE_NODES.length - 1, "the whole tree bought");
const total = t.spent;
console.log(`tree: ${TREE_NODES.length} nodes, first ${TREE_DEFAULTS.treeCostBase}, last ${last}, all of it ${total} survey`);
must(!t.respec(v, w, { scrap: 0 }), "respec needs the scrap");
const bank = { scrap: 1e6 }, before = w.survey;
must(t.respec(v, w, bank), "respec");
must(w.survey === before + total && t.count === 0 && t.spent === 0, "respec gives the survey back");
must(bank.scrap === 1e6 - v.treeRespecScrap * bought, "respec costs scrap per node");

// ---- On a mech ----
{
  const base = resolve(defaultLoadout(), LOADOUT_DEFAULTS);
  const t2 = new PassiveTree(); const w2 = { survey: 1e6 };
  for (const id of ["armour1", "armour2", "armour3"]) must(t2.buy(v, id, w2), `buy ${id}`);
  const sums = t2.sums(v);
  must(Math.abs(sums.hull - 2 * v.stepHull) < 1e-9 && Math.abs(sums.armour - v.stepArmour) < 1e-9, "sums add up");
  const r = applyTree(resolve(defaultLoadout(), LOADOUT_DEFAULTS), sums);
  must(Math.abs(r.values.hull - base.values.hull * (1 + 2 * v.stepHull)) < 1e-6, "hull goes up by its steps");
  must(r.values.sprintSpeed === base.values.sprintSpeed, "nothing else moves");
  const t3 = new PassiveTree(); const w3 = { survey: 1e6 };
  for (const id of ["hose1", "hose2", "hose3", "hose4", "hose5", "hoseK"]) must(t3.buy(v, id, w3), `buy ${id}`);
  const r3 = applyTree(resolve(defaultLoadout(), LOADOUT_DEFAULTS), t3.sums(v));
  const g0 = base.guns.left!, g = r3.guns.left!;
  must(g.fireRate > g0.fireRate * 1.4 && g.spread > g0.spread && g.reload! < g0.reload! && g.ammo > g0.ammo, "the hose path speeds the guns");
  console.log(`hose path: fire rate ${g0.fireRate.toFixed(1)} -> ${g.fireRate.toFixed(1)}/s, magazine ${g0.ammo} -> ${g.ammo}, reload ${g0.reload!.toFixed(2)} -> ${g.reload!.toFixed(2)} s`);
}

// ---- Survey ----
{
  const s = new Survey({ ...SURVEY_DEFAULTS });
  s.step(10, 10, 0); s.step(20, 20, 0);
  must(s.pending === SURVEY_DEFAULTS.surveyNear, "one square pays once");
  s.step(10, 900, 2);
  must(s.pending === SURVEY_DEFAULTS.surveyNear + SURVEY_DEFAULTS.surveyDeep + SURVEY_DEFAULTS.surveyRingOut + SURVEY_DEFAULTS.surveyRingDeep, "a deep square and the rings on the way");
  s.poi("0:3:4", 0); s.poi("0:3:4", 0);
  const one = s.pending;
  s.settle(false);
  must(s.banked === 0 && s.pending === 0, "a lost run loses its survey");
  s.step(10, 10, 0); s.step(10, 900, 2); s.poi("0:3:4", 0);
  must(s.pending === one, "lost ground pays again");
  s.settle(true);
  must(s.banked === Math.floor(one), "banked");
  s.step(10, 10, 0); s.step(10, 900, 0); s.poi("0:3:4", 0);
  must(s.pending === 0, "banked ground pays nothing twice");
  s.settle(true);
  const s2 = new Survey({ ...SURVEY_DEFAULTS });
  s2.load(JSON.parse(JSON.stringify(s.toJson())));
  must(s2.banked === s.banked && s2.cellCount === s.cellCount, "saved and read back");
  s2.step(10, 10, 0); must(s2.pending === 0, "read-back ground is still surveyed");
  const t4 = new PassiveTree(); t4.load(JSON.parse(JSON.stringify({ owned: ["scout1", "nope"], spent: 10 })));
  must(t4.has("scout1") && !t4.has("nope") && t4.spent === 10, "tree read back, unknown ids dropped");
}

if (fails.length) { console.error("tree-check FAILED:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("tree-check ok");
