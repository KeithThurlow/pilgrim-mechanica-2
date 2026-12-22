# A final picture pass on the PC (Keith 2026-12-22: "make improvements as you see fit (architecture, models etc)"; Claude on `claude/project-thread-h94am2`)
- `src/look/finish.ts` (new): the scene is drawn to an HDR texture, then one full-screen pass adds contact shading, a glow round what is brighter than white, a thin sunlit rim where a unit or wall stands clear of the ground behind it, fire that keeps its colour instead of burning out to white, and a light grade (contrast, colour, darker corners). Sliders: Light › Picture.
- `src/core/app.ts` draws through it once the desert light hands it values. Phones never make one, so they draw as before. `?nofinish` turns it off to compare.
- `src/core/asyncShaders.ts`: full-screen passes build their shaders at once; skipped, they would leave the screen black.
- Contact shading is our own (12 taps at half size): three's GTAO gathers from the depth texture, which WebGPU can't do on a multisampled one.

## Decisions
- On by default on the PC; the glow starts above white, so sunlit sand never glows (Claude).
- For Keith to revisit: its frame cost on his PC (first thing to turn down: Contact shading, then the whole pass), and how strong the glow and contrast are.
