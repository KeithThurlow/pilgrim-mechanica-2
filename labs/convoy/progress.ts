// The game's progression glue (2026-12-25): the passive tree and survey (src/progression/) and the convoy's journey
// through the biome regions (src/expedition/journey.ts). Survey is earned out on the sand (new ground, rings, first
// strips, new biome regions) at risk like scrap, banked with the crane; T opens the tree, which spends it aboard only.
// What the tree owns is folded into every refit (applyTree). Each region the convoy rolls into is a stage that plays
// deeper. Saved with the bay (`progress`). ?survey=N sets the banked survey; ?tree=all owns the whole tree.
import type { Resolved } from "../../src/items/loadout";
import type { BayState } from "../../src/items/bayState";
import type { ExpeditionLoop } from "../../src/expedition/loop";
import { ringOf } from "../../src/expedition/depth";
import { PassiveTree, TREE_NODES, type TreeValues } from "../../src/progression/tree";
import { applyTree } from "../../src/progression/treeApply";
import { RING_NAMES, Survey, type SurveyValues } from "../../src/progression/survey";
import { treeScreen } from "../../src/ui/treeScreen";
import { Journey, biomeName, type JourneyValues, type RouteAhead } from "../../src/expedition/journey";
import type { DuneField } from "../../src/world/terrain";

export function setupProgress(o: {
  V: TreeValues & SurveyValues & JourneyValues & Parameters<typeof ringOf>[0];
  route: RouteAhead;
  field: DuneField;
  loop: ExpeditionLoop;
  bayState: BayState;
  params: URLSearchParams;
  /** The tree changed: refit the mech (which applies it) and save. */
  refit: () => void;
  /** Save the bay (survey banked). */
  save: () => void;
}) {
  const { V, loop, bayState, params } = o;
  const tree = new PassiveTree(), survey = new Survey(V);
  const saved = bayState.progress as { tree?: unknown; survey?: unknown; bestStage?: unknown } | undefined;
  tree.load(saved?.tree); survey.load(saved?.survey);
  const journey = new Journey(V, () => o.field.biomes);
  if (typeof saved?.bestStage === "number" && saved.bestStage > 1) journey.best = Math.floor(saved.bestStage);
  if (params.has("survey")) survey.banked = Math.max(0, Number(params.get("survey")) || 0);
  if (params.get("tree") === "all") { const w = { survey: 1e7 }; for (let i = 0; i < 20; i++) for (const n of TREE_NODES) tree.buy(V, n.id, w); }
  const wallet = { get survey() { return survey.banked; }, set survey(n: number) { survey.banked = n; } };
  const screen = treeScreen({
    tree, tuning: V, wallet, bank: loop.exp.bank, pending: () => survey.pending,
    spendBlocked: () => (loop.exp.state === "aboard" ? null : "Out on the sand: survey is spent at the convoy, aboard."),
    onChange: () => o.refit(),
  });
  addEventListener("keydown", (e) => { if (e.code === "KeyT" && !e.repeat && !(e.target instanceof HTMLInputElement)) screen.toggle(); });

  let prevState = loop.exp.state, shown = "";
  // Tiers by the POI id's grid level (src/world/pois.ts: `${level}:${i}:${j}`); wrecks a clash leaves count as small.
  const before = loop.sites.onLoot;
  loop.sites.onLoot = (label, scrap, s) => {
    before?.(label, scrap, s);
    const lv = Number(s.poi.split(":")[0]);
    survey.poi(s.poi, Number.isFinite(lv) ? lv : 0);
  };

  return {
    tree, survey, screen, journey,
    /** Fold the tree into a fresh resolve (before applyLoadout and the summoner gear). */
    apply(r: Resolved) {
      const sums = tree.sums(V);
      survey.gainMul = Math.max(0, 1 + sums.survey);
      return applyTree(r, sums);
    },
    toJson: () => ({ tree: tree.toJson(), survey: survey.toJson(), bestStage: journey.best }),
    /** The convoy back at the start (Restart). */
    reset() { journey.reset(); loop.runThreat.stageMetres = loop.depth.stageMetres = 0; },
    /** Once a tick, after the loop: where the mech (or the pilot on foot) stands. */
    tick(dt: number, x: number, z: number) {
      const exp = loop.exp;
      journey.update(dt, o.route);
      loop.runThreat.stageMetres = loop.depth.stageMetres = journey.metres;
      for (const e of journey.events) {
        loop.hud.note(`The convoy rolls into ${e.region.name} (${biomeName(e.region)}) · stage ${e.stage}${e.best ? ", the furthest yet" : ""}: tougher enemies, better loot`, "#ffe08a", 6);
        o.save();
      }
      journey.events.length = 0;
      if (exp.state === "out") {
        survey.step(x, z, RING_NAMES.indexOf(ringOf(V, loop.depth.depth(x, z))));
        const r = o.field.biomes?.regionAt(x, z);
        if (r) survey.region(r.id, r.name);
      }
      if (prevState === "out" && exp.state !== "out") survey.settle(exp.last?.reason === "banked" || exp.last?.reason === "extracted");
      prevState = exp.state;
      let saveNow = false;
      for (const e of survey.events) {
        if (e.type === "gain" && e.amount >= 5) loop.hud.note(`+${Math.round(e.amount)} survey · ${e.why}`, "#9fe0ff", 3);
        else if (e.type === "banked" && e.amount > 0) { loop.hud.note(`+${e.amount} survey banked · T: the passive tree`, "#9fe0ff", 5); saveNow = true; }
        else if (e.type === "lost") loop.hud.note(`${e.amount} survey lost`, "#ffb09a", 4);
      }
      survey.events.length = 0;
      if (saveNow) o.save();
      const line = `<span style="color:#9fe0ff">Survey ${Math.floor(survey.banked)}${survey.pending >= 1 ? ` <span style="color:#ffcf7a">+${Math.floor(survey.pending)} at risk</span>` : ""} · T tree (${tree.count})</span>` +
        (journey.here ? `<br><span style="color:#ffe08a">${journey.line()}</span>` : "");
      if (line !== shown) { loop.hud.surveySlot.innerHTML = line; shown = line; screen.refresh(); }
    },
  };
}
