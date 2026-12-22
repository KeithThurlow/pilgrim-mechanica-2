# Crusher rebuilt (Keith 2026-12-22, the model review; Claude on `claude/project-thread-gw14hr`)
- An industrial harvester in the robots' armour: four lapped carapace bands over a dark core, flank turbines fed by ducts from the maw, exhaust stacks, louvred rear deck, capped hips, heavy three-plate legs ending in steel spikes. The maw is an armoured cowl with a slate and white warning ring, a pitched fan, inner cutters and eight hinged fangs that flare open as it feeds; the lamp bar now sits above the cowl. Pincers have shells, rams and toothed jaws.
- `src/combat/robotModels/crusher.ts` (the pieces, built once and shared), `crusherBody.ts` (poses them). One mesh per moving piece: about 35 meshes a crusher, was about 130.
- Unchanged: the sim, its frame (`CRUSHER_FRAME`), the maw's and pincers' motion. Triangles 10.7k (was 6.2k).
- Checked: `tools/enemymodels-check.ts`, `npm test`, the enemy models lab (`?model=crusher`, `crusher-feeding`).
