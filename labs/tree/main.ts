// Passive tree lab (docs/proposal-progression.md; built 2026-12-25): the tree screen on its own, with survey to spend
// and a readout of what the owned nodes do to today's mech (hull, guns, legs, dash, reactor, radar). The sliders are
// the tree's steps, keystones and costs, and how survey is earned. Saved in this browser.
// URL flags: ?fresh (ignore the save), ?survey=N (start with N survey), ?all (own the whole tree).
import "../../src/core/lab.css";
import * as THREE from "three/webgpu";
import { createApp } from "../../src/core/app";
import { tweakPanel } from "../../src/core/tweaks";
import { PassiveTree, TREE_DEFAULTS, TREE_PARAMS, TREE_GROUPS, TREE_NODES } from "../../src/progression/tree";
import { applyTree } from "../../src/progression/treeApply";
import { SURVEY_DEFAULTS, SURVEY_PARAMS, SURVEY_GROUP } from "../../src/progression/survey";
import { defaultLoadout, resolve, LOADOUT_DEFAULTS } from "../../src/items/loadout";
import { treeScreen } from "../../src/ui/treeScreen";

const KEY = "pm2:tree-lab";
const app = await createApp(document.getElementById("view")!);
app.scene.background = new THREE.Color(0x1c201f);
const params = app.params;
const V = { ...TREE_DEFAULTS, ...SURVEY_DEFAULTS };
const DEFAULTS = { ...V };

const tree = new PassiveTree();
const wallet = { survey: 200 }, bank = { scrap: 5000 };
if (!params.has("fresh")) {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s) { tree.load(s.tree); wallet.survey = s.survey ?? 200; bank.scrap = s.scrap ?? 5000; } } catch { /* none */ }
}
if (params.has("survey")) wallet.survey = Number(params.get("survey")) || 0;
if (params.has("all")) { wallet.survey += 1e6; for (let i = 0; i < 20; i++) for (const n of TREE_NODES) tree.buy(V, n.id, wallet); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ tree: tree.toJson(), survey: wallet.survey, scrap: bank.scrap })); } catch { /* blocked */ } };

const screen = treeScreen({ tree, tuning: V, wallet, bank, spendBlocked: () => null, onChange: save });
addEventListener("keydown", (e) => { if (e.code === "KeyT" && !e.repeat) screen.toggle(); });

const pct = (a: number, b: number) => (b ? `${a.toFixed(a < 10 ? 2 : 0)} (${a >= b ? "+" : ""}${Math.round((a / b - 1) * 100)}%)` : `${a}`);
app.hud.set("tree", () => {
  const base = resolve(defaultLoadout(), LOADOUT_DEFAULTS), r = applyTree(resolve(defaultLoadout(), LOADOUT_DEFAULTS), tree.sums(V));
  const b = base.values, x = r.values, g0 = base.guns.left, g = r.guns.left;
  return `tree: ${tree.count} nodes, ${tree.spent} survey spent, next ${tree.price(V)} · hull ${pct(x.hull, b.hull)}, armour ${pct(x.armour, b.armour)}, sprint ${pct(x.sprintSpeed, b.sprintSpeed)} m/s, turn ${pct(x.turnRate, b.turnRate)}, dash ${x.dashCharges} charges / ${pct(x.dashRecharge, b.dashRecharge)} s, reactor ${pct(x.reactorCap, b.reactorCap)}, radar ${pct(x.mechRadar, b.mechRadar)} m` +
    (g && g0 ? ` · left gun ${pct(g.fireRate, g0.fireRate)}/s, ${pct(g.damage, g0.damage)} dmg, mag ${g.ammo}, reload ${pct(g.reload ?? 0, g0.reload ?? 0)} s` : "");
});

const panel = tweakPanel({
  id: "tree-lab",
  title: "Passive tree lab",
  params: [...TREE_PARAMS, ...SURVEY_PARAMS],
  values: V,
  defaults: DEFAULTS,
  actions: [
    { label: "Tree (T)", onClick: () => screen.toggle(), active: () => screen.isOpen },
    { label: "+100 survey", onClick: () => { wallet.survey += 100; save(); screen.refresh(); } },
    { label: "Free respec", onClick: () => { bank.scrap += tree.respecPrice(V); tree.respec(V, wallet, bank); save(); screen.refresh(); } },
  ],
  topics: [
    { id: "tree", label: "Passive tree", groups: [...TREE_GROUPS] },
    { id: "survey", label: "Survey", groups: [SURVEY_GROUP] },
  ],
  onChange: () => screen.refresh(),
});
void panel;
screen.open();
