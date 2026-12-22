# Fire, smoke and mist in torn shapes instead of round discs (Keith 2026-12-22: "make improvements as you see fit (architecture, models etc)"; Claude on `claude/project-thread-h94am2`)
- `src/fx/flameFx.ts`: tongues and lobes in world space, streaming upward, eat into each sprite from its rim, so sprites lying over each other read as one body. Thin parts burn a deeper shade of their own colour (orange to red, ice to blue). A few sines, no textures.
- Phones keep the plain round sprites and their cost.
- Checked: a still of the flamer and Inferno projector; the full `npm test`. Not measured: GPU cost on a real card.

## Decisions
- For Keith to revisit: whether the flames in motion are too busy; how torn they are is fixed in the shader for now (Claude).
