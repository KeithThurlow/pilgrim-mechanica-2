# Strider rebuilt (Keith 2026-12-22, the model review; Claude)
- A wide saucer in white segments with vents, hatches and a slate ring, over a dark rim the red eye runs round and a smaller disc below with the blue emitter hooded under its front. A vertebral spine with rams, drum hips, boxed two-plate limbs with bare mechanics between, cable bundles at the knees, a steel-edged blade down each forearm, hooked claws, peg feet. It keeps the wiry disc-on-stilts read.
- `src/combat/robotModels/strider.ts` (the pieces, built once and shared), `striderBody.ts` (poses them). One mesh per moving piece: the body and limbs are about 18 meshes, were about 130; free pipes are one piece each.
- Unchanged: the sim, `STRIDER_FRAME`, all motion. Fixed: every strider shared one eye material, so one strider's pulse showed on all of them.
- Triangles 11.6k with cables and lamps.
- Checked: `tools/enemymodels-check.ts`, `npm test`, the enemy models lab (`/labs/bestiary/?model=strider`).
