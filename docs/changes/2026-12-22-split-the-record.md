# The shared record split into small files

Claude on `claude/project-thread-clplwc`, 2026-12-22. Keith: "have a look at the game and make improvements as you see fit
(architecture, models etc)".

- `state.md` was 800 KB (about 200,000 tokens; every session is told to read it first) with 14 systems entered twice,
  and each parallel branch added at the same spot. Now an index of 3 KB; systems in `docs/systems/<area>.md`, changes one
  file each in `docs/changes/`, history in `docs/changes/archive/`, gaps in `docs/known-gaps.md`.
- `CLAUDE.md` 41 KB to 13 KB: the URL flags moved to `docs/lab-flags.md`, the file list to `docs/layout.md`. Keith's
  ground rules are kept; 8 and 10 now say where records go.
- Doubled entries: the newer copy is kept; sentences only the older one had follow it, marked to check against the code.
- New `tools/docs-check.ts` holds the sizes, one entry per system, and the index matching the files.

Checked: docs-check, typecheck. No game code changed.

## Decisions

- Records live in one file per change instead of the top of `state.md` and `docs/decisions.md`. Raised and decided:
  Claude. Open for Keith: rules 8 and 10 are his wording changed; say so if you want them back as they were.
