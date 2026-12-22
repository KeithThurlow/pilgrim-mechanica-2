// Every robot model by name, built once and shared by whoever draws it: the living (robotsDraw.ts, instanced) and the
// dead (src/physics/deadDraw.ts, whose parts name the models they wear: robotRagdoll in src/physics/bodies.ts).
import type * as THREE from "three/webgpu";
import { cutterBody } from "./cutter";
import { excavatorBody, excavatorFoot, excavatorShin, excavatorThigh } from "./excavator";
import { midShin, midThigh } from "./midLeg";
import { quadBody, quadTurret, quadWeapon } from "./quad";
import { scrapperBody, scrapperShin, scrapperThigh } from "./scrapper";

const BUILD = {
  scrapperBody, scrapperThigh, scrapperShin, cutterBody, midThigh, midShin, quadBody, quadTurret,
  quadGun0: () => quadWeapon(0), quadGun1: () => quadWeapon(1), quadGun2: () => quadWeapon(2), quadGun3: () => quadWeapon(3),
  excavatorBody, excavatorThigh, excavatorShin, excavatorFoot,
} satisfies Record<string, () => THREE.BufferGeometry>;
export type RobotModel = keyof typeof BUILD;

const built = new Map<RobotModel, THREE.BufferGeometry>();
export function robotModel(name: RobotModel): THREE.BufferGeometry {
  let g = built.get(name);
  if (!g) built.set(name, (g = BUILD[name]()));
  return g;
}

/** The most dead of each model drawn at once (src/physics/deadDraw.ts; past it they fall back to plain boxes). */
export const ROBOT_DEAD_CAPS: Record<RobotModel, number> = {
  scrapperBody: 400, scrapperThigh: 1600, scrapperShin: 1600, cutterBody: 150, midThigh: 800, midShin: 800, quadBody: 80, quadTurret: 80,
  quadGun0: 80, quadGun1: 80, quadGun2: 80, quadGun3: 80, excavatorBody: 40, excavatorThigh: 160, excavatorShin: 160, excavatorFoot: 160,
};
