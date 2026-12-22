# The crane always grips, and nothing covers the bay

Claude on `claude/project-thread-01prxq`, 2026-12-22 (Keith's December review; found in headless play).

- **Crane pick-up could hang for good** (`src/convoy/carry.ts` `reachFor`). Walking against the convoy's side, the cradle
  hung 0.1 m over the mech for over 70 s and never came down: it waited for the crane's axes to match the mech's speed,
  and hips jolting every step never let it. Now 0.25 s within 1.2 m of being over the mech is enough.
- **Bay and inventory:** the hull and energy bars and the big notes were drawn over their left column and top (`lab.css`).
- `window.__carry` for probes, like `__loop`.

Checked: `convoy-check` has a jolting pick-up, which fails on the old code and takes 12.7 s now; a headless trip home was
banked twice in a row. Full `npm test`, smoke `--quick`, one screenshot of the bay.

## Decisions

- Claude: the bars and notes hide while either screen is open.
