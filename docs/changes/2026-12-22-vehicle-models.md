# War rig, tank, party bus and every turret rebuilt (Keith 2026-12-22, the model review; Claude)
- The last box-built vehicles are models in code, like the enemies. **War rig**: an eight-wheel hauler, raked slatted cab, V plough, an armoured pressure hull, a gun tower. **Tank**: faceted hull, glacis with applique and spare links, real tracks round idler, road wheels and sprocket, spaced skirts. **Party bus**: chamfered coach, recessed windows part plated over, speaker stacks, open back door; its bulbs and disco ball stay.
- **Turrets** on every war band vehicle: light gun, twin heavy, autocannon, tank gun, and the turret truck's salvaged one (old army green, patched, one cheek plate missing). **Wheels** with tread and dished rims; the trucks keep their Blender bodies and wheels.
- `src/vehicles/rigs/`: `warRig.ts`, `tank.ts`, `partyBus.ts`, `rigGuns.ts`, `rigWheels.ts`, `rigKit.ts` (paint, shared solids), `index.ts` (built once per kind, colour and layout, then shared). `carBody.ts` only places them: 403 lines, was 683.
- Unchanged: the sims, turret mounts, pivots and muzzles, lamps, colours by band. Everything still follows the kind's numbers.
- Triangles with wheels and guns: war rig 19k, tank 13k, bus 16k (were 2.3k to 2.7k; the Blender trucks are 8k to 10k). There are one or two at a time.
- Fixed in the modelling kit: a very thin chamfered box could fold over itself at the top (`cbox`).
- The tank's track doesn't roll and doesn't follow the suspension.
- Checked: `tools/enemymodels-check.ts` (all of them added), `npm test`, `npm run smoke`, the enemy models lab from both cameras.

## Decisions
- War rig loses its side spikes and sandbags (Claude, from `docs/art-style.md`: military parts, no junk ornament). Open for Keith.
