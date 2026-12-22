# The ground patch's edge always meets the chunks; dents-check no longer depends on machine speed

Claude on `claude/project-thread-clplwc`, 2026-12-22. dents-check failed about half its runs on a busy machine ("the
patch's coarse grid is the chunks' own beside the plough", up to 1.6 m) and blocked merging.

- Not a bug in what is worked out: with time to finish, nothing is left wrong. But the patch's changed rows waited on a wall-clock
  budget (`patchBudget`), so on a slow frame the detail patch's edge stood off the chunk it meets for a few frames (3 at
  0.3 ms, 30 at none). A phone in a fight could show that beside the plough.
- `src/world/groundWindow.ts`: changed coarse rows are refilled the frame they change, whatever the budget (they are
  copied off the chunks). Fine rows still wait on it.
- `tools/dents-check.ts` part 7 runs with unlimited and with no budget instead of the real clock, and asks for an exact
  match in both.

Checked: the check 8 of 8 with eight running at once on four cores, full `npm test`, convoy pages in the smoke check.
