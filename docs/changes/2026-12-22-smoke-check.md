# A browser smoke check, and the two broken labs it found

Claude on `claude/project-thread-clplwc`, 2026-12-22 (Keith's December review).

- `npm run smoke` (`tools/smoke.mjs`) opens every lab and the convoy lab's main situations headless and fails on any error.
  Until now nothing ran the pages before Keith did: "never run in a browser" is all over the old notes.
- **Fortress lab crashed** when a fortress mech with a sword loaded: the lab leaves the loot and loadout values out, so
  every stat of the mech's items was NaN (without a sword it fought on with NaN damage). `src/game/fieldRival.ts` now puts
  those defaults under the lab's values. The convoy lab had them, so its fortresses were fine.
- **Parts lab** threw on a hull: the Rampart's torso is a group now, not a mesh. It measures the group.
- `?strict` (`src/core/strictValues.ts`) reports values read but never set, the cause of the first one.
- Walker lab: `?norender` skips the GPU dent layer like the other labs (it ran at 4 fps headless).

Checked: smoke 45/45, full `npm test`.
