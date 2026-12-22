// The vehicles built in code (war rig, tank, party bus) and every vehicle's turret and code-built wheels, as painted
// geometries. Built once per kind, colour and layout and shared by every vehicle that matches.
import type * as THREE from "three/webgpu";
import type { Piece } from "../../look/modelKit";
import type { CarKind, CarValues } from "../car";
import { partyBus } from "./partyBus";
import { RIG_GUNS, type GunKind, type V3n } from "./rigGuns";
import { finish, rigPaint } from "./rigKit";
import { rigRoadWheel, rigWheel } from "./rigWheels";
import { tank } from "./tank";
import { warRig } from "./warRig";

export type { GunKind } from "./rigGuns";
export { busFrame } from "./partyBus";

/** A vehicle's body and where things go on it: turrets, lamps (x, y, z in front, x, y, z behind), the grime's band. */
export interface RigLayout { body: Piece; turrets: { at: V3n; gun: GunKind }[]; lamps: [number, number, number, number, number, number]; grime: [number, number] }

const RIGS: Partial<Record<CarKind, (v: CarValues) => RigLayout>> = { warRig, tank, partyBus };
/** The bus's own paint; a salvaged turret keeps the old army green under its patches. */
const TEAL = 0x4d8a84, RUST = 0x7a3a1f, OLIVE = 0x5f6040;

const cache = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  let g = cache.get(key) as T | undefined;
  if (g === undefined) cache.set(key, (g = make()));
  return g;
}
const LAYOUT = ["track", "wheelbase", "wheelRadius", "rideHeight", "frontAxles", "rearAxles", "axleGap", "roadWheels"] as const;

/** A code-built kind's body and layout, or null (the trucks, which have a model or their boxes). */
export function rigBody(kind: CarKind, color: number, val: CarValues): (Omit<RigLayout, "body"> & { geometry: THREE.BufferGeometry }) | null {
  const make = RIGS[kind];
  if (!make) return null;
  return once(`${kind}:${color}:${LAYOUT.map((k) => val[k]).join()}`, () => {
    const { body, ...rest } = make(val);
    return { ...rest, geometry: finish(body, kind === "partyBus" ? rigPaint(TEAL, RUST) : rigPaint(color), ...rest.grime) };
  });
}

export function rigGun(kind: GunKind, color: number) {
  return once(`gun:${kind}:${color}`, () => {
    const g = RIG_GUNS[kind](), paint = rigPaint(color);
    // The salvaged one's own shell is olive ("detail"), its patches the truck's colour.
    if (kind === "salvaged") paint.detail = OLIVE;
    return { housing: finish(g.housing, paint, g.low - 0.4, g.low), gun: finish(g.gun, paint, -9, -8), pivot: g.pivot, muzzle: g.muzzle };
  });
}

export function rigWheelGeometry(R: number, width: number, side: 1 | -1, road: boolean): THREE.BufferGeometry {
  return once(`wheel:${R}:${width}:${side}:${road}`, () => finish((road ? rigRoadWheel : rigWheel)(R, width, side), rigPaint(0x6b6a66, 0x5b4a3a), -9, -8));
}
