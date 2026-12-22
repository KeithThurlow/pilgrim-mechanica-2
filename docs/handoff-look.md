# Handoff: lighting, effects and fortress look (Claude, `claude/project-thread-h94am2`, 2026-12-22)

Three changes, each its own PR to main:
1. **Fortress scrap kit** (`src/look/siegeKit.ts`): merged (#413). Note: `docs/changes/2026-12-22-fortress-kit.md`.
2. **Picture pass** (`src/look/finish.ts`): built. Left: a still on WebGPU, stills with and without `?nofinish`, `npm run smoke -- --quick`.
3. **Torn fire, smoke and mist** (`src/fx/flameFx.ts`): built. Left: stills of the flamer, its change note, `fire-check`.

Known: headless WebGPU is a software card and hangs on big scenes; the flat walker lab works. Frame cost and anything on a phone need Keith's hardware. Delete this file with the last merge.
