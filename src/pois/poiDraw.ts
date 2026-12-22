// Draws a POI site: its props merged into one mesh in the scrap kit's material (one draw call per POI; src/look/siegeKit.ts), flat decals for scorches
// and ruts that follow the ground, and burnt raider vehicles from src/vehicles/carBody.ts. Stand-in geometry: rocks,
// plates, struts, I-beam ribs, curved hull plates, a capsule pod; looks can be swapped without touching the sim.
import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ground } from "../mech/walker";
import { CarBody } from "../vehicles/carBody";
import type { PoiSite, PropDef, Tone } from "./site";
import { KitGeo, KIND, PAINT, dice } from "../look/siegeKit";

const TONE: Record<Tone, number> = {
  rock: 0x9c8468, rockDark: 0x7a6650, steel: 0x7a766e, hull: 0xbdb6a6, rust: 0x7d4426, dark: 0x3b3632,
  burnt: 0x2f2b28, hazard: 0xc2922e, cloth: 0xb0764c, olive: 0x606044, scorch: 0x2a2420, rut: 0x8a7458,
};

/** Containers take the kit's faded paints; some grey ones come up slate blue. */
const paintOf = (t: Tone, seed: number) => (t === "steel" && seed > 0.45 ? PAINT.slate : (PAINT as Partial<Record<Tone, number>>)[t] ?? TONE[t]);
/** How far a container on the ground carries on down (m), over dips under it. */
const SKIRT = 1.1;
/** Tones that are metal: their boxes get welded-plate detail once they're big enough to show it. */
const METAL = new Set<Tone>(["steel", "hull", "rust", "dark", "olive", "burnt"]);

/** A soft round alpha falloff for the decals. */
function falloff() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  // alphaMap reads the green channel: white in the middle fading to black at the rim, fully opaque pixels.
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 64);
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.55, "#ccc");
  grad.addColorStop(1, "#000");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}
let DECAL: Record<"scorch" | "rut", THREE.MeshStandardMaterial> | null = null;
function decalMats() {
  if (DECAL) return DECAL;
  const a = falloff();
  const mk = (color: number, opacity: number) => new THREE.MeshStandardMaterial({
    color, roughness: 1, metalness: 0, transparent: true, opacity, alphaMap: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  return (DECAL = { scorch: mk(TONE.scorch, 0.75), rut: mk(TONE.rut, 0.55) });
}

const e = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);

export class PoiDraw {
  readonly group = new THREE.Group();
  readonly meshes: THREE.Mesh[] = [];
  readonly vehicles: CarBody[] = [];

  /**
   * rut: when given, rut discs are offered to it first (the dent layer presses them into the ground); it returns
   * true if it took one, else the disc is drawn as a flat decal.
   */
  constructor(readonly site: PoiSite, ground: Ground, rut?: (d: PropDef) => boolean) {
    const p = site.place;
    const oy = ground.height(p.x, p.z);
    this.group.position.set(p.x, oy, p.z);
    this.group.name = p.kind;
    const kit = new KitGeo();
    for (const d of site.props) {
      if (d.shape === "disc") { if (!(d.tone === "rut" && rut?.(d))) this.decal(d, ground, oy); continue; }
      e.set(d.pitch, d.yaw, d.roll, "YXZ");
      q.setFromEuler(e);
      const floor = ground.height(d.x, d.z) - oy, y = floor + d.y, seed = dice(d.x, d.z, d.y);
      m.compose(new THREE.Vector3(d.x - p.x, y, d.z - p.z), q, one);
      if (d.shape === "container") {
        // The sand it stands in: the ground as drawn here is under the walls' core, so its foot is just its own bottom.
        const foot = y - (Math.abs(d.size[1]) / 2);
        kit.container(m, d.size, paintOf(d.tone, seed), { seed, door: d.door, base: d.low ? foot + 0.2 : -1e3, skirt: d.low ? SKIRT : 0 });
        continue;
      }
      if (d.shape === "box") {
        const big = Math.max(...d.size) > 1.1, kind = d.tone === "hazard" ? KIND.HAZARD : big && METAL.has(d.tone) ? KIND.PLATE : KIND.BLOCK;
        kit.box(m, d.size, TONE[d.tone], kind, { seed, base: floor });
        continue;
      }
      const g = shape(d);
      if (g) kit.shape(g, m, TONE[d.tone], { seed, base: d.shape === "rock" ? undefined : floor, kind: d.shape === "cloth" ? KIND.CLOTH : KIND.PLAIN });
    }
    if (!kit.empty) {
      const mesh = kit.mesh();
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
    for (const w of site.vehicles) {
      const body = new CarBody(w.kind);
      body.setWrecked(true);
      body.root.position.set(w.x - p.x, ground.height(w.x, w.z) + body.v.rideHeight - w.sink - oy, w.z - p.z);
      body.root.rotation.set(w.pitch, w.yaw, w.roll, "YXZ");
      body.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.group.add(body.root);
      this.vehicles.push(body);
      this.meshes.push(...body.meshes());
    }
    this.group.updateMatrixWorld(true);
    // Nothing on a site moves once placed: its matrices are worked out once, not every frame.
    this.group.traverse((o) => { o.matrixAutoUpdate = false; });
  }

  /** A flat decal following the ground (a grid of 9 x 9 points over its ellipse). */
  private decal(d: PropDef, ground: Ground, oy: number) {
    const p = this.site.place, N = 8;
    const g = new THREE.PlaneGeometry(d.size[0] * 2, d.size[2] * 2, N, N).rotateX(-Math.PI / 2).rotateY(d.yaw);
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + d.x, z = pos.getZ(i) + d.z;
      pos.setXYZ(i, x - p.x, ground.height(x, z) + 0.05 - oy, z - p.z);
    }
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, decalMats()[d.tone === "rut" ? "rut" : "scorch"]);
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    this.group.add(mesh);
  }

  dispose() {
    this.group.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh && mm.geometry) mm.geometry.dispose(); });
    this.group.removeFromParent();
  }
}

/** Geometry for one prop, centred, in its own frame. */
function shape(d: PropDef): THREE.BufferGeometry | null {
  const [sx, sy, sz] = d.size;
  switch (d.shape) {
    case "cyl": return new THREE.CylinderGeometry(sx, sx, sy, 8);
    case "cone": return new THREE.ConeGeometry(sx, sy, 10);
    case "pod": return new THREE.CapsuleGeometry(sx, Math.max(0.1, sy - 2 * sx), 4, 12);
    case "rock": {
      const g = new THREE.DodecahedronGeometry(0.5, 0);
      // Lumpy: push each corner in or out by a hash of its position and the rock's place.
      const pos = g.getAttribute("position");
      const seed = d.x * 12.9898 + d.z * 78.233;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const h = Math.sin(seed + x * 41.3 + y * 17.1 + z * 29.7) * 43758.5453;
        const k = 0.8 + 0.35 * (h - Math.floor(h));
        pos.setXYZ(i, x * k * sx, y * k * sy, z * k * sz);
      }
      return g;
    }
    case "arc": {
      // A curved hull plate: an annular sector (about 70 degrees) of chord sx and thickness sy, extruded sz along z.
      const half = (35 * Math.PI) / 180, R = sx / (2 * Math.sin(half));
      const s = new THREE.Shape();
      s.absarc(0, 0, R, Math.PI / 2 - half, Math.PI / 2 + half, false);
      s.absarc(0, 0, R - sy, Math.PI / 2 + half, Math.PI / 2 - half, true);
      const g = new THREE.ExtrudeGeometry(s, { depth: sz, bevelEnabled: false, curveSegments: 6 });
      g.translate(0, -R + R * (1 - Math.cos(half)) * 0.5, -sz / 2);
      return g;
    }
    case "rib": {
      // An I-beam: two flanges and a web, along z.
      const f = Math.max(0.04, sy * 0.15);
      const parts = [
        new THREE.BoxGeometry(sx, f, sz).translate(0, (sy - f) / 2, 0),
        new THREE.BoxGeometry(sx, f, sz).translate(0, -(sy - f) / 2, 0),
        new THREE.BoxGeometry(Math.max(0.04, sx * 0.2), sy - 2 * f, sz),
      ];
      const g = mergeGeometries(parts.map((p) => p.toNonIndexed()), false)!;
      parts.forEach((p) => p.dispose());
      return g;
    }
    case "cloth": {
      // A sheet lying on the sand in soft folds.
      const g = new THREE.PlaneGeometry(sx, sz, 6, 8).rotateX(-Math.PI / 2);
      const pos = g.getAttribute("position");
      for (let i = 0; i < pos.count; i++) pos.setY(i, 0.12 * Math.sin(pos.getX(i) * 2.3 + pos.getZ(i) * 0.9) + 0.06);
      return g;
    }
    default: return null;
  }
}
