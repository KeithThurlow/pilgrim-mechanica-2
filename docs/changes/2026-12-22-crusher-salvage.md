# Crushers leave you something to salvage

Claude on `claude/project-thread-01prxq`, 2026-12-22 (Keith's December review; found in headless play).

Three in four salvage sites have a crusher, standing up once you're within 550 m. It ate a spot every 8 s from then on,
and you need over a minute to walk that far, so sites were often bare on arrival. In the headless run the first
supply pod, 96 m from the drop, was gone before the mech got there.

- **It waits:** it eats only once the player is within `crusherGraze` 100 m of the site.
- **It gives it back:** the scrap it ate spills out when you kill it (`crusherBelly` 1 = all of it), as far as the cargo
  holds. That makes Keith's choice (salvage beside it, or kill it and call a swarm) pay either way.

Files: `src/expedition/crusherSites.ts` (`belly`, `onBelly`), `loop.ts`, `loot.ts` (`spill`).

Checked: `crushersites-check`: nothing eaten in 60 s at 200 m; 3 of 4 spots left after walking in; a kill spills exactly
what it ate. In headless play the pod paid 13 scrap and its crusher 63. Full `npm test`, smoke `--quick`.

## Decisions

- Open for Keith: is a full refund too kind? `crusherBelly` 0.5 makes letting it eat cost something.
