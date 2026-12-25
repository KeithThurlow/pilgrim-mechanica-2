# 2026-12-25 Passive tree and survey

**What:** the passive tree from `docs/proposal-progression.md`, built and in the game. Survey, its own currency,
is earned by exploring (new ground by ring, the deepest ring a run, a POI's first strip, new biome regions later)
and is at risk until the crane banks it. T opens the tree (a mech outline, 43 nodes, six regions with a keystone
each, bridges for hybrids); it spends aboard only, and what it owns folds into every refit. Saved with the bay.

**Main files:** `src/progression/tree.ts`, `treeApply.ts`, `survey.ts`; `src/ui/treeScreen.ts`;
`labs/convoy/progress.ts` (glue), `labs/tree/` (lab); `bayState.ts` (`progress`), `expeditionHud.ts` (survey slot).

**Checked:** `tools/tree-check.ts` (all nodes reachable, links both ways, costs rise, no buy out of reach or
without survey, respec refunds, sums land on a fitted mech, survey once per square, lost with a lost run, saved and
read back). Smoke: the tree lab and every convoy situation ran clean. Full tree: first node 10, last 342, all
about 4,000 survey; the hose path takes a minigun from 12 to 18 rounds/s. One look at the screen's layout.

**Who:** Keith picked "Goal and growth" (2026-12-25); built by Claude.

## Decisions

Claude's defaults, each open for Keith (none of these were his calls):

- Mech tree only, no pilot tree (proposal Q1's suggestion).
- Survey is at risk like scrap, and the ground it came from pays again after a loss. It could instead bank as earned.
- Respec costs scrap (25 per node) and refunds all the survey (proposal Q3's suggestion).
- Regions on the outline: Scout the head, Energy and Drones the pack's two stacks, Armour the right arm, Hose the
  left arm, Mobility the legs. Keystones are stat trades for now (Bulwark's "shove knocks down" needs code).
- The drone region only adds drones with drone gear fitted (the tree leans a build, it doesn't hand out gear).
- Earn rates (a 1 km run comes back with roughly 40-60 survey, so 4 or 5 nodes the first time) are guesses to tune.
- Not yet: survey from big kills, starting frames, Protocols as unlocks.
