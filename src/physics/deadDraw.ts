// Draws the death physics' ragdolls, posed from the physics (or the frozen pose), sunk into the sand at the end of the
// body's life. A part that wears models (PartSpec.wear: the robots) is drawn with them, burnt out; any other as a box
// (the bandits). All instanced. Vehicle wrecks and mechs are drawn by their own bodies.
import * as THREE from "three/webgpu";
import type { DeathPhysics, PartSpec, Wear } from "./deaths";

const MAX_PARTS = 4000;

class Pool {
  n = 0;
  readonly mesh: THREE.InstancedMesh;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly cap: number) {
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.count = 0;
  }
  put(m: THREE.Matrix4, c: THREE.Color) {
    this.mesh.setMatrixAt(this.n, m);
    this.mesh.setColorAt(this.n++, c);
  }
  finish() {
    const im = this.mesh.instanceMatrix, ic = this.mesh.instanceColor!, n = this.n;
    if (n || this.mesh.count) {
      // Only what's drawn is uploaded.
      im.clearUpdateRanges(); im.addUpdateRange(0, Math.max(1, n) * 16); im.needsUpdate = true;
      ic.clearUpdateRanges(); ic.addUpdateRange(0, Math.max(1, n) * 3); ic.needsUpdate = true;
    }
    this.mesh.count = n;
    this.n = 0;
  }
}

export class DeadDraw<Name extends string = never> {
  readonly group = new THREE.Group();
  private boxes: Pool;
  private worn = new Map<string, Pool>();
  private m = new THREE.Matrix4(); private ml = new THREE.Matrix4();
  private s = new THREE.Vector3(); private p = new THREE.Vector3(); private q = new THREE.Quaternion();
  private c = new THREE.Color();

  /** models: the geometry of each named model parts can wear; caps: the most of each drawn at once. */
  constructor(private phys: DeathPhysics, model?: (name: Name) => THREE.BufferGeometry, caps?: Record<Name, number>) {
    this.boxes = new Pool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), MAX_PARTS);
    this.group.add(this.boxes.mesh);
    if (!model || !caps) return;
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.08 });
    for (const name of Object.keys(caps) as Name[]) {
      const pool = new Pool(model(name), paint, caps[name]);
      this.worn.set(name, pool);
      this.group.add(pool.mesh);
    }
  }

  update() {
    for (const d of this.phys.dead) {
      if (d.kind !== "ragdoll") continue; // vehicles and mechs draw themselves
      for (let i = 0; i < d.parts.length; i++) {
        this.p.copy(d.pos[i]).setY(d.pos[i].y - d.sink);
        const part = d.parts[i];
        if (!part.wear || !this.wear(part.wear, d.quat[i])) this.box(part, d.quat[i]);
      }
    }
    this.boxes.finish();
    for (const pool of this.worn.values()) pool.finish();
  }

  /** Draw a part's models at this.p; false when there's no room for its first. */
  private wear(wear: Wear[], q: THREE.Quaternion): boolean {
    const first = this.worn.get(wear[0].model);
    if (!first || first.n >= first.cap) return false;
    this.m.compose(this.p, q, this.s.set(1, 1, 1));
    for (const w of wear) {
      const pool = this.worn.get(w.model);
      if (!pool || pool.n >= pool.cap) continue;
      this.ml.compose(this.p.fromArray(w.at), this.q.fromArray(w.rot), this.s.fromArray(w.scale)).premultiply(this.m);
      pool.put(this.ml, this.c.setHex(w.tint).multiplyScalar(this.phys.v.deadShade));
    }
    return true;
  }

  private box(part: PartSpec, q: THREE.Quaternion) {
    if (this.boxes.n >= this.boxes.cap) return;
    const h = part.half;
    this.m.compose(this.p, q, this.s.set(h[0] * 2, h[1] * 2, h[2] * 2));
    this.boxes.put(this.m, this.c.setHex(part.color));
  }
}
