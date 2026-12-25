// The passive tree (docs/proposal-progression.md; Keith 2026-10-28, built 2026-12-25): a "Vitruvian mech" of nodes
// bought with Survey (survey.ts), the progression currency earned by exploring, never with scrap. Six regions, one per
// build archetype, each a path of small stat steps out from the reactor core to a keystone that changes how you play
// at a cost; bridge nodes between neighbouring regions make hybrids. Pure data and rules: no DOM, no three. The
// screen is src/ui/treeScreen.ts; what the nodes do to a fitted mech is applyTree (treeApply.ts).
// Ownership: the player's own progression (saved with the bay); co-op later: each player's own tree, the host checks
// buys like fits. Node ids are stable (they're saved).
import type { Param } from "../core/tweaks";

// ---- Stats a node can push ----

/** What the tree adds up. Fractions (+0.06 = +6%) except `drones` and `dashCharges` (whole extra units). Times
 *  (reload, build, dash recharge) are divided by 1 + sum, so +100% build rate halves build times. */
export const TREE_STATS = [
  "hull", "armour", "fireRate", "gunDamage", "magazine", "reload", "spread",
  "energyCap", "energyRegen", "energyDamage", "build", "drones",
  "sprint", "walk", "turn", "dashRecharge", "dashCharges",
  "radar", "survey", "salvage",
] as const;
export type TreeStat = (typeof TREE_STATS)[number];
export type TreeSums = Record<TreeStat, number>;
export const zeroSums = (): TreeSums => Object.fromEntries(TREE_STATS.map((s) => [s, 0])) as TreeSums;

export const STAT_LABEL: Record<TreeStat, string> = {
  hull: "hull", armour: "armour", fireRate: "gun fire rate", gunDamage: "gun damage", magazine: "magazine size",
  reload: "reload speed", spread: "gun spread", energyCap: "reactor capacity", energyRegen: "reactor refill",
  energyDamage: "energy weapon damage", build: "drone and swarm build rate", drones: "drones (with a drone rack)",
  sprint: "sprint speed", walk: "walk speed", turn: "turn rate", dashRecharge: "dash recharge", dashCharges: "dash charges",
  radar: "mech radar range", survey: "survey earned", salvage: "salvage speed",
};
/** Whole-unit stats (shown as +1, not +100%). */
export const FLAT_STATS = new Set<TreeStat>(["drones", "dashCharges"]);

// ---- Tuning (rule 3): one step size per stat, the keystones' trade-offs, costs ----

export const TREE_TOPIC_ID = "tree";
export const TREE_GROUPS = ["Tree: costs", "Tree: steps", "Tree: keystones"] as const;
const [GC, GS, GK] = TREE_GROUPS;
export const TREE_DEFAULTS = {
  treeCostBase: 10, treeCostGrowth: 1.09, treeRespecScrap: 25,
  stepHull: 0.06, stepArmour: 0.06, stepFireRate: 0.05, stepGunDamage: 0.05, stepMagazine: 0.1, stepReload: 0.06,
  stepEnergyCap: 0.08, stepEnergyRegen: 0.08, stepEnergyDamage: 0.06, stepBuild: 0.1, stepDrones: 1,
  stepSprint: 0.04, stepWalk: 0.04, stepTurn: 0.06, stepDashRecharge: 0.08,
  stepRadar: 0.08, stepSurvey: 0.08, stepSalvage: 0.08,
  ksFoundryBuild: 1, ksFoundryGuns: -0.2,
  ksCapEnergy: 0.6, ksCapHull: -0.15,
  ksHoseRate: 0.4, ksHoseSpread: 0.5,
  ksBulwarkHull: 0.3, ksBulwarkArmour: 0.3, ksBulwarkSprint: -0.2,
  ksStriderDash: 1, ksStriderSprint: 0.15, ksStriderHull: -0.1,
  ksCartoSurvey: 0.5, ksCartoRadar: 0.4, ksCartoGuns: -0.1,
};
export type TreeValues = typeof TREE_DEFAULTS;
type TK = keyof TreeValues;

const step = (key: TK, label: string, max = 0.3): Param => ({ key, label, min: 0, max, step: 0.01, group: GS });
export const TREE_PARAMS: Param[] = [
  { key: "treeCostBase", label: "First node (survey)", min: 1, max: 200, step: 1, group: GC, tip: "What the first node bought costs" },
  { key: "treeCostGrowth", label: "Each node owned (× cost)", min: 1, max: 1.5, step: 0.005, group: GC, tip: "Every node owned makes the next one cost this much more" },
  { key: "treeRespecScrap", label: "Respec (scrap per node)", min: 0, max: 500, step: 5, group: GC, tip: "Taking the tree back costs this much banked scrap per node owned; the survey spent comes back" },
  step("stepHull", "Hull (+ per step)"), step("stepArmour", "Armour (+ per step)"),
  step("stepFireRate", "Gun fire rate (+ per step)"), step("stepGunDamage", "Gun damage (+ per step)"),
  step("stepMagazine", "Magazine (+ per step)", 0.5), step("stepReload", "Reload speed (+ per step)"),
  step("stepEnergyCap", "Reactor capacity (+ per step)"), step("stepEnergyRegen", "Reactor refill (+ per step)"),
  step("stepEnergyDamage", "Energy damage (+ per step)"), step("stepBuild", "Build rate (+ per step)", 0.5),
  { key: "stepDrones", label: "Drones (per step, whole)", min: 0, max: 3, step: 1, group: GS, tip: "Only with drone gear fitted" },
  step("stepSprint", "Sprint speed (+ per step)", 0.15), step("stepWalk", "Walk speed (+ per step)", 0.15),
  step("stepTurn", "Turn rate (+ per step)"), step("stepDashRecharge", "Dash recharge (+ per step)"),
  step("stepRadar", "Mech radar (+ per step)"), step("stepSurvey", "Survey earned (+ per step)"), step("stepSalvage", "Salvage speed (+ per step)"),
  { key: "ksFoundryBuild", label: "Foundry: build rate", min: 0, max: 3, step: 0.05, group: GK },
  { key: "ksFoundryGuns", label: "Foundry: gun and energy damage", min: -0.8, max: 0, step: 0.01, group: GK },
  { key: "ksCapEnergy", label: "Capacitor frame: reactor capacity", min: 0, max: 2, step: 0.05, group: GK },
  { key: "ksCapHull", label: "Capacitor frame: hull", min: -0.8, max: 0, step: 0.01, group: GK },
  { key: "ksHoseRate", label: "Hose: fire rate", min: 0, max: 2, step: 0.05, group: GK },
  { key: "ksHoseSpread", label: "Hose: spread", min: 0, max: 2, step: 0.05, group: GK },
  { key: "ksBulwarkHull", label: "Bulwark: hull", min: 0, max: 2, step: 0.05, group: GK },
  { key: "ksBulwarkArmour", label: "Bulwark: armour", min: 0, max: 2, step: 0.05, group: GK },
  { key: "ksBulwarkSprint", label: "Bulwark: sprint speed", min: -0.8, max: 0, step: 0.01, group: GK },
  { key: "ksStriderDash", label: "Strider: dash charges (whole)", min: 0, max: 3, step: 1, group: GK },
  { key: "ksStriderSprint", label: "Strider: sprint speed", min: 0, max: 1, step: 0.01, group: GK },
  { key: "ksStriderHull", label: "Strider: hull", min: -0.8, max: 0, step: 0.01, group: GK },
  { key: "ksCartoSurvey", label: "Cartographer: survey earned", min: 0, max: 2, step: 0.05, group: GK },
  { key: "ksCartoRadar", label: "Cartographer: mech radar", min: 0, max: 2, step: 0.05, group: GK },
  { key: "ksCartoGuns", label: "Cartographer: gun damage", min: -0.8, max: 0, step: 0.01, group: GK },
];

// ---- The nodes ----

export type Region = "core" | "scout" | "drones" | "energy" | "hose" | "armour" | "mobility" | "bridge";
export const REGION_LABEL: Record<Region, string> = {
  core: "Reactor core", scout: "Scout (head and sensors)", drones: "Drones and manufacturing (pack)", energy: "Energy (core and pack)",
  hose: "Bullet hose (gun arm)", armour: "Armour (plate arm and hull)", mobility: "Mobility (legs)", bridge: "Bridge",
};
/** One push from a node: `n` × the slider `key` into `stat`. */
export interface TreeMod { stat: TreeStat; key: TK; n: number }
export interface TreeNode {
  id: string;
  region: Region;
  name: string;
  /** Where it sits on the mech outline (0..100 across, 0..120 down). */
  x: number; y: number;
  mods: TreeMod[];
  keystone?: boolean;
  /** Neighbours (filled both ways from LINKS). */
  links: string[];
}

const STEP_KEY: Record<TreeStat, TK> = {
  hull: "stepHull", armour: "stepArmour", fireRate: "stepFireRate", gunDamage: "stepGunDamage", magazine: "stepMagazine",
  reload: "stepReload", spread: "stepFireRate", energyCap: "stepEnergyCap", energyRegen: "stepEnergyRegen",
  energyDamage: "stepEnergyDamage", build: "stepBuild", drones: "stepDrones", sprint: "stepSprint", walk: "stepWalk",
  turn: "stepTurn", dashRecharge: "stepDashRecharge", dashCharges: "stepDrones", radar: "stepRadar", survey: "stepSurvey",
  salvage: "stepSalvage",
};
const s = (stat: TreeStat, n = 1): TreeMod => ({ stat, key: STEP_KEY[stat], n });
const k = (stat: TreeStat, key: TK): TreeMod => ({ stat, key, n: 1 });

interface RegionDef { region: Region; dir: number; steps: TreeStat[][]; keystone: { name: string; mods: TreeMod[] } }
// Six directions round the core (degrees, 0 = up, clockwise on screen): the head up, the pack's two stacks up left and
// up right, the arms down left and down right, the legs down.
const REGIONS: RegionDef[] = [
  { region: "scout", dir: 0, steps: [["radar"], ["survey"], ["salvage"], ["radar"], ["survey"]],
    keystone: { name: "Cartographer", mods: [k("survey", "ksCartoSurvey"), k("radar", "ksCartoRadar"), k("gunDamage", "ksCartoGuns")] } },
  { region: "energy", dir: 55, steps: [["energyCap"], ["energyRegen"], ["energyDamage"], ["energyCap"], ["energyRegen", "energyDamage"]],
    keystone: { name: "Capacitor frame", mods: [k("energyCap", "ksCapEnergy"), k("hull", "ksCapHull")] } },
  { region: "armour", dir: 125, steps: [["hull"], ["armour"], ["hull"], ["armour"], ["hull", "armour"]],
    keystone: { name: "Bulwark", mods: [k("hull", "ksBulwarkHull"), k("armour", "ksBulwarkArmour"), k("sprint", "ksBulwarkSprint")] } },
  { region: "mobility", dir: 180, steps: [["sprint"], ["turn"], ["dashRecharge"], ["walk"], ["sprint", "dashRecharge"]],
    keystone: { name: "Strider", mods: [k("dashCharges", "ksStriderDash"), k("sprint", "ksStriderSprint"), k("hull", "ksStriderHull")] } },
  { region: "hose", dir: 235, steps: [["fireRate"], ["magazine"], ["reload"], ["gunDamage"], ["fireRate", "gunDamage"]],
    keystone: { name: "Hose", mods: [k("fireRate", "ksHoseRate"), k("spread", "ksHoseSpread")] } },
  { region: "drones", dir: 305, steps: [["build"], ["drones"], ["build"], ["build"], ["drones", "build"]],
    keystone: { name: "Foundry", mods: [k("build", "ksFoundryBuild"), k("gunDamage", "ksFoundryGuns"), k("energyDamage", "ksFoundryGuns")] } },
];
export const CORE_ID = "core";
const CX = 50, CY = 58, FIRST_R = 12, STEP_R = 7.5;
const nodeName = (mods: TreeMod[]) => mods.map((m) => STAT_LABEL[m.stat]).join(" + ");

function build(): TreeNode[] {
  const nodes: TreeNode[] = [{ id: CORE_ID, region: "core", name: "Reactor core", x: CX, y: CY, mods: [], links: [] }];
  const links: [string, string][] = [];
  for (const r of REGIONS) {
    const a = (r.dir * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
    // The paths bend a little toward the outline's limbs: arms and legs droop, pack stacks rise.
    let prev = CORE_ID;
    r.steps.forEach((st, i) => {
      const id = `${r.region}${i + 1}`, d = FIRST_R + STEP_R * i;
      const mods = st.map((x) => s(x));
      nodes.push({ id, region: r.region, name: nodeName(mods), x: CX + dx * d, y: CY + dy * d * 1.15, mods, links: [] });
      links.push([prev, id]);
      prev = id;
    });
    const d = FIRST_R + STEP_R * (r.steps.length - 1) + 9;
    nodes.push({ id: `${r.region}K`, region: r.region, name: r.keystone.name, x: CX + dx * d, y: CY + dy * d * 1.15, mods: r.keystone.mods, keystone: true, links: [] });
    links.push([prev, `${r.region}K`]);
  }
  // Bridges between neighbouring regions' third nodes: half a step of each side's first stat (hybrid builds).
  for (let i = 0; i < REGIONS.length; i++) {
    const a = REGIONS[i], b = REGIONS[(i + 1) % REGIONS.length];
    const na = nodes.find((n) => n.id === `${a.region}3`)!, nb = nodes.find((n) => n.id === `${b.region}3`)!;
    const id = `bridge-${a.region}-${b.region}`;
    const mods = [s(a.steps[0][0], 0.5), s(b.steps[0][0], 0.5)];
    // Out past the midpoint, so the bridge reads as its own node between the two paths.
    const mx = (na.x + nb.x) / 2, my = (na.y + nb.y) / 2;
    nodes.push({ id, region: "bridge", name: nodeName(mods), x: CX + (mx - CX) * 1.2, y: CY + (my - CY) * 1.2, mods, links: [] });
    links.push([na.id, id], [id, nb.id]);
  }
  const by = new Map(nodes.map((n) => [n.id, n]));
  for (const [p, q] of links) { by.get(p)!.links.push(q); by.get(q)!.links.push(p); }
  return nodes;
}

export const TREE_NODES: TreeNode[] = build();
export const TREE_BY_ID: Record<string, TreeNode> = Object.fromEntries(TREE_NODES.map((n) => [n.id, n]));

/** What one mod pushes, with these sliders. */
export const modValue = (v: TreeValues, m: TreeMod) => v[m.key] * m.n;

/** "+6% hull", "+1 dash charges", "-20% gun damage". */
export function modText(v: TreeValues, m: TreeMod): string {
  const x = modValue(v, m);
  const num = FLAT_STATS.has(m.stat) ? `${Math.round(x)}` : `${Math.round(x * 100)}%`;
  return `${x >= 0 ? "+" : ""}${num} ${STAT_LABEL[m.stat]}`;
}

// ---- Owning nodes ----

export interface Wallet { survey: number }

export class PassiveTree {
  /** Owned node ids; the core is always owned. */
  readonly owned = new Set<string>([CORE_ID]);
  /** Survey spent on the nodes owned (what a respec gives back). */
  spent = 0;
  /** Bumped on every change (the game re-applies the tree when it moves). */
  rev = 0;

  get count() { return this.owned.size - 1; }
  has(id: string) { return this.owned.has(id); }
  /** What the next node costs (every node owned makes it dearer). */
  price(v: TreeValues): number { return Math.max(1, Math.round(v.treeCostBase * Math.pow(v.treeCostGrowth, this.count))); }
  /** Not owned and next to one that is. */
  reachable(id: string): boolean {
    const n = TREE_BY_ID[id];
    return !!n && !this.owned.has(id) && n.links.some((l) => this.owned.has(l));
  }
  /** Why it can't be bought now, or null. */
  whyNot(v: TreeValues, id: string, w: Wallet): string | null {
    if (!TREE_BY_ID[id]) return "no such node";
    if (this.owned.has(id)) return "owned";
    if (!this.reachable(id)) return "not linked to a node you own";
    if (w.survey < this.price(v)) return `needs ${this.price(v)} survey`;
    return null;
  }
  buy(v: TreeValues, id: string, w: Wallet): boolean {
    if (this.whyNot(v, id, w)) return false;
    const p = this.price(v);
    w.survey -= p; this.spent += p;
    this.owned.add(id); this.rev++;
    return true;
  }
  respecPrice(v: TreeValues) { return Math.round(v.treeRespecScrap * this.count); }
  /** Take every node back: the survey spent returns, the bank pays scrap. False if it can't pay or nothing's owned. */
  respec(v: TreeValues, w: Wallet, bank: { scrap: number }): boolean {
    const p = this.respecPrice(v);
    if (!this.count || bank.scrap < p) return false;
    bank.scrap -= p; w.survey += this.spent; this.spent = 0;
    this.owned.clear(); this.owned.add(CORE_ID); this.rev++;
    return true;
  }
  /** Everything the owned nodes add up to. */
  sums(v: TreeValues): TreeSums {
    const out = zeroSums();
    for (const id of this.owned) for (const m of TREE_BY_ID[id]?.mods ?? []) out[m.stat] += modValue(v, m);
    return out;
  }
  toJson() { return { owned: [...this.owned].filter((id) => id !== CORE_ID), spent: this.spent }; }
  /** Saved data back (unknown ids dropped; a node whose path broke stays owned, the check keeps paths whole). */
  load(raw: unknown) {
    this.owned.clear(); this.owned.add(CORE_ID); this.spent = 0;
    const r = raw as { owned?: unknown; spent?: unknown } | null;
    if (r && typeof r === "object") {
      if (Array.isArray(r.owned)) for (const id of r.owned) if (typeof id === "string" && TREE_BY_ID[id]) this.owned.add(id);
      if (typeof r.spent === "number" && r.spent > 0) this.spent = Math.floor(r.spent);
    }
    this.rev++;
  }
}
