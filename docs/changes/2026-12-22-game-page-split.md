# The game's page split into files

Claude on `claude/project-thread-clplwc`, 2026-12-22 (Keith's December review). No change to play.

- `labs/convoy/main.ts` (1,270 lines, the page every feature thread edits) is now 940: `values.ts` (every tuning value, slider
  and topic), `start.ts` (where start flags put you), `demo.ts`, `pickables.ts` (hold-V).
- Start flags are a table: a new one is one entry in `STARTS`, not a block in `restart()` plus two hand-kept lists of flags.
- New `tools/start-probe.mjs` writes the game's state from 44 starts at a fixed step with randomness pinned; the same code gives
  the same file every time. Use it for any refactor of the game page.

Checked: start-probe, before and after, all starts the same; smoke check; typecheck; full `npm test`.
