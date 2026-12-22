// Draws the lookout towers (cosmetic): three levels of containers, each crossed over the one below, a sandbag rim
// round the top and a scrap pole; shot down, the stack topples away (a turn about its base edge) and lies there.
import * as THREE from "three/webgpu";
import { BOX } from "./fortress";
import { KitGeo, KIND, PAINT, dice } from "../look/siegeKit";
import type { Towers, TowerState } from "./towers";

const TONES = [PAINT.rust, PAINT.olive, PAINT.steel, PAINT.dark, PAINT.slate, PAINT.rust];
const BAG = 0xb09a72;
const pole = new THREE.MeshStandardMaterial({ color: 0x2c2824, metalness: 0.4, roughness: 0.6 });
const flag = new THREE.MeshStandardMaterial({ color: 0x8e2a1e, roughness: 0.8, side: THREE.DoubleSide });
const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4, 5);
const flagGeo = new THREE.PlaneGeometry(1.4, 0.8, 6, 1);
{ // A ripple, so it reads as cloth and not a card.
  const f = flagGeo.getAttribute("position");
  for (let i = 0; i < f.count; i++) f.setZ(i, 0.12 * Math.sin((f.getX(i) + 0.7) * 4.5));
  flagGeo.computeVertexNormals();
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);

interface Drawn { pivot: THREE.Group; body: THREE.Group }

export class TowersDraw {
  readonly group = new THREE.Group();
  private drawn = new Map<TowerState, Drawn>();
  private t = 0;

  constructor(private towers: Towers) {}

  meshes(): THREE.Object3D[] { return [...this.drawn.values()].map((d) => d.pivot); }

  update(dt: number) {
    this.t += dt;
    const live = new Set(this.towers.list);
    for (const [s, d] of this.drawn) if (!live.has(s)) { this.group.remove(d.pivot); (d.body.children[0] as THREE.Mesh).geometry.dispose(); this.drawn.delete(s); }
    for (const s of live) {
      let d = this.drawn.get(s);
      if (!d) { d = build(s); this.group.add(d.pivot); this.drawn.set(s, d); }
      // Topple: slow at first, then down hard, a bounce, and it lies there half sunk.
      const f = s.down ? s.fell : 0;
      const tip = f <= 0 ? 0 : Math.min(1.5, 0.15 * f + 1.6 * f * f);
      d.pivot.rotation.set(0, 0, 0);
      d.pivot.rotateOnWorldAxis(new THREE.Vector3(Math.cos(s.fallA), 0, -Math.sin(s.fallA)), tip);
      d.pivot.position.y = s.floor - (f > 1 ? Math.min(1.2, (f - 1) * 0.8) : 0);
    }
  }
}

function build(s: TowerState): Drawn {
  const b = s.b, pivot = new THREE.Group(), body = new THREE.Group();
  // The pivot on the base edge it falls over; the body placed back from it.
  const ex = Math.sin(s.fallA) * (b.dep / 2), ez = Math.cos(s.fallA) * (b.dep / 2);
  pivot.position.set(b.x + ex, s.floor, b.z + ez);
  body.position.set(-ex, 0, -ez);
  pivot.add(body);
  let k = (s.t.id.length * 7 + Math.round(b.x * 3)) % TONES.length;
  const kit = new KitGeo();
  const put = (x: number, y: number, z: number, yaw: number, low: boolean) => {
    const seed = dice(b.x + x, b.z + z, y);
    kit.container(M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, yaw), ONE), [BOX.wide, BOX.high, BOX.long], TONES[k++ % TONES.length], { seed, door: seed > 0.5 ? 1 : -1, base: low ? 0 : -1e3, skirt: low ? 1.1 : 0 });
  };
  const ux = Math.sin(b.a), uz = Math.cos(b.a), wx = Math.cos(b.a), wz = -Math.sin(b.a);
  for (let lv = 0; lv < 3; lv++) {
    const y = BOX.high * (lv + 0.5);
    // Even levels: two lying along a, side by side; the odd level crossed over them.
    if (lv % 2 === 0) for (const sd of [-0.5, 0.5]) put(wx * sd * BOX.wide, y, wz * sd * BOX.wide, b.a, lv === 0);
    else for (const sd of [-0.5, 0.5]) put(ux * sd * BOX.wide, y, uz * sd * BOX.wide, b.a + Math.PI / 2, false);
  }
  // Sandbags round the top's edge: two courses laid like brick, the upper one with gaps to shoot through.
  const top = BOX.high * 3, hl = b.len / 2 - 0.3, hd = b.dep / 2 - 0.3, per = 4 * (hl + hd);
  for (let row = 0; row < 2; row++) {
    const n = Math.round(per / 0.92);
    for (let i = 0; i < n; i++) {
      const r = dice(i, row, b.x);
      if (row && i % 5 === 4) continue;
      let d = ((i + row * 0.5) / n) * per, lx = 0, lz = 0;
      if (d < 2 * hl) { lx = -hl + d; lz = hd; } else if ((d -= 2 * hl) < 2 * hd) { lx = hl; lz = hd - d; } else if ((d -= 2 * hd) < 2 * hl) { lx = hl - d; lz = -hd; } else { d -= 2 * hl; lx = -hl; lz = -hd + d; }
      // Local: x along b.a's u, z along its w; a bag lies along the edge it's on.
      const yaw = b.a + (Math.abs(lz) > hd - 0.01 ? Math.PI / 2 : 0) + (r - 0.5) * 0.25;
      M.compose(new THREE.Vector3(ux * lx + wx * lz, top + 0.2 + row * 0.33, uz * lx + wz * lz), Q.setFromAxisAngle(UP, yaw - Math.PI / 2), ONE);
      kit.shape(new THREE.SphereGeometry(0.5, 7, 5).scale(1.06, 0.42, 0.6), M, BAG, { seed: r, kind: KIND.PLAIN });
    }
  }
  body.add(kit.mesh());
  const p = new THREE.Mesh(poleGeo, pole);
  p.position.set(ux * (hl - 0.2) + wx * (hd - 0.2), top + 2, uz * (hl - 0.2) + wz * (hd - 0.2));
  body.add(p);
  const fl = new THREE.Mesh(flagGeo, flag);
  fl.position.set(p.position.x + 0.7 * wx, top + 3.5, p.position.z + 0.7 * wz);
  fl.rotation.y = b.a;
  body.add(fl);
  return { pivot, body };
}
