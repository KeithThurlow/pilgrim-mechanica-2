# Core: loop, ECS, worker, tools

What each system is now: keep an entry current when you change its system (rule 10). What happened when: `docs/changes/`.

## ECS core

Keith 2026-11-07 (`docs/architecture-review.md` stage 2): entities (index + generation), SoA component columns per world, object components for heavy sims, sparse-set queries, systems by phase and rate, per-tick events, resources, snapshots of host-shared columns. The host world is `rules.world` (src/game/combatRules.ts), fixed capacity; the robot swarms' shared arrays are views of their reserved blocks of its columns (stage 4.3, `src/combat/robotWorld.ts`: Transform, Velocity, Health, Status.pace, Robot; one entity per live robot); health bars gather from the world's `Bar` components (4.3b, `src/game/entityBars.ts`); the infantry swarms the same way (4.4, `src/combat/infantryWorld.ts`, shared code `src/ecs/swarmBlock.ts`); other readers still go through the swarms

- Where: `src/ecs/`, `src/combat/robotWorld.ts`
- Lab: (none; `tools/ecs-check.ts`, `tools/robotworld-check.ts`)

## Lab core

Renderer and loop (WebGPU, WebGL 2 fallback; new shaders build in the background, `src/core/asyncShaders.ts`), frame-time HUD, slider panel (saved per lab with the defaults they were saved against, so a changed default in code wins over a stale save; `?set=` overrides, Copy values), WASD input, frame capture

- Where: `src/core/`
- Lab: all

## Topics and selection

The convoy lab starts with the panel and controls line folded (T; `tuck` on `tweakPanel`). The panel opens on topic buttons only (Keith 2026-10-24: too many sliders); a topic shows just its slider groups, All shows everything; Reset and Copy act on the shown topic. Hold V: things under the cursor light up with their name, a click opens their topic (walker lab: legs, hull, each minigun, ammo drums, ground = dunes, sky = light; terrain lab: marker, dunes, light). No firing while V is held

- Where: `src/core/tweaks.ts`, `src/core/select.ts`
- Lab: all

## Report box

A Report button in every lab (reports say what was selected and which topic was open): a note plus screenshot, lab, URL, camera, HUD and every tuning value go to the dev server, written to `reports/` with a line in `reports/inbox.md` for the Claude Code session on Keith's PC; `reports/replies.md` shows back in the box. Without the dev server the report downloads as a file. `reports/` is committed so any agent can read and answer them (Keith 2026-10-24; only Keith reports, revisit if others do). When a report is fixed, delete its `.md`, `.png` and `inbox.md` line in the same commit

- Where: `src/core/report.ts`, `tools/report-plugin.ts`
- Lab: all

## Game camera

High isometric view (Keith 2026-10-24): starts 50° down at 40 m, fixed facing so W is up the screen, scroll zooms from 45° at 12 m out to 53° at 60 m (Keith 2026-11-16; the old 55° at 80 m is the boss zoom, `camBoss` 1 or `?set=camBoss:1`, off by default), smooth follow; at speed (the sprint) it leads 0.6 s of travel and pulls out 1.2 m per m/s over 7 m/s (`camLead`, `camSpeedZoom`); haze and shadow box scale with zoom; review cameras (close, side, back, feet) orbit

- Where: `src/core/isoCamera.ts`
- Lab: walker

From an older copy of this entry (check against the code before relying on it): High isometric view (Keith 2026-10-24): starts 50° down at 40 m, fixed facing so W is up the screen, scroll zooms from 45° at 12 m out to 53° at 60 m (Keith 2026-11-16; review cameras (close, side, back, feet) orbit

## Sim worker

`docs/proposal-simworker.md` (Keith 2026-11-06). A module worker (`src/sim/worker.ts`, started by `src/sim/host.ts`) runs beside the main thread; on by default in the convoy lab, `?noworker` runs without it. Step 1: no system moved yet. The worker keeps its own copy of the ground (`src/sim/groundMirror.ts`): the main thread records every call that changes the ground (`src/sim/groundEvents.ts` taps route reset/jump/update, wake clear, the blade offset, crater add/blast/invalidate/protect/clear/update, field update, the sites' keepClear/roadGrew/rebuild/skip memo, gates down, and diffs the values) and the worker replays them in order. Every frame `simMirrorSamples` points (16; Performance) are sampled on both threads (round the mech, across the road at the blade, round the latest blasts) and must match exactly; the HUD's `sim worker` line shows worker ms, lag, events and the parity, `window.__simworker` the counts. The sites' ground (pads, walls) is split out as `src/expedition/sitesGround.ts`. Step 2: the terrain chunks' vertices are worked out in the worker (`src/world/chunkFill.ts`, the same maths both sides): chunk builds (`workerBuilds` out at once, 8; Performance) and patches (the plough's strips, crater flushes) are asked of it in order after the ground's events and copied into the chunks when the answers come (`TerrainStreamer.remote`, `takeBuild`, `takePatch`; a frame late); chunks within 1.5 chunks of the focus are still built on the main thread at once when missing; the HUD line adds the chunks out and the copy-in ms. Step 2b: the detail patch's ground window (`src/world/groundWindow.ts`) asks the worker for its fine rows (`GroundWindow.remote`, `takeFine`; `DetailPatch.setFineRemote`): lead and changed rows go there as queued, coarse rows stay here (copied off the chunks); a row still out when it comes into the drawn window is filled here at once; the first fill and `fillNow` stay here. Checks: `tools/groundmirror-check.ts`, `tools/terrainworker-check.ts` Step 3: the escorts drive in the worker beside its own copy of the convoy (`src/sim/escortsRemote.ts`): the recorder takes the convoy's reset/jump/update as the outermost calls (`GroundRecorder.convoy`), and the lab's `EscortGroup` gets `remote`, so its update (dt, the mech, the guardians' spots), reset and planning-memo invalidations (`EscortGroup.invalidate`) go into the same stream as commands (`GroundRecorder.command`); the worker answers each frame with a snapshot of every escort (pose, wheels, distance moved) written into the lab's list (`applyEscorts`), so the bodies, guns, ruts and dust read them a frame late (ruts and dust once a frame from the moved total). The worker's convoy poses are checked against the main thread's every frame (HUD line). Check: `tools/escortworker-check.ts` Step 4 (the robot swarm, `src/sim/robotsRemote.ts`): the expedition's swarm camps' RobotSwarm steps in the worker, on the worker's ground with its own safe zone round the worker's convoy; the lab's swarm is a view: its outside calls (spawn, damage, hits, stomps, tramples, freezes, targets...) act on it at once and go to the worker as commands in the ground's stream (setters that change nothing aren't sent); `update` hands out the events the worker sent back (a frame late) and sends the step, which the worker runs at the frame's end; each answer's snapshot (every typed array and number field of the swarm, found by name) overwrites the view, and the calls made since are replayed on it silently; a death is handed out once (by uid). The wrecks' reactor positions go over each frame. Death physics (2026-11-07, `src/sim/deathsRemote.ts`): the Rapier world of the dead steps in the worker, the lab's DeathPhysics a view written back each frame (poses, live, done, sink, thuds); check `tools/deathworker-check.ts`. The random stream's state comes back with the snapshot, so calls on the view draw what the worker's do (while an answer is late, a spawn's rolls on the view can differ until it comes). Not moved yet: striders, crushers, droids, bandits, the summoner's allies. Stage 7b (2026-11-07): the bandit camps' infantry swarm (with the war bands' riders) steps there too (`src/sim/infantryRemote.ts`, the robots' way: a view on main, calls recorded, shots back a frame late, a snapshot of its block and arrays each frame); fortress garrisons stay on main (their walls are a function the worker doesn't have).

- Where: `src/sim/`
- Lab: `labs/convoy/` (HUD line `sim worker`)

## Checks

Baked bandit (feet on the ground every frame, no jumps or loop seams, rifle holds shape, playback); soft lock and the register (`targeting-check`: queries against brute force on random scenes, the lock against the old list scan, stable ids, reused slots); convoy (`convoy-check`); death physics (floor matches the dunes, a thrown ragdoll lands that way in one piece, the cap, clearing); robot swarm (on ground, crowding, latching, firing from all three sizes, saw strikes, a few big ones, kills with each size much tougher than the last, stomps and shake-off, small legs in reach, medium and big feet planted on the sand and in reach, walkers stepping and not sagging, no NaN, arm and bucket hits, the elbow above the chassis); robot ragdolls of all three sizes in one piece; mech wrecks (`mechwreck-check`: down or flipped, in one piece, out of the sand, thuds, settles, holds its pose against limp); war band (seeded: no NaN, no vehicle flipped off the ground, rounds fired, gun runs, circling in band, never into the mech, wrecks settle, the next band comes); vehicles on dunes and flat; the bandit swarm; slopes on tilted planes (the uphill thigh folds, slower uphill, full speed downhill with the feet under the hips; `tools/slope-check.ts`); a close target under the guns' depression still fired on; walker on dunes with stand-in and Rampart leg proportions (reach, clearance, sliding, both feet up, knees, knee straight at push-off; reports thigh-back and knee angles at push-off); guns (independent on target, drums, arcs); terrain (determinism, slopes up to 75°, under 12% steeper than 30°). Dune runs allow 15% reach misses and skip the straight-knee rule (tall dunes); flat ground keeps 1% and 172°; audio (finite, under full scale, growl loops without a seam)

- Where: `tools/*-check.ts`
- Lab: `npm test`

From an older copy of this entry (check against the code before relying on it): Baked bandit (feet on the ground every frame, no jumps or loop seams, rifle holds shape, playback); soft lock (`targeting-check`); audio (finite, under full scale, growl loops without a seam)

## Smoke check

`npm run smoke` serves the repo itself, opens every lab and 20 convoy, swarm and weapons situations in headless Chromium with
`?norender&strict`, runs 5 s of game time in each and fails on a page or console error, a missing file, too few ticks, or the
sim worker's ground or convoy differing from the main thread's. `?strict` reports a tuning value that is read but that nobody
set (labs spread each system's defaults into one object; one left out turns sums into NaN without failing).

- Where: `tools/smoke.mjs`, `src/core/strictValues.ts`
- Lab: all

## Stress lab

A one-off measurement, not a check (Keith 2026-10-26): robots (1000, three sizes), bandits (500), war band vehicles (18) and bandit mechs (2), the player's Rampart on both miniguns (can't die), a barrage every 4 s (a missile swarm's blasts, then a big mortar's, straight through `Battlefield.blast`); every count a slider, topped up each frame. The combat-lab shell now marks its stages (`lab.costs`; input + lock, mech + weapons, lab, craters, deaths physics/draw, camera, terrain streaming, light, the battlefield's sand marks, dents, gun fx, dust, weapons draw); the lab adds spawning, robots sim/draw, bandits sim/draw, war band, barrage blasts, and render submit and gpu/wait from the app. Run ramps 25/50/100/150% (settle 3 s, record 6 s each) and prints avg/worst ms per stage, counts, draw calls and triangles (screen, console, `window.__stress`). `?norender` (any lab) times the ticks alone. **Worst case** (`?worst`, Keith 2026-10-26 co-op scale): three AI allied Ramparts firing constantly, every team round through max-Protocol stand-ins wrapping the lab's `Battlefield.fire` (split ×3, rate ×2, area ×1.5, one ricochet, chain to 3), effect counts ×`stressFx` (4), a barrage per player; sliders in Stress worst case. Results `docs/perf-2026-10-26.md`, `docs/proposal-scale.md`

- Where: `labs/stress/` (`main.ts`, `enemies.ts`, `run.ts`, `worst.ts`), `src/core/costs.ts`, `src/core/app.ts`
- Lab: stress

From an older copy of this entry (check against the code before relying on it): A one-off measurement, not a check (Keith 2026-10-26): robots (1000, three sizes), bandits (500), war band vehicles (18) and bandit mechs (2), the player's Rampart on both miniguns (can't die), a barrage every 4 s (a missile swarm's blasts, then a big mortar's, straight through `Battlefield.blast`); input + lock, mech + weapons, lab, craters, deaths physics/draw, camera, terrain streaming, light, the battlefield's dents, gun fx, dust, weapons draw); Results `docs/perf-2026-10-26.md`

## Effects budget

Scale step 1 (Keith approved `docs/proposal-scale.md` 2026-10-26): one gate every effect asks first. Your own rounds' hits and anything within `fxNear` (15 m) of your mech always pass at full; hits from others in one 1.5 m cell in a frame merge into one bigger effect (n^0.25 size, n^0.5 puffs); past `fxThinFrom` (30 m) of the camera focus a falling share is kept (30% at 90 m), evenly spread; pressure (dust asked a frame against `fxDustPerFrame` 400, live dust against 85% of the pool) thins harder and trims extras in rank order (plume, cloud, spray, grit, smoke). Dust sources ask in `DustSim` (API unchanged; `hit` takes an optional count), impacts in `MinigunFx`; `bf.fx.own` is the local player's mech. HUD line "effects budget". Under fire (2026-11-05): others' rounds and blasts within `fxUnderFireNear` (6 m) of your mech keep only `fxUnderFireDust` (0.25) / `fxUnderFireBlast` (0.35) of their dust and smoke, sparks full. Sliders Performance and Effects

- Where: `src/fx/budget.ts`, `src/fx/dust.ts`, `src/fx/minigun.ts`
- Lab: combat labs, walker, convoy

## Assets

Rampart, back drums, belt link converted from the old repo's FBX; the bandit (Mixamo Vanguard + six clips baked to an animation texture by `tools/mixamo/bake-bandit.ts`); provenance in `docs/assets.md`; converter `tools/fbx-to-glb.ts`

- Where: `public/models/`
