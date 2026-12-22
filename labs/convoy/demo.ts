// Demo: walk in beside the bay, picked up, walk to a parking bay and park, stand, walk to a launch pad (sides
// alternate), launched, walk off out of range, come back.
import type { MoveCommand } from "../../src/mech/walker";
import { MechUnit } from "../../src/game/mechUnit";
import { CraneCarry } from "../../src/convoy/carry";
import { deckLayout, walkToSpot } from "../../src/convoy/deck";
import { ExpeditionLoop } from "../../src/expedition/loop";
import type { ConvoyValues } from "./values";

export interface DemoWorld { V: ConvoyValues; params: URLSearchParams; carry: CraneCarry; player: MechUnit; loop: ExpeditionLoop }

export function convoyDemo({ V, params, carry, player, loop }: DemoWorld): (dt: number) => MoveCommand {
  const sim = player.sim;
  const walkOffDemo = params.has("walkoff") ? (params.get("walkoff") || "walk") : null;
  const demo = { stage: "park" as "park" | "launch", wait: 0, awayFor: 0, leaving: false, side: 1 as 1 | -1 };
  return function demoCmd(dt: number): MoveCommand {
    const p = carry.platform, still = { x: 0, z: 0, sprint: false };
    const spots = deckLayout(p, V).spots;
    if (carry.state === "aboard" || carry.state === "parked" || carry.state === "launching") {
      if (carry.state === "parked") {
        demo.wait += dt;
        if (demo.wait > 5 && carry.phase === "settle") { carry.togglePark(sim); demo.stage = "launch"; }
        return still;
      }
      if (carry.state === "launching") return still;
      if (demo.stage === "park") {
        const b = spots.find((s) => s.kind === "park" && Math.sign(s.x) === demo.side)!;
        const c = walkToSpot(sim, p, b.x, b.z, 0.5);
        if (c.x === 0 && c.z === 0) { demo.wait += dt; if (demo.wait > 0.8 && carry.togglePark(sim)) demo.wait = 0; }
        return c;
      }
      // ?walkoff: straight off the side at a walk (?walkoff=dash: dashing off) instead of the crane's launch pad.
      if (walkOffDemo) {
        const c = { x: p.left.x * demo.side, z: p.left.z * demo.side, sprint: false };
        if (walkOffDemo === "dash" && Math.abs(p.toLocal(sim.pos.x, sim.pos.z).x) > 3) player.tryDash(c.x, c.z);
        return c;
      }
      const pad = spots.find((s) => s.kind === "launch" && s.side === demo.side)!;
      return walkToSpot(sim, p, pad.x, pad.z, 0.5);
    }
    if (carry.state === "landing") { demo.leaving = true; demo.stage = "park"; demo.wait = 0; }
    if (carry.state === "walking" && demo.leaving) {
      // Out on an expedition: to the nearest POI ahead, strip a couple of spots, then home.
      const f = loop.demoField();
      if (f) return f;
      if (carry.armed && loop.exp.state === "out") { demo.leaving = false; demo.side = -demo.side as 1 | -1; }
      // Nothing to strip: off to the side and ahead a little, until out of range for a few seconds.
      if (carry.armed) demo.awayFor += dt;
      if (demo.awayFor > 5) { demo.awayFor = 0; demo.leaving = false; demo.side = -demo.side as 1 | -1; }
      const l = p.toLocal(sim.pos.x, sim.pos.z), s = Math.sign(l.x) || 1;
      return { x: p.left.x * s + p.fwd.x * 0.8, z: p.left.z * s + p.fwd.z * 0.8, sprint: true };
    }
    if (carry.state === "lifting") return still;
    // Far out: for the return point first.
    const home = loop.demoHome();
    if (home) return home;
    // Walk to a spot beside the crane, keeping up with the convoy.
    const l = p.toLocal(sim.pos.x, sim.pos.z), s = Math.sign(l.x) || 1;
    const at = p.toWorld(s * 15, 0, carry.crane.mount + 4 * p.craneEnd);
    const dx = at.x - sim.pos.x, dz = at.z - sim.pos.z, d = Math.hypot(dx, dz);
    if (d < 2) return { x: p.fwd.x * (p.speed / V.walkSpeed), z: p.fwd.z * (p.speed / V.walkSpeed), sprint: false };
    return { x: dx / d, z: dz / d, sprint: d > 12 };
  };
}
