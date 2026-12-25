# Layout, file by file

Moved out of `CLAUDE.md` on 2026-12-22. Keep it current when files move.

```
state.md                index of the systems, work in progress, next candidates
docs/systems/           what each system is now, by area
docs/changes/           one note per change (archive/: October and November 2026)
reports/                Keith's in-lab reports and your replies (in git, so any agent can pick them up; delete one when fixed)
index.html              lab hub
labs/<name>/            one page per system (index.html + main.ts); labs/convoy/ is the game: values (tuning, sliders, topics), start (start flags),
                        demo (the demo's driving), pickables (hold-V), progress (the passive tree and survey), main (wiring, the tick)
src/core/               app (renderer, loop), clock (the game tick), hud (frame time), tweaks (slider panel), input
src/ecs/                the ECS core: world (ids, columns, queries, systems, events), components (shared ones), snapshot
src/world/              noise, terrain (the dune height function), chunks (streaming, the shadow-only terrain copy) + chunkFill (their vertex maths, also run in the sim worker), chunkGround
                        (a cheap ground for looks off the chunks' triangles), look (light, haze), wrecks (steel stand-ins),
                        craters (blast dents in the ground: hardness, slump), walkable (the ground plus registered surfaces
                        with moving frames, for anyone on foot)
src/core/isoCamera.ts   the high isometric game camera
src/mech/               walker (leg sim), upper (torso and guns sim), walkerTuning, legTypes (leg archetypes), rampart (model rig), walkerBody (stand-in)
src/look/               toon (unit materials, optional cel bands, ink outlines), modelKit (enemy and vehicle models built in code: painted, shaded, merged)
src/audio/              synth (procedural sounds), sfx (player), minigunAudio
src/fx/                 dust (sim) + dustDraw, dents (GPU dent layer) + dentRule + groundMarks (every mark on the ground),
                        minigun (tracers, flash, hits, casings),
                        water (ripples, wakes, splashes) + waterDraw, shellsDraw (telegraph rings), blastWaves + blastWavesDraw
                        (a blast wave on every explosion: screen bend, ground ring, heat shimmer)
src/game/               fronts/ (the swarm lab's enemy kinds: robots, bandits, warband, droids, crusher; summoner: your units), battlefield (shared combat stage), solids (mechs and vehicles as solid bodies), repair (repair kits, pure) + repairUse (Q, sounds, the HUD view), sheet + sheetFire (direct fire as a vertical sheet with a penetration
                        budget), mechUnit (a mech with health), combatLab (combat lab shell), targeting (soft lock),
                        playerAim (mouse buttons, soft aim + reticle and brackets, camera shake, the arsenal; shared by the combat
                        labs and the convoy lab), loadoutApply (a loadout onto a mech), dummies + dummiesDraw (target dummies and cutouts),
                        firingRange (the weapons lab's ground and target spots), rangeVehicles (trucks on a loop),
                        duelGround (the duel lab's arena, cover drifts, line of sight)
src/convoy/             route (heading + flattened road), safeZone (enemies steer out), guard (turrets and escorts fire), guardians (escort mechs), platform, crane (axes + rope swing), carry (pick-up, park,
                        launch), deck (deck as ground, riding, spots), hold (crane hang and park poses), train (line
                        layout, footbridges), tracks (crawler pods), trail (ruts, dust), pipes (seeded pipe runs),
                        furniture, escort (escort driving), plough (the bulldozer that cuts the road) + wake (berms from the sand moved)
                        + ploughFx, walkways (decks, stairs, landings, footbridges as walkable
                        surfaces); drawing: platformBody, trackBody, pipesDraw, bridgeBody, craneBody, escortBody, kit
src/vehicles/           car (vehicle sim), carBody (draws the raider vehicles), rigs/ (the war rig, tank, bus, turrets and wheels, in code), carModels (models by kind: public/models/vehicles/)
src/combat/             warband (raider vehicles and bandit mechs) + partyBus (the bus's drops), infantry (bandit swarm) + infantryDraw, infantryTarget,
                        banditVat + banditAnim (Vanguard on a baked vertex animation texture; baker in tools/mixamo/),
                        robots (scrappers, cutters, excavators; its arrays are ECS columns: robotWorld) + robotLegs, robotShapes, robotPalette, robotModels/ (each model), robotsDraw, robotTarget, robotTearFx,
                        crusher (the heavy crab quad: a sucking turbine maw, pincers, eats salvage) + crusherBody, crusherTarget, crusherFx, crusherField (glue),
                        rivalAi (a rival mech's brain: a view in, the player's commands out) + rivalKit (rolled rival loadouts,
                        the kit as the AI sees it), duelThreats (weapons in the air as threats), duelScore, duelSim (headless duel)
src/items/              item, bases (the part and weapon table), traits (weapon traits Protocols fit by), rarity, protocols, balanceModel (the balance sheet's maths) + weaponScaling (focus, area, crowd, reliability, reach, Protocol ceilings), loadout (slots, fit rules, resolve), gridSize (item grid sizes) + grid (the grid inventory),
                        generate (seeded loot), cargo (cargo and stash lists), weaponPick (a quick pick per button and key)
src/ui/                 bay (the bay screen: fit parts, sockets, loot), vitalsHud (hull bar, kits, red edge, hit arcs), treeScreen (the passive tree)
src/progression/        tree (the passive tree: nodes, costs, buying, sums), treeApply (the sums onto a resolved loadout), survey (the tree's currency: earned exploring, at risk until banked)
src/summon/             the summoner's units: drones (attack drones, pure) + dronesDraw; glue: allies (turret companions and the scrap swarm on the robots' sim), summons (all of them on a battlefield)
src/abilities/          abilities (timed abilities from hulls and packs), zones (heal zones, pure) + zonesDraw; glue: abilityUse
src/pilot/              the pilot on foot: pilot (capsule controller), mount (hold F out and in), quarry (the pilot as a
                        target, who enemies pick); glue: onFoot; drawing: pilotBody (Vanguard bake), pilotHud
src/quests/             contracts (pure board), hvt (lairs, summoning), tow (cable, pods); glue: hvtMech (the HVT's rival
                        mech), questLoop (into the expedition); drawing: questDraw, questHud
src/expedition/         the loop: expedition (states, at-risk list, bank), journey (biome regions as stages), fuel, returnPoint, radar, camps (swarm camps, unknown
                        areas), threats (roaming packs, raids, distant blasts); glue: loop, sites (POIs + salvage), crusherSites (crushers grazing on salvage; a kill calls a swarm), fortresses (gates and
                        garrisons), swarmCamps (camps
                        and packs as the robot swarm); radarDraw, radarSound, threatMarks (edge-of-screen marks),
                        expeditionHud
src/weapons/            the new weapons, each with its own targeting: tuning (sliders), painter (strip, ring, laser) + painterDraw,
                        salvo (line rockets), rail, mortar, autocannon (pure sims), gear (shoulder feeds and power: overdrive, ignited rounds, discharge; pure), arsenal (a mech's weapons on the battlefield)
                        + arsenalDraw, models (each kind's model: the library's via modelSwap, boxes as the fallback),
                        projectileDraw, weaponSound, ribbon (ground-hugging marks).
                        Models: library (by id: GLB at public/models/weapons/<id>.glb, else a code stand-in), catalog, parts,
                        weaponModel, weaponLook + palette (paint sections, schemes, heat, lamps), laserSight, mounts (on the
                        Rampart), demo; kit/ (the old Blender weapon kit ported to TS), build/ (stand-ins); fire/ (the flamers
                        and napalm: tuning, fireGuns glue; burning in src/game/burn.ts, pools firePools.ts, damage types
                        damageType.ts, the look src/fx/flameFx.ts)
src/sim/                the sim worker: host (main side), worker, messages, groundEvents (ground changes recorded) + groundMirror (the worker's ground)
src/physics/            deaths (Rapier world of the dead: ragdolls, wrecks), bodies (ragdoll layouts), deadDraw
public/models/          GLB models (provenance in docs/assets.md)
tools/                  *-check.ts headless checks, shots.mjs screenshots; partgen/ (generated parts: ComfyUI client, splat to mesh,
                        game prep, kinds read from the Rampart; output in public/models/gen/)
docs/                   design.md (the game), decisions.md (log), art-style.md (the look every model follows)
```
