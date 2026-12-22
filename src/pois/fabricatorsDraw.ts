// Draws a hub's fabricator towers (cosmetic): a dark housing with hazard collars, vent banks, a stack and a hot glow at the top
// while it works; a burnt, squat stump once it's down. Stand-in boxes (src/pois/fabricators.ts is the sim).
import * as THREE from "three/webgpu";
import { KitGeo, KIND } from "../look/siegeKit";
import type { Fabricators, FabState } from "./fabricators";

const DARK = 0x4a4640, STEEL = 0x8a857a, HAZARD = 0xc2922e, BURNT = 0x26221f;
const M = new THREE.Matrix4();
const glow = new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a10, emissiveIntensity: 2.5, roughness: 0.5 });

export class FabricatorsDraw {
  readonly group = new THREE.Group();
  private drawn = new Map<FabState, { g: THREE.Group; down: boolean }>();

  constructor(private fabs: Fabricators) {}

  meshes(): THREE.Object3D[] { return [...this.drawn.values()].map((d) => d.g); }

  update() {
    const live = new Set(this.fabs.list);
    for (const [s, d] of this.drawn) if (!live.has(s) || d.down !== s.down) { this.group.remove(d.g); dispose(d.g); this.drawn.delete(s); }
    for (const s of live) if (!this.drawn.has(s)) { const g = build(s, this.fabs.v.hubFabH); this.group.add(g); this.drawn.set(s, { g, down: s.down }); }
  }
}

function build(s: FabState, H: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(s.fab.x, s.floor, s.fab.z);
  g.rotation.y = s.fab.a;
  const kit = new KitGeo(), opt = { seed: (Math.abs(s.fab.x * 0.37 + s.fab.z * 0.73)) % 1, base: 0 };
  const box = (color: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, kind: number = KIND.PLATE) => kit.box(M.makeTranslation(x, y, z), [sx, sy, sz], color, kind, opt);
  const cyl = (color: number, r: number, h: number, x: number, y: number, z: number) => kit.shape(new THREE.CylinderGeometry(r, r, h, 12), M.makeTranslation(x, y, z), color, opt);
  const done = () => { g.add(kit.mesh()); return g; };
  if (s.down) {
    // A burnt stump: the housing's foot, its top slewed off beside it.
    const h = H * 0.3;
    box(BURNT, 6, h, 6, 0, h / 2, 0);
    kit.box(new THREE.Matrix4().makeRotationZ(0.35).setPosition(1.2, h + 0.5, 0.4), [4, 1.6, 4.4], BURNT, KIND.PLATE, opt);
    for (const [x, z] of [[-2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]]) box(BURNT, 0.5, h * 1.6, 0.5, x, h * 0.8, z, KIND.BLOCK);
    return done();
  }
  // A plated housing on a wider foot, corner columns, two hazard collars, vent banks, a shoulder and the stack.
  box(DARK, 7, H * 0.16, 7, 0, H * 0.08, 0);
  box(STEEL, 5.6, H, 5.6, 0, H / 2, 0);
  for (const x of [-2.75, 2.75]) for (const z of [-2.75, 2.75]) box(DARK, 0.7, H * 0.98, 0.7, x, H * 0.49, z, KIND.BLOCK);
  box(HAZARD, 6.3, 0.9, 6.3, 0, H * 0.62, 0, KIND.HAZARD);
  for (const y of [H * 0.3, H * 0.9]) box(DARK, 6.4, 0.4, 6.4, 0, y, 0, KIND.BLOCK);
  for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) {
    box(DARK, 3.4, 0.18, 0.5, 0, H * 0.72 + i * 0.42, sd * 2.85, KIND.BLOCK);
    box(DARK, 0.5, 0.18, 3.4, sd * 2.85, H * 0.72 + i * 0.42, 0, KIND.BLOCK);
  }
  box(DARK, 4.2, 1, 4.2, 0, H + 0.5, 0);
  cyl(STEEL, 1, 5, 0, H + 2.5, 0);
  cyl(DARK, 1.2, 0.5, 0, H + 1.6, 0);
  cyl(DARK, 0.35, 3.4, 1.55, H + 1.7, 1.2);
  const hot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.6, 12), glow);
  hot.position.y = H + 5.1; hot.castShadow = true;
  g.add(hot);
  return done();
}

function dispose(g: THREE.Group) { g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
