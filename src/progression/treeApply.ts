// What the passive tree does to a fitted mech: its sums (tree.ts) folded into the loadout's resolved values, after
// resolve() and before applyLoadout(), so the mech, its guns and its summoner gear all see one set of numbers. Pure.
// Percentages multiply (1 + sum, never below 0.1); times divide by it; drones and dash charges add whole units.
// Guns on their own rolled stats (`own`) get the same pushes there, so the weapon sims see them too.
import type { Resolved } from "../items/loadout";
import { isEnergy } from "../weapons/energy/energySim";
import type { TreeSums } from "./tree";

const mul = (x: number) => Math.max(0.1, 1 + x);

export function applyTree(r: Resolved, t: TreeSums): Resolved {
  const v = r.values;
  v.hull *= mul(t.hull);
  v.armour *= mul(t.armour);
  v.sprintSpeed *= mul(t.sprint);
  v.walkSpeed *= mul(t.walk);
  v.turnRate *= mul(t.turn);
  v.dashRecharge /= mul(t.dashRecharge);
  v.dashCharges = Math.max(0, Math.round(v.dashCharges + t.dashCharges));
  v.reactorCap *= mul(t.energyCap);
  v.reactorRegen *= mul(t.energyRegen);
  v.mechRadar *= mul(t.radar);
  v.gearSalvage *= mul(t.salvage);
  // The shared gun sliders (the first gun's): what a plain minigun reads.
  v.fireRate *= mul(t.fireRate);
  v.roundDamage *= mul(t.gunDamage);
  v.ammoPerGun = Math.max(1, Math.round(v.ammoPerGun * mul(t.magazine)));
  v.reloadTime /= mul(t.reload);
  v.spread *= mul(t.spread);
  for (const g of [r.guns.left, r.guns.right]) {
    if (!g) continue;
    const energy = isEnergy(g.cls ?? "minigun"), melee = g.cls === "melee";
    const dmg = mul(energy ? t.energyDamage : t.gunDamage);
    g.damage *= dmg;
    if (g.own && "damage" in g.own) g.own.damage *= dmg;
    if (energy || melee) continue;
    const rate = mul(t.fireRate);
    g.fireRate *= rate;
    g.ammo = Math.max(1, Math.round(g.ammo * mul(t.magazine)));
    if (g.reload !== undefined) g.reload /= mul(t.reload);
    g.spread *= mul(t.spread);
    if (g.own) {
      if ("fireRate" in g.own) g.own.fireRate *= rate;
      if ("cooldown" in g.own) g.own.cooldown /= rate;
      if ("magazine" in g.own) g.own.magazine = Math.max(1, Math.round(g.own.magazine * mul(t.magazine)));
      if ("reload" in g.own) g.own.reload /= mul(t.reload);
      if ("spread" in g.own) g.own.spread *= mul(t.spread);
    }
  }
  // Summoner gear: builds faster; drone racks carry more (only with drones fitted: the tree leans a build, it doesn't
  // hand out gear).
  const b = mul(t.build), sm = r.summons;
  sm.replicaBuild /= b; sm.replicaRebuild /= b; sm.droneRebuild /= b; sm.swarmRebuild /= b;
  if (sm.drones > 0) sm.drones = Math.max(0, Math.round(sm.drones + t.drones));
  return r;
}
