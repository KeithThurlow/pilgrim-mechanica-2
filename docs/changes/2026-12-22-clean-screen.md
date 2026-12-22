# A clear play screen in the convoy lab

Claude on `claude/project-thread-01prxq`, 2026-12-22 (Keith's December review).

- **Sliders and the controls line fold away** in the convoy lab: they covered the right fifth of the screen, the mech
  doll and the action bar. `T`, the "Tune · help" button or a hold-V click brings them back; the choice is remembered in
  the browser. `tuck: true` on `tweakPanel` (`src/core/tweaks.ts`, `lab.css`) turns it on for a lab; other labs are as before.
- **Notes stack** (`expeditionHud.ts`): up to three, newest on top. Before, any note wiped the last, so a repair kit
  picked up hid "Raid coming".
- **Less noise:** a fight decided off the field is announced only within `clashNote` 900 m (was 1,500); a trip with nothing says
  "Back aboard, empty-handed", not "Banked 0 scrap"; the pad line is hidden until pickups are bought, unless within 150 m.

Checked: one drawn screenshot of the convoy lab, `npm test`, smoke `--quick`.

## Decisions

- Claude: folded by default, for Keith too. Open for Keith: if you'd rather see the sliders at all times, press T once.
