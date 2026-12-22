# Scrapper, cutter and weapon quads rebuilt; an enemy models lab (Keith 2026-12-22: "make improvements as you see fit (architecture, models etc)"; Claude on `claude/project-thread-gw14hr`)
- The three small robots were primitives (an ellipsoid, boxes, pipes). Now modelled: white armour segments over a dark core, capped hips, armoured thighs, flat shin plates, visors, vents, a blade guard on the cutter, four distinct weapon sets on the quads. The scrapper is an arrowhead with jaws and a red slit down its nose, so its heading reads from above.
- `src/look/modelKit.ts`: the shared kit (on `src/weapons/kit/`), with baked shade. `src/combat/robotModels/`: scrapper, cutter, quad, midLeg. `robotsDraw.ts` draws leg bones as models in place of pipes, rams and knuckles: fewer instances per robot (a cutter's legs 8, were 20), same number of draws.
- `labs/bestiary/`: every enemy standing still, drawn by the game's drawers.
- Fixed in the weapon kit (`src/weapons/kit/piece.ts`): the first cap of every lofted part faced inward, so code-built weapons were see-through from behind.
- Unchanged: anchors, hit shapes, sims. Triangles: scrapper 0.9k with legs, cutter 3.3k, quad 4.5k (over the November budgets of 0.3k to 1.2k; three's cost is per object, and the ground alone is 50k+).
- Checked: `tools/enemymodels-check.ts` (new), `npm test`, the lab from the game camera and close.

## Decisions
- Enemy models are built in TypeScript, not Blender (Claude): they hot reload, need no loading or fallback, and are instanced geometry anyway.
- For Keith to revisit: slate blue as the robots' one machine marking; the scrapper's red nose slit.
