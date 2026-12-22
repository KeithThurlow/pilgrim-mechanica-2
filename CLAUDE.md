# Pilgrim Mechanica 2

A mech salvage game in the browser. Your base is a convoy village that never stops rolling across a procedural
desert. You take a mech out to salvage wrecks and scrap while swarms of enemies close in, and you have to get back
before the convoy rolls out of range. Better mechs and convoy upgrades let you range further. Keith's pitch, the
loop and the open questions are in `docs/design.md`.

This is a restart of `KeithThurlow/pilgrim-mechanica` (Unity, prototype stage). Keep the ideas, not the code.
Carried over: the procedural digitigrade walker (rewritten), the salvage-from-wrecks loop, swarm combat, the
desert look direction. What came from where: `docs/decisions.md`.

## Ground rules (Keith 2026-10-24: these exist because the Unity project slowed to a crawl)

1. **Iteration speed beats performance, and beats preserving code.** Save a file, see it in the browser in under a
   second. If a system starts slowing changes down, rewrite it rather than working around it. Nothing here is
   precious; the project must stay easy to change.
2. **Every system gets its own lab page** in `labs/<name>/` (an `index.html` and `main.ts`; Vite picks it up by
   itself). Tune a system in its lab, not in the whole game. New system = new lab first.
3. **Every feel value is a slider.** Tuning values live in a params list (`Param[]` plus a defaults object) next to
   the system and show in the lab's panel (`src/core/tweaks.ts`). Never hardcode a value someone will want to tune.
   Group the sliders into **topics** (what they tune: the legs, a gun, the dunes) and register the matching parts with
   the **hold-V selector** (`src/core/select.ts`), so Keith can click a thing and see only its sliders (Keith
   2026-10-24). New sliders go in an existing group or a new group added to a topic, never loose.
4. **Every lab shows frame time** (`src/core/hud.ts`, automatic via `createApp`). We don't optimise early, but we
   always see the cost of what we add. Budget: 16.7 ms on Keith's PC.
5. **Small files, one job each.** Simulation is separate from rendering (e.g. `walker.ts` is pure maths, `walkerBody.ts`
   draws it), so systems can be tested headless and their looks swapped freely.
6. **Headless checks for anything with rules**: `npm test` runs `tools/*-check.ts`. Add a check when a system has
   things that must never happen (feet through the ground, legs out of reach, terrain cliffs).
7. **Check your work cheaply** (Keith 2026-10-27: usage was being eaten by rendered strips nobody looked at).
   - **Numbers first:** joint angles at key phases, swing height, hip bob, cadence, hit counts, costs. These come from
     the headless checks or a small node probe.
   - **Stick figures** only when you need to see a shape.
   - **Rendered screenshots** only for purely visual changes (models, dust, lighting, layout), one or two at most, from
     the game camera. **No rendered filmstrips or side-by-side strips.**
   - **For Keith:** end with the lab URL and flags to try it himself, not images.
8. **Log decisions** (dated, who raised it, who decided) in the change's own note, under `## Decisions`. Mark only
   Keith's calls as his. Decisions before 2026-12-22 are in `docs/decisions.md`: grep it, don't read it whole.
9. **Propose before big builds.** For a new system, outline files, data and key values first and wait for Keith.
10. **Every change leaves a record in the same commit** (Keith 2026-10-24; split into small files 2026-12-22, because
   `state.md` had grown to 800 KB and every parallel branch collided at its top):
   - **A change note:** a new file `docs/changes/<date>-<topic>.md` (what, main files, what was checked, who, decisions).
     One file per change, so branches never conflict. Under 4 KB.
   - **The system's entry** in `docs/systems/<area>.md`, if what the system is changed. Describe it as it is now; replace
     old text, don't add to it.
   - **`state.md`**: only the index, In progress and Next candidates. Read it first when you start, then only the system
     entries you'll touch. `tools/docs-check.ts` holds the size limits.
11. **Check the report inbox.** Keith reports from inside the labs (the Report button). Reports land in
   `reports/inbox.md` on his PC (`reports/<id>.md` has the note, a screenshot, the URL and every tuning value). When
   you start, and when Keith says he's reported something, read the inbox, handle the open lines, tick them
   (`- [x]`) and answer each in `reports/replies.md` (`<id>: what you did`), which shows back in the box.
12. **Stay ready for multiplayer** (Keith 2026-10-26: 4-player co-op later, one player hosting first; plan in
   `docs/multiplayer.md`). Nothing is networked yet, but code must keep these habits:
   - **Randomness:** seeded in anything that changes game state. `Math.random()` only in FX, sound and drawing.
   - **Commands:** sims take commands (move, aim, fire, dash, salvage, hop out) and never read input themselves.
   - **Events:** what happens (blasts, hits, deaths, pick-ups, banking) is plain-data events.
   - **Ids:** stable ids for anything peers must agree on.
   - **Ownership:** know who owns each piece of state: host (enemies, damage, loot, convoy, expedition), player (own
     movement and aim) or cosmetic (FX, ragdolls). Say so in the file header when it isn't obvious.
13. **Assume you can be cut off at any moment** (Keith 2026-10-26: agents hit usage limits mid-work and can't see them
   coming). Work so a cutoff loses little:
   - **Commit at every working step** on your branch, not only at the end. WIP commits are fine; say "WIP" in the
     message. **Then push it to a work-in-progress branch** on GitHub: `git push origin HEAD:refs/heads/wip/<topic>`
     (Keith 2026-10-26: "we've actually lost quite a bit of work in the past to this"). Never force-push, and never
     push to `main`; the coordinator merges.
   - **Keep a handoff note current** as you go, in `docs/handoff-<topic>.md`: what's done, what's half done (files and
     functions), what's left in order, values chosen, known bugs, how to test. Commit it with the work and point to
     it from `state.md`'s In progress. Delete it when the work merges.
   - **When resumed after a cutoff,** read your handoff note and `git log` first, then carry on.
   - **The coordinator** merges finished pieces promptly rather than holding them, and backs up agent branches when
     Keith allows it.
14. **Spend usage carefully** (Keith 2026-10-27).
   - **Run checks with intent:** the checks that touch what you changed while working, and the full `npm test` once
     before handing back.
   - **Keep tool output short:** read only the lines you need; don't page through big logs or whole files you won't
     edit.
   - **Don't wait on slow jobs:** no long renders or sleep loops.
   - **Short reports:** what changed, values, check results, the URL to try, rough edges. No narration.
   - **Builds over self-review:** Keith's review in game is what counts. Finish, merge and hand over a build he can
     play, rather than spending usage judging feel or looks yourself. When Keith is away, prefer work that doesn't
     need his eyes: performance, checks, fixes with clear numbers, refactors, proposals.
   - **The coordinator:**
     - starts a fresh agent from a handoff note rather than resuming one with a huge context. About 300k tokens is a
       soft guide, not a rule: agents can't see their own context size, so the coordinator (who sees each agent's
       usage) decides when to ask for a handoff, by the size and how the work is going;
     - keeps briefs short, and pauses agents whose work Keith isn't waiting on when usage is tight;
     - picks the model (Keith 2026-10-27): Opus specs the work and takes anything with a visual intent (looks, feel,
       animation, models); Sonnet implements code from a clear spec.

## Stack

- **Three.js r186** (`three/webgpu`: WebGPU renderer, falls back to WebGL 2 by itself), **TypeScript**, **Vite**.
- Shaders, when needed: TSL (`three/tsl`), which compiles to WGSL or GLSL. Classic materials also work.
- Physics: Rapier (`@dimforge/rapier3d-compat` 0.12, WebAssembly) for death physics only (ragdolls, wrecks); the
  living run on their own sims.
- No game engine, no ECS library yet. Swarms will need data-oriented arrays and instanced meshes; add structure
  when a system needs it, not before.

## Commands

- `npm run dev`: dev server with hot reload, opens the lab hub. `npm run check`: typecheck. `npm test`: headless checks (every `tools/*-check.ts`, found by itself, side by side on all cores;
  output only for failures, `npm test -- --verbose` for all, `npm test -- duel fortress` for some, `npm run test:serial` one at a time).
- `npm run smoke`: opens every lab and the convoy lab's main situations in a headless browser and fails on any error, missing
  file or tuning value nobody set (about 4 minutes; `-- --quick` eight pages; `-- convoy duel` some; `-- --draw` renders
  too). Before merging: `--quick`, or the labs you touched. The checks can't see a broken page; this can.
- `tools/start-probe.mjs`: moved code in the game page? The same state from 44 starts, before and after, says it plays the same.
- `npm run build`: typecheck + production build to `dist/`. `npm run shots`: screenshots of the labs into `shots/`
  (needs a build; `npx playwright install chromium` once, or `CHROME=<path>` for an installed one).
- `npm run icons`: inventory pictures rendered from the item models into `public/icons/` and `src/ui/iconList.ts`
  (needs a build; rerun after a model changes, then build again). Icons lab: `?base=<item base id>`, `?px=N` (pixels a cell).
- Models: `sh tools/blender/cloud-setup.sh` once on a machine without Blender (cloud sessions), then
  `node tools/blender/run.mjs <script.py> -- args`. The review, pipeline and build order: `docs/asset-pipeline.md`.

## Lab URL flags

Every lab takes URL flags (start states, weapons, enemies, cameras, headless helpers). The full list, by lab, and the
controls: `docs/lab-flags.md`; grep it for the lab or flag you need. The ones every lab has:

- `?set=key:value,...` overrides tuning values for that load. `?dt=seconds` makes every drawn frame advance that much
  time (headless). `?norender` runs the ticks without drawing. `?webgl` forces WebGL 2. `?tick=N` another tick rate.
- Combat labs: `?manual` (no demo), `?zoom=metres`, `?flat`, `?left= ?right= ?k1-3=` (weapons), `?proto=` (Protocols).
- Convoy lab: `?out` (on the sand), `?siege[=N]` (a fight at the convoy), `?noworker` (no sim worker).
- A new flag goes in `docs/lab-flags.md` in the same commit.

## Layout

File by file: `docs/layout.md`. The folders:

- `labs/<name>/`: one page per system; `labs/convoy/` is the whole game (`values.ts` tuning, `start.ts` start
  flags, `main.ts` wiring and tick). `tools/`: `*-check.ts` headless checks, probes,
  screenshots, model scripts. `reports/`: Keith's in-lab reports. `public/models/`: GLBs.
- `src/core/` app, clock, sliders, HUD, input · `src/ecs/` the ECS core · `src/sim/` the sim worker · `src/world/`
  ground, chunks, craters, light · `src/mech/` walker, upper body, rig · `src/game/` rules and the battlefield, targeting,
  mech units, `fronts/` (the swarm lab's enemies) · `src/combat/` enemies and rival AI · `src/weapons/` weapons and the
  arsenal · `src/items/` items, loadout, balance · `src/convoy/` · `src/expedition/` the loop out in the field ·
  `src/pois/` · `src/quests/` · `src/summon/` · `src/abilities/` · `src/pilot/` · `src/vehicles/` · `src/physics/` the
  dead · `src/fx/` · `src/look/` · `src/audio/` · `src/ui/`.

## Key conventions

- Units: metres, seconds; degrees in tuning, radians in code. Y up. Heading 0 faces +Z; +X is the mech's left.
- **The ground is a function.** `DuneField.height(x, z)` is pure and deterministic: chunks, feet, vehicles and AI all
  read the same function, so any chunk can be built in any order and nothing disagrees about where the ground is.
- Mech scale: the Rampart is about 4.4 m to the hood, hips at 3.05 m; walk 6 m/s, sprint (Shift) 8.5 m/s (Keith 2026-10-26; was the old project's 4 / 6.5).
- Camera: the game is played from a high isometric view (Keith 2026-10-24): 50° down at 40 m, zoom from 45° at 12 m
  out to 55° at 80 m.
  Judge looks and readability from that camera first; close views are for detail.
- Controls: twin-stick. WASD moves the legs (relative to the screen), the mouse aims the torso and guns, left click
  fires the left side's weapon and right click the right side's (Keith 2026-10-25), keys 1-4 the shoulder gear (every hull has two shoulders, keys 1 and 2, whatever its hull mounts hold).
  Hold F to hop out (the mech kneels; at the convoy, parked in a bay) and hold F within 3 m of it to get back in
  (Keith 2026-10-26); on foot WASD walks the pilot, Shift runs, E uses a bay terminal or strips salvage by hand.
- Models: parts that ride sim bones are baked to rest-pose world space and hung under pivots on their joints;
  read proportions from the model's joint markers rather than hardcoding them.
- Sound is procedural (`src/audio/synth.ts`, recipes from the old game's SfxSynth): no audio files. It starts on the
  first click or key press.
- Time (Keith 2026-11-07, `docs/architecture-review.md`): one fixed 30 Hz game tick for the rules (Keith 2026-11-08, was 60) (`src/core/clock.ts`), the
  walker substepping at 120 inside it, and everything seen drawn at the display's rate (144+, ideally 200+) between ticks
  (`src/look/treeInterp.ts`: `drawBetweenTicks` for models, `swarmBetweenTicks` for swarm drawers). Per-tick work goes in
  `app.onTick`, the camera and effects in `app.onFrame`. Each part declares its rate (review §4.6).

## State

What the systems are, what's in progress and what's next: `state.md` (short; read it first). Records: rule 10.
