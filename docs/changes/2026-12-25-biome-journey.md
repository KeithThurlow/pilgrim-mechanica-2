# 2026-12-25 Biomes in the game: the convoy's journey

**What:** the second part of "goal and growth". The game's ground now has the biome map (desert, rocky, shallows;
only the combat labs had it). The convoy starts in desert, and every new region it rolls into is the next stage of
its journey. Each stage plays 300 m deeper everywhere: danger, enemy levels and loot levels. The expedition card
shows the region, the stage (and the best ever) and the next region ahead with its distance. Setting foot in a new
region pays 60 survey, so scouting across a border before the convoy gets there pays.

**Main files:** `src/expedition/journey.ts` (new), `src/world/biomes.ts` (`regionAt`, names, start in desert),
`src/expedition/runThreat.ts` and `depth.ts` (`stageMetres`), `labs/convoy/progress.ts`, `labs/convoy/values.ts`
(biome, rock, shallows, water and journey sliders), `labs/convoy/main.ts` (`?biome=`, terrain rebuild keys).

**Checked:** `tools/journey-check.ts` (starts in desert, stages one at a time, the next region seen ahead, the road
stays drivable: steepest 1.8° over 30 km). Stages on the game's seed: 6.2, 10.9, 16.5, 20.2, 22.2, 26.7 km. `npm test`
126/126; smoke: every convoy situation ran clean. One look at `?biome=shallows` (water, sandbars) and `?biome=rocky`.

**Who:** Keith picked "Goal and growth" (2026-12-25); built by Claude.

## Decisions

Claude's defaults, open for Keith:

- Regions stay at Keith's 5 km (2026-10-25), so at the convoy's 2.2 m/s each stage is about 45 minutes away. If
  that's too slow, raise `convoySpeed` or shrink `biomeSize`.
- A stage is the same jump of depth whatever the biome. Each biome could have its own enemies and loot instead.
- The journey starts over each session (the convoy starts at the origin). Only the best stage is saved. Saving where
  the convoy is would make it one long journey.
- A region counts once the convoy is 400 m into it, so clipping a corner doesn't count.
- Known gap: POI pads assume the desert's floor (`docs/known-gaps.md`), so pads in rock may sit a little off.
