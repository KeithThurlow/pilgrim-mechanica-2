// The final picture (PC only): the scene goes to an HDR texture, then one full-screen pass puts it on the screen with
// contact shading in corners and under things (screen-space ambient occlusion at half size), a thin sunlit rim where
// something stands clear of the ground behind it, a glow round what is brighter than white (bloom, half size), fire
// that keeps its colour instead of burning out to white, and a light grade (contrast, colour, darker corners).
//
// createApp makes one per renderer and draws through it once DesertLook hands it values (setFinish), so labs without
// the desert light (icons, armoury on a clear background) draw as before. Phones never make one: `phoneLite` draws
// straight to the screen at no extra cost. `?nofinish` turns it off to compare; the Picture sliders are in Light.
// Cosmetic only.
import * as THREE from "three/webgpu";
import {
  texture, uniform, float, vec2, vec3, vec4, Fn, abs, sin, cos, sign, step, floor, interleavedGradientNoise, screenCoordinate, mix, max, min, clamp, smoothstep, uv, dot, exp, renderOutput,
  perspectiveDepthToViewZ, rtt, saturation, luminance, sRGBTransferOETF, sRGBTransferEOTF,
} from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import type { Param } from "../core/tweaks";

export const FINISH_DEFAULTS = {
  finishOn: 1,
  bloomK: 0.32,
  bloomFrom: 1.25,
  bloomWide: 0.55,
  aoK: 0.75,
  aoRadius: 1.6,
  rimK: 0.4,
  rimWide: 1.6,
  fireKeep: 2.6,
  gradeContrast: 1.06,
  gradeColour: 1.08,
  gradeCorners: 0.1,
};
export type FinishValues = typeof FINISH_DEFAULTS;
export const FINISH_GROUP = "Picture";
const G = FINISH_GROUP;
export const FINISH_PARAMS: Param[] = [
  { key: "finishOn", label: "Final picture pass (0/1)", min: 0, max: 1, step: 1, group: G, tip: "Everything in this group; 0 draws straight to the screen as before (and as phones do)" },
  { key: "bloomK", label: "Glow round bright things", min: 0, max: 1.5, step: 0.01, group: G },
  { key: "bloomFrom", label: "Glow starts at (× white)", min: 0.5, max: 4, step: 0.05, group: G, tip: "Higher: only fire, muzzle flashes and lamps glow, never sunlit sand" },
  { key: "bloomWide", label: "Glow spread", min: 0, max: 1, step: 0.01, group: G },
  { key: "aoK", label: "Contact shading", min: 0, max: 1, step: 0.01, group: G, tip: "Darkens corners, gaps and the ground under things" },
  { key: "aoRadius", label: "Contact shading reach (m)", min: 0.2, max: 5, step: 0.1, group: G },
  { key: "rimK", label: "Sunlit rim", min: 0, max: 1.5, step: 0.01, group: G, tip: "A thin light edge where a mech, robot or wall stands clear of the ground behind it" },
  { key: "rimWide", label: "Rim width (px)", min: 0.5, max: 5, step: 0.1, group: G },
  { key: "fireKeep", label: "Fire keeps its colour (brightest, × white)", min: 1.2, max: 12, step: 0.1, group: G, tip: "Lower: flames and frost stay coloured; higher: they burn out to white" },
  { key: "gradeContrast", label: "Contrast", min: 0.8, max: 1.4, step: 0.01, group: G },
  { key: "gradeColour", label: "Colour", min: 0, max: 1.6, step: 0.01, group: G },
  { key: "gradeCorners", label: "Darker corners", min: 0, max: 0.6, step: 0.01, group: G },
];

/** The finish drawn by each renderer (createApp makes it, DesertLook drives it). */
const made = new WeakMap<THREE.WebGPURenderer, Finish>();
/** This frame's values and the light's colour (the rim takes it); nothing where there is no finish (phones). */
export function setFinish(renderer: THREE.WebGPURenderer, v: FinishValues, light: THREE.Color, night: number) { made.get(renderer)?.set(v, light, night); }

export class Finish {
  /** Whether to draw through it (false until DesertLook gives it values). */
  on = false;
  private pipe: THREE.RenderPipeline | null = null;
  private u = {
    bloomK: uniform(0), bloomFrom: uniform(1), bloomWide: uniform(0.5), aoK: uniform(0), aoRadius: uniform(1), rimK: uniform(0),
    rimWide: uniform(1.5), keep: uniform(3), contrast: uniform(1), colour: uniform(1), corners: uniform(0),
    rim: uniform(new THREE.Color(1, 1, 1)), px: uniform(new THREE.Vector2(1, 1)), tan: uniform(new THREE.Vector2(1, 1)), half: uniform(new THREE.Vector2(1, 1)), near: uniform(0.5), far: uniform(2000),
  };
  private size = new THREE.Vector2();
  /** The scene, in light (not tone-mapped), with its depth (24 bits, as the screen's: effects copy it). */
  private target: THREE.RenderTarget;

  constructor(private renderer: THREE.WebGPURenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    this.target = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1), samples: renderer.samples });
    made.set(renderer, this);
  }

  set(v: FinishValues, light: THREE.Color, night: number) {
    const u = this.u;
    this.on = v.finishOn > 0.5;
    u.bloomK.value = v.bloomK; u.bloomFrom.value = v.bloomFrom; u.bloomWide.value = v.bloomWide;
    u.aoK.value = v.aoK; u.aoRadius.value = v.aoRadius;
    // By night the rim is the moon's: fainter, or every unit reads as lit up.
    u.rimK.value = v.rimK * (1 - 0.6 * night); u.rimWide.value = v.rimWide; u.rim.value.copy(light);
    u.keep.value = v.fireKeep; u.contrast.value = v.gradeContrast; u.colour.value = v.gradeColour; u.corners.value = v.gradeCorners;
  }

  render() {
    this.renderer.getDrawingBufferSize(this.size);
    this.u.px.value.set(1 / Math.max(1, this.size.x), 1 / Math.max(1, this.size.y));
    this.u.half.value.set(1 / Math.max(1, Math.floor(this.size.x / 2)), 1 / Math.max(1, Math.floor(this.size.y / 2)));
    const t = Math.tan((this.camera.fov * Math.PI) / 360) / this.camera.zoom;
    this.u.tan.value.set(t * this.camera.aspect, t);
    this.u.near.value = this.camera.near; this.u.far.value = this.camera.far;
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y);
    const before = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(before);
    (this.pipe ??= this.build()).render();
  }

  private build() {
    const u = this.u;
    const colour = texture(this.target.texture), depth = texture(this.target.depthTexture!);

    /* eslint-disable @typescript-eslint/no-explicit-any */
    const viewZ = (at: any) => perspectiveDepthToViewZ((depth as any).sample(at).r, u.near, u.far).negate();
    // Contact shading (McGuire's scalable ambient obscurance) at half size, on a half-size copy of the distances: three's
    // own GTAO gathers from the depth texture, which WebGPU can't do on a multisampled one.
    const half = { resolutionScale: 0.5, type: THREE.HalfFloatType, depthBuffer: false };
    // Every distance is read at the middle of a known pixel and placed there again: off by a pixel, flat sand shades itself in stripes.
    const texel = u.half;
    const pixel = (at: any) => floor(at.div(u.px).add(0.25)).add(0.5).mul(u.px), cell = (at: any) => floor(at.div(texel)).add(0.5).mul(texel);
    const far = rtt(vec4(viewZ(pixel(uv())), 0, 0, 1), null, null, { ...half, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as any) as any;
    const tan = u.tan;
    const place = (at: any, z: any) => vec3(at.x.mul(2).sub(1).mul(tan.x).mul(z), at.y.mul(-2).add(1).mul(tan.y).mul(z), z.negate());
    const point = (at: any) => { const c = cell(at).toVar(); return place(pixel(c), far.sample(c).r); };
    const TAPS = 12, TURNS = 5, turned = interleavedGradientNoise as any;
    const occlusion = Fn(() => {
      const at = uv(), z = far.sample(at).r.toVar(), P = point(at).toVar();
      // The surface's way from the nearer neighbour on each axis, so edges don't smear.
      const side = (d: any) => { const a = point(at.add(d)).sub(P).toVar(), b = P.sub(point(at.sub(d))).toVar(); return mix(a, b, step(abs(b.z), abs(a.z))); };
      const n = (side(vec2(texel.x, 0)) as any).cross(side(vec2(0, texel.y))).normalize().toVar();
      n.mulAssign(sign(n.z)); // toward the camera, whichever way up the texture is
      const R = u.aoRadius, r2 = R.mul(R), spin = turned(screenCoordinate.xy).mul(6.2832);
      const reach = (vec2(R, R) as any).div(tan.mul(z)).mul(0.5);
      const sum = float(0).toVar();
      for (let i = 0; i < TAPS; i++) {
        const k = (i + 0.5) / TAPS, a = spin.add(k * TURNS * 6.2832);
        const q = at.add(vec2(cos(a), sin(a)).mul(reach).mul(k));
        const v = point(q).sub(P).toVar(), vv = dot(v, v);
        const f = max(r2.sub(vv), 0);
        sum.addAssign(f.mul(f).mul(f).mul(max(dot(v, n).sub(z.mul(0.0015).add(0.03)), 0)).div(vv.add(0.02)));
      }
      const open = max(float(1).sub(sum.mul(5 / TAPS).div(r2.mul(r2).mul(r2)).mul(R)), 0);
      return vec4(mix(open, 1, smoothstep(120, 180, z)), 0, 0, 1);
    });
    const rough = rtt(occlusion(), null, null, half as any) as any;
    // Smoothed across and down, not over edges.
    const smooth = (src: any, d: any) => rtt(Fn(() => {
      const at = uv(), z = far.sample(at).r.toVar(), sum = float(0).toVar(), w = float(0).toVar();
      for (let i = -3; i <= 3; i++) {
        const q = at.add(d.mul(i)), k = exp(abs(far.sample(q).r.sub(z)).mul(-2)).mul(Math.exp(-0.18 * i * i));
        sum.addAssign(src.sample(q).r.mul(k)); w.addAssign(k);
      }
      return vec4(sum.div(w), 0, 0, 1);
    })(), null, null, half as any) as any;
    const occl = smooth(smooth(rough, vec2(texel.x, 0)), vec2(0, texel.y));

    const glow = bloom(colour, 1, 0, 1);
    glow.strength = u.bloomK as any; glow.radius = u.bloomWide as any; glow.threshold = u.bloomFrom as any;
    glow.smoothWidth.value = 0.6;

    const pipe = new THREE.RenderPipeline(this.renderer);
    pipe.outputColorTransform = false;
    pipe.outputNode = Fn(() => {
      const at = uv();
      const c = (colour as any).sample(at).rgb.toVar();
      const lum = luminance(c);
      // Contact shading, less on what shines by itself.
      const shade = occl.sample(at).r;
      c.mulAssign(mix(float(1), shade, u.aoK.mul(smoothstep(0.9, 1.6, lum).oneMinus())));
      // The rim: the ground a pixel or two up the screen (and to its sides) lies well behind this one.
      const z = viewZ(at).toVar(), w = u.rimWide;
      // screen up is −v here
      const clear = (x: number, y: number) => smoothstep(0.5, 1.8, viewZ(at.add(vec2(u.px.x.mul(x).mul(w), u.px.y.mul(y).mul(w)))).sub(z));
      const rim = max(clear(0, -1), max(clear(-0.7, -0.7), clear(0.7, -0.7)).mul(0.7));
      // Lit edges only lift what is there: a dark barrel gets a glint, a pale plate a little more.
      c.addAssign(u.rim.mul(rim).mul(u.rimK).mul(lum.mul(0.9).add(0.12)).mul(smoothstep(160, 90, z)));
      c.addAssign((glow as any).rgb);
      // Over white, brightness is squeezed toward `keep` with the hue held, so fire tone-maps to orange, not white.
      const top = max(c.r, max(c.g, c.b)).toVar(), room = u.keep.sub(1);
      const squeezed = float(1).add(room.mul(exp(max(top.sub(1), 0).div(room).negate()).oneMinus()));
      c.mulAssign(mix(float(1), squeezed.div(max(top, 1e-4)), smoothstep(0.99, 1.01, top)));
      const mapped = (renderOutput as any)(vec4(c, 1), null, THREE.LinearSRGBColorSpace).rgb;
      // The grade, on screen brightness.
      const g = (sRGBTransferOETF as any)(clamp(mapped, 0, 1)).toVar();
      g.assign(clamp(g.sub(0.5).mul(u.contrast).add(0.5), 0, 1));
      g.assign(max((saturation as any)(g, u.colour), 0));
      const off = at.sub(0.5);
      g.mulAssign(float(1).sub(u.corners.mul(smoothstep(0.12, 0.5, dot(off, off)).mul(2))));
      return (renderOutput as any)(vec4((sRGBTransferEOTF as any)(min(g, 1)), 1), THREE.NoToneMapping, null);
    })() as any;
    /* eslint-enable @typescript-eslint/no-explicit-any */
    return pipe;
  }
}
