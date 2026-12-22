# Known gaps

Most of these date from October and November 2026: check one against the code before working on it.

- **Convoy defence step 1** (2026-11-01): the convoy itself can't be hurt (enemies only hunt the player, so they never shoot at the cars); guardians and escorts use the player's minigun sliders and have no loadouts; the threat list takes the first 96 of each kind within 250 m of the middle car, not the nearest; kills by the convoy drop loot like the player's; enemy packs keep hunting a player who stays by the convoy (they hover at the zone's edge and die) rather than giving up. Judged from numbers and a headless run, not played.

- **`deaths-check` is flaky:** now and then a medium robot's ragdoll part ends up under the sand (-0.3 to -0.85 m); it passes on rerun. Seen since 2026-10-26 on a loaded box.

Things that exist in a partial or stand-in form, or that couldn't be done yet. Remove a line when it's fixed.

- **No ammo belt** from each back drum to its gun. The link model is converted (`public/models/ammo-belt-link.glb`);
  the Rampart's pods have no feed-in point yet, so one needs choosing on the model.
- **Power pack is a stand-in** built from boxes in `rampart.ts`; it needs a modelled one in the Rampart's construction.
- **Weapon stand-ins:** the mortars, rail cannons, autocannon, cannon, plasma and laser guns, the missile and the
  mortar shell are code stand-ins until the desktop agent's models land (`docs/asset-list.md`). The converted miniguns
  are over the 6k budget (10.6-14.5k) and the Heavy pod is 8.7k; their rebuilds are W9 and W4. A pod H costs about 60
  draw calls (31 moving parts plus ink); merge parts if it shows in the frame time. The weapon look's sliders live in
  the armoury lab only; the arsenal uses their defaults.
- **Rampart rocket box hidden, not removed:** it's still in `rampart.glb`.
- **Blender sources not in this repo:** the Rampart's scripts (`rampart_v4.py`, `export_game.py`, kits) live in the old
  repo; changes to the model mean going back there and converting again with `tools/fbx-to-glb.ts`.
- **Vite never run in the cloud workspace** (no npm registry there): builds are typechecked and bundled with esbuild
  and screenshotted headless. The first `npm install` on Keith's PC creates the lockfile.
- **Headless shots are WebGL on a software renderer**, so their frame times mean nothing; real numbers come from
  Keith's PC.
- **No ambient occlusion pass**: crevices only get the AO baked into the Rampart's vertex colours. A screen-space AO
  (Three's GTAO node) would ground the mech and the dunes further.
- **Shadows stop at the edge of the shadow area** (it follows the focus and grows with zoom); with a very low sun,
  far dunes don't shadow.
- **The walk may still not match the old lab's feel**: push-off now rolls over hinged toes and the Rampart has a
  shorter stride, but the old lab's swing was blended in joint angles and had AT-ST hip arms; this sim uses a foot
  path and IK. Keith to judge.
- **Legs can't fully handle the tall dunes**: on steep slip faces the Rampart's feet fall out of reach on up to 10% of
  leg-frames (zigzag) and its knee runs straight at push-off; the walker checks were loosened for dunes to allow it.
  A walker that adapts its stride and stance to slope would let them tighten again.
- **Toe split is one hinge per foot** (all toes bend together) and the Rampart's back spur stays rigid on the heel.
- **Only two hit surfaces** (sand, steel) and the steel is box stand-ins; the old game also had rock, concrete, wood
  and flesh, ground marks and gouges.
- **Dust shadows not seen clearly yet** in headless shots (the low dust sits close to its own shadow at a 36° sun);
  `shadowStrength` may need raising. Dust colour is fixed, not driven by the sun or the time of day. Dust in shade
  is darkened from the shadow map but only checked loosely headless.
- **Plume shape only seen from above** in headless shots (it reads as a dense lump at the strike); its column height
  wants judging in motion.
- **Ground dents only exist in the dent window** (100 m around the focus): at the far zoom (80 m) the window's edge
  can show, marks outside it are gone, and walking away and back loses them (POI ruts are re-pressed). Dents on the
  patch edge band ease out. Prints show their hollow under a planted foot (the foot stands on the true ground, a few
  cm above the print's floor); `sinkDepth` is there for sinking feet when snow comes.
- **Detail patch cost not measured on a real GPU**: 148k vertices drawn twice (colour and shadow), and the CPU refills
  about 2 ms per metre the window scrolls (in node here). Spacing and area are sliders.
- **Pilot step 1 is rough:** no climb, crouch or idle-without-rifle clips (he carries the bandits' rifle and climbs as
  a tween in the stand pose); no ladder up the service tower; the pilot can't get onto the convoy from the sand (no
  ramp: only out of a parked mech) and only the deck rails stop him (no railings as colliders, so he can't fall off
  either); the housing canopy posts and workshop gantry posts aren't walls; escorts and raiders don't steer round
  him (raiders do avoid him like the mech: they never drive into their target); salvage spots have no "small"
  kind yet, so on foot reaches the same spots as the mech, just closer and slower; calling the empty mech (another
  key) not built; no sidearm. Judged from still shots headless, not played.
- **Convoy stand-ins**: the crawler pods, pipes, footbridges and landings are boxes and extrusions; escorts shoot from station but never break off to chase (`escort.mode`); the escorts and the motor pool's vehicles
  share one material, so hold-V lights them together. The turrets' corner sponsons aren't in the push-out footprint (a mech hugging a corner can clip one). With two footbridges per gap the outer landings sit near the cut front corners. Heavier escorts (six-wheelers) pass closer to the cars in hard turns (3.2-3.9 m, was 8.5 with only light ones). The rear bay and its crane have no demo of their own (the demo uses the nearer crane, normally the front).
- **Only the main driving values are sliders per kind** in the war band lab (top speed, acceleration, grip, drift,
  steering); the rest of `CAR_PARAMS` (suspension, slopes) stays at the kind presets.
- **A raider can still rarely pass within about 2 m of the mech** (about one band in six in unseeded runs); the
  check runs seeded.
- **Ragdolls are boxes** (the bandit and robot stand-ins' parts as plain boxes; a Vanguard bandit turns into a box ragdoll when it dies); bandit mechs still just go dark
  where they fall (no topple). Rapier in the cloud workspace is a copy from Keith's PC (npm blocked there).
- **No concrete surface for hits yet** (dust plus a few sparks when something concrete exists); the grey wreck
  stand-ins are steel.
- **Baked bandit is rough in places:** no crouch or cover clip (the sim has no cover); downed bandits topple as a frozen pose; the rifle is boxes and the sprint and flinch carry it in the right hand only; a few triangles at the shoulders and elbows pinch at full swing (linear skinning); the run-and-fire clip is rarely chosen (bandits only shoot while standing in the band).
- **Mech joint, servo and stomp sounds** from the old game (`MechServoSynth`, the layered stomp, the thrum) aren't
  ported yet; only the minigun's.

- **POIs are stand-ins and walk-through:** props are boxes, rocks, I-beams and a capsule; the mech walks through them (no
  collision), rounds don't hit them (not steel for `Battlefield` yet), nothing listens to salvage noise yet, and spots
  are stripped whole (no item drops, no carrying value home; Keith: rarities later).
- **POI pads ride the biome-free ground:** pads cancel the swell assuming `floor = swell + lift`; if biomes change how the
  floor is made, `rawGround` in `src/world/poiPads.ts` needs a look.

- **Loadout step 1 is rough:** legs and hulls show their models (2026-10-31; mixed parts can clip or gap where a
  pelvis meets another model's torso), but arms are still stand-in boxes, the pods are always the Rampart's minigun
  whatever the hull, and a hand gun or two-hander draws as the hull minigun pod; a two-hander fires from the
  right pod only. Shared gun sliders tune a gun only while its values match the first gun's (else the item's own
  values win). No bay pad or convoy bay yet (B opens it anywhere); no dragging (Protocols are picked from a list).
  The bay's cargo list rides out at the launch (2026-11-01); the inventory (I) is the field view of the cargo.

- **Craters are rough in places:** a crater's bowl is only a few chunk vertices across at the 1 m grid, so small
  ones read soft; the convoy lab doesn't wire craters yet (the road is protected through the field's modifier, but
  `craters.invalidate` should follow `route.onChange` when it does); the wall limit is fitted on a 0.5 m lattice, so on
  sharp dune creases a few points run 2-4° over; dense tiles never shrink until they heal.

- **Packs and raids are rough:** raids are robot waves only (no vehicle war band yet); a pack that isn't engaged is a
  point on the sand (no robots drawn until it comes within 130 m, only its dust plume nearby and a mark at the screen's
  edge); packs and raids never go for the convoy; the drawn dust plume only shows within 260 m; pacing judged from a
  headless walk and still shots, not played. The convoy lab has craters and death physics since 2026-11-01 (as the combat labs).
- **Expedition step 1 is rough:** recovery is instant (a fade, no helicopter, nothing can hit you while waiting);
  salvage pays scrap only (the at-risk list takes items, nothing drops them yet); fuel is a slider, not a property of the
  power pack item; the return point assumes a straight walk at walk pace (tall dunes slow the walker uphill, so far
  out on dunes the estimate runs optimistic; `homePace` and `homeMargin` are the knobs); sleeping camps stand frozen
  mid-pose and a camp that gives up freezes where it is rather than walking home; robots never go for the convoy and
  the turrets track awake ones without firing; POIs the road reaches after they're built stay (on a pad by the road);
  no convoy upgrades yet (radar range, packs, speed); judged only from still shots headless, not played.

- **Sheet hits are rough in places:** the slug's line runs from the arm's muzzle (about 2 m off the mech's centre)
  to the aim, so a line of targets straight out from the mech's centre is crossed at a slant (the aim line on the sand
  shows the real line); targets without a sheet of their own (vehicles, mechs, the pilot, wrecks) go through a fan of
  15 rays and back-rays, so their chord is approximate; the drawn slug flies straight from the muzzle toward 1.6 m over
  the aim and can cut visually through a crest the sheet passes over; enemies still shoot thin rays; the hand-held
  light minigun's 0.3 m comes from its pierce stat until items carry penetration. Feel judged from headless stills
  (8-16 s a frame here), not played.
