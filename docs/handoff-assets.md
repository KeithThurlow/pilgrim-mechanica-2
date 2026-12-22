# Handoff: model and asset rebuild (Keith 2026-11-13)

Plan, review and order: `docs/asset-pipeline.md`. Branch `claude/project-thread-vum2tc`, backup `wip/assets`.

## Done
- Batch 0: plan, Blender in the cloud (`sh tools/blender/cloud-setup.sh`), `CHROME=` for `tools/shots.mjs`.
- Batch 1: `tools/blender/parts/partkit.py` + `packs.py`, five packs in `public/models/parts/`, `src/mech/partModels.ts`,
  `RampartBody.setPack`. Build: `node tools/blender/run.mjs tools/blender/parts/packs.py -- --out public/models/parts
  [--only <id>] [--sheet <dir>]`. Gotchas: collect a GLB's meshes before `look.apply` (it adds an outline child, a live
  traverse recurses for ever); Blender's colours are 16-bit normalised, `plain()` in partModels makes them floats.

- Batch 2: `labs/icons/`, `tools/icons.mjs` (`npm run build && CHROME=... npm run icons`, then build again),
  `src/ui/itemIcon.ts` shows `public/icons/<base>.png`; `tools/assets-check.ts`. After any model change rerun icons.

- Batch 3: the inventory's layout (`src/ui/inventory.ts` `TILES`, `dollBox`, `statStrip`, `cargoColumn`; `inventory.css`).

- Batch 4: `sensors.py` (five, in `public/models/sensors/`), `waist.py` (three), `RampartBody.setWaist`. Arms were
  built in another thread (PR 356, `arms.py`). Kit gotchas: `V.blk` takes the box's bottom (use the local `B` for a
  centre); a node's pieces are authored about the node's pivot.

- Batch 6 (2026-11-14): `items.py` (swords, shoulder feeds and power, drone rack, hive, the five strikes) into
  `public/models/parts/`, swapped in by `src/weapons/partSwap.ts` (`swordFromGlb`, `gearFromGlb`, `shoulderPart`; hooks in
  `arsenal.ts` configure). Sword blades are built at true length and divided by it in the game. `partkit.sheet` takes a
  `target`. Headless shots: the weapons lab's picker hides the mech; use the swarm lab or the pose lab.

- Vehicles (2026-11-15): `warband.py` (kind `vehicle`, into `public/models/vehicles/<CarKind>.glb`): `Body`, a `Paint`
  node (near white, multiplied by the vehicle's colour in `CarBody.useModel`), `Glow`, a `Wheel` node (one wheel about
  its hub, axle along x). Frame: the sim's body centre, front -Y; read the kind's numbers from `CAR_KINDS` and the
  stand-in (`buildTruck` etc. in `src/vehicles/carBody.ts`: `hubY = R - rideHeight`, axles from `carAxles`, the turret's
  place from `addTurret`). The technical, gun truck, six-wheeler and turret truck (`heavy()`) are done; war rig, tank (tracks: road wheels, no `Wheel` swap today), party bus to do
  (the bus's bulbs are the body's own `glow`, keep them). Turrets are still code.

- Enemy models (2026-12-22, the model review): built in code, not Blender (`docs/systems/enemies.md`, Enemy models).
  Robots PR 399, excavator PR 400, crusher PR 402, strider next to merge. Each: pieces in `src/combat/robotModels/`,
  an entry in `labs/bestiary/enemies.ts`, a line in `tools/enemymodels-check.ts`.

## Next, in order
1. Attack drones (`src/summon/dronesDraw.ts` `frameGeometry`), then dead robots wearing their models
   (`src/physics/deadDraw.ts` draws plain boxes).
2. War rig, tank and party bus (`src/vehicles/carBody.ts` `buildWarRig`, `buildTank`, `buildBus`; keep the bus's glow
   bulbs and draw no extra random numbers), and the box turrets on the other war band vehicles.
3. Second pass on the kit weapons (`docs/asset-pipeline.md`); rerun the icons after any weapon change.
