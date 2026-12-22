# Excavator rebuilt (Keith 2026-12-22, the model review; Claude on `claude/project-thread-gw14hr`)
- The big walker is modelled: a segmented thorax disc over a dark lamp channel, a reactor cradle of three claws, a wedge sensor head, capped hip drums, a slung abdomen of white ribs open along a dark spine, armoured thighs, long greaves over twin struts, three-clawed feet. `src/combat/robotModels/excavator.ts`; `robotsDraw.ts` draws each leg as two pieces (was nine).
- Unchanged: size, stance, weak points, lamps, hanging cables, the foot's print.
- `robotShapes.ts` is down to the palette names, the cable pipe and the cutter's disc.
- Triangles about 8k with legs (was 3k). Checked: `tools/enemymodels-check.ts`, `npm test`, the enemy models lab.
