# Dead robots wear their models, attack drone rebuilt (Keith 2026-12-22, the model review; Claude)
- **Dead robots** were plain white and grey boxes. Every part of a robot's ragdoll now carries the model piece it was alive (hull, turret and gun, thigh, shin, foot), placed where it was drawn at the moment of death, so nothing jumps; the paint goes darker so the dead don't read as the living. Your own scrap swarm and turret quads die in your paint. Bandits stay as boxes.
- Slider: Death physics, "Dead robots' shade" (0.62).
- Parts carry it as plain data: `PartSpec.wear` (`src/physics/deaths.ts`), filled by `robotRagdoll` (`src/physics/bodies.ts`), drawn by `src/physics/deadDraw.ts`, instanced per model with a cap each (`ROBOT_DEAD_CAPS`; boxes past it). `src/combat/robotModels/index.ts` builds each robot model once for the living and the dead.
- **Attack drone** (`src/summon/droneModel.ts`): a plated pod with a battery, forked arms, half-ring rotor guards, twin gun, skids. 2.4k triangles, 16 drones at most. The paint moved to `src/summon/summonPaint.ts`.
- Checked: new `tools/deadmodels-check.ts` (every dead part sits where the living one was, all four kinds), `tools/enemymodels-check.ts`, `npm test`, `npm run smoke`, the enemy models lab (`?model=drone`).
- Not measured: frame time on Keith's PC with a big pile of dead. If it costs, lower "Bodies stay".
