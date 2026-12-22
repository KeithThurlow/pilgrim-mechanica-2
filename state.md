# State

The index: read this first, then only the entries you need. How to keep it: rule 10 in `CLAUDE.md`.

- **Systems** (what each one is now): `docs/systems/`, one file per area, one `##` per system.
- **Changes** (what happened, when, why): `docs/changes/`, one file per change; October and November 2026 in
  `docs/changes/archive/`. Grep, don't read whole.
- **Decisions:** in the change notes; before 2026-12-22 in `docs/decisions.md`.
- **Known gaps:** `docs/known-gaps.md`. **Every file:** `docs/layout.md`. **URL flags and controls:** `docs/lab-flags.md`.

## Systems

**[Core: loop, ECS, worker, tools](docs/systems/core.md)**: ECS core · Lab core · Topics and selection · Report box · Game camera · Sim worker · Checks · Smoke check · Stress lab · Effects budget · Assets

**[World: terrain, light, ground marks](docs/systems/world.md)**: Terrain · Desert light · Picture pass · Ground dents · Craters · Red-hot sand · Dust · GPU particles · Blast waves

**[Your mech: legs, body, models](docs/systems/mech.md)**: Walker · Leg types · Hover legs · Rampart · Mech variants · Upper body · Sensor heads · Part models · Generated parts · Stand-in walker · Unit look · Mech unit · Health, repair kits and abilities · Stagger (poise) · Solid bodies · Trample and rams · Pilot on foot

**[Weapons and hits](docs/systems/weapons.md)**: Weapons · Weapon models · Shots · Minigun FX · Minigun sound · Recorded sounds · Shoulder gear · Shoulder strikes · Energy weapons · Fire weapons · Freeze rays · Weapon review · Balance (armour, magazines, Protocols) · Pose lab

**[Loadout, loot and inventory](docs/systems/items.md)**: Loadout · Inventory and cargo · Inventory pictures · Loot · Mech salvage · Summoner

**[Enemies and fights](docs/systems/enemies.md)**: Battlefield · Robot swarm · Enemy models · Humanoid robots · Striders · Crushers · Bandit swarm · War band · Vehicles · Bandit mechs in the field · Factions and fights · Duel (rival mech) · Death physics

**[Convoy](docs/systems/convoy.md)**: Convoy · Plough and wake · Convoy defence · Helipad airlift

**[Expedition, places and contracts](docs/systems/expedition.md)**: Expedition loop · Depth and salvage heat · Pacing of fights · POIs and salvage · Fortresses and hubs · Contracts and high value targets · Extraction pads and convoy unlocks

## In progress

One line each: what, who, since when, where the handoff note is. Remove it when it merges for good.

- **Architecture** (Keith 2026-12-22): December review done, what is next and why in `docs/handoff-architecture.md`.
- **Lighting, effects and fortress look** (Keith 2026-12-22; Claude on `claude/project-thread-h94am2`): `docs/handoff-look.md`.
- **Model and asset rebuild** (Keith 2026-11-13): plan `docs/asset-pipeline.md`, handoff `docs/handoff-assets.md`.
- **Fewer objects for three** (Keith 2026-11-07): what's left is small, `docs/handoff-drawcost.md`.

## Next candidates (ask Keith which)

- **Grenade launchers** (Keith 2026-10-31): blasts between rockets (4.5 m) and mortars (14 m); lobbed, bouncing or timed.
- **The grid inventory's leftovers** (Keith 2026-11-02): the grid refusing field pick-ups, the cargo grid's size from the
  legs and hull.
- **The summoner's leftovers** (Keith 2026-11-02): the swarm salvaging on the sand, manufacturing-speed handhelds, swarm
  launchers. `docs/proposal-summoner.md`.
- **Progression:** a passive tree is proposed (`docs/proposal-progression.md`), waiting for Keith.
- Day and night feeding salvage outcomes (Keith 2026-10-24).
- The old mech joint, stomp and thrum sounds; an ammo belt from each drum to its gun; jump packs.
