# Fortresses, hubs and POIs built from a scrap kit (Keith 2026-12-22: "make improvements as you see fit (architecture, models etc)"; Claude on `claude/project-thread-h94am2`)
- `src/look/siegeKit.ts` (new): containers with ribbed sides, a raised frame, door ends with lock rods, stencils and painted bands; welded plate, hazard stripes, awning cloth; rust runs, chipped edges, sand on top and against the foot. No textures: one shared material works it out from where a point sits on its face. Sliders: Fortress › Fortress: metal look.
- Containers in the walls and shacks (`fortress.ts`, `poiDraw.ts`), lookout towers with two courses of sandbags (`towersDraw.ts`, one mesh instead of about 24), gates with plates, braces and a hazard band (`gatesDraw.ts`, one mesh instead of about 12), spawner doors, hub fabricators with collars, vents and a stack. Every other POI's plates and boxes take the same material.
- The sand no longer cuts saw teeth through container walls: the drawn ground leaves the walls' cores out (`DuneField.skin`, `fortressGround.ts`, set by `chunkFill.ts`, `groundWindow.ts` and the sim worker's fine rows). Walking, shooting and AI still read the solid core.
- Phones: container frames and the rib bump are left out.
- Checked: `fortress-check` (new: the drawn sand inside every wall is its drift and nothing else), stills of the fortress, hub and POI labs. Not measured: GPU cost on a real card.

## Decisions
- Containers' paints are faded (oxide, olive, slate, bone, ochre) instead of the flat red, yellow and black (Claude, after `docs/art-style.md`).
- For Keith to revisit: how worn it is (Rust runs, Chipped edges, Painted markings).
