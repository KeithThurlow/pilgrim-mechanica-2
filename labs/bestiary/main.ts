// Enemy models lab: every enemy, and the summoner's units, standing still on flat sand to look at from the game camera
// or close up. They are posed by their own sims and drawn by the game's own drawers, so what stands here is what
// fights. Models: docs/asset-pipeline.md, docs/art-style.md.
// Flags: ?model=<id>, ?cam=game|close, ?zoom=metres, ?turn=degrees (which way it faces off the camera), ?spin (turntable),
// ?bare (no panel, for shots), ?set=key:value.
import "../../src/core/lab.css";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createApp } from "../../src/core/app";
import { installReport } from "../../src/core/report";
import { tweakPanel, type Param } from "../../src/core/tweaks";
import { DuneField, TERRAIN_DEFAULTS } from "../../src/world/terrain";
import { BIOME_DEFAULTS } from "../../src/world/biomes";
import { ROCK_DEFAULTS } from "../../src/world/rock";
import { SHALLOWS_DEFAULTS } from "../../src/world/shallows";
import { TerrainStreamer, STREAM_DEFAULTS } from "../../src/world/chunks";
import { DesertLook, LOOK_DEFAULTS, LOOK_PARAMS, LIGHT_GROUPS } from "../../src/world/look";
import { ENEMIES, type Shown } from "./enemies";

const app = await createApp(document.getElementById("view")!);
const { scene, camera, params } = app;

const VIEWER_DEFAULTS = { turnSpeed: 0, facing: 25 };
const VIEWER_PARAMS: Param[] = [
  { key: "turnSpeed", label: "Turntable speed (°/s)", min: 0, max: 120, step: 1, group: "Viewer" },
  { key: "facing", label: "Facing off the camera (°)", min: -180, max: 180, step: 1, group: "Viewer" },
];
const V = {
  ...VIEWER_DEFAULTS, ...TERRAIN_DEFAULTS, ...BIOME_DEFAULTS, ...ROCK_DEFAULTS, ...SHALLOWS_DEFAULTS, ...STREAM_DEFAULTS, ...LOOK_DEFAULTS,
  radius: 3, shadowBox: 24, biomeOnly: 0,
};
const DEFAULTS = { ...V };
if (params.has("spin")) V.turnSpeed = 25;
if (params.has("turn")) V.facing = Number(params.get("turn"));

const field = new DuneField(V);
field.v = { ...V, height: 0, swell: 0, bumps: 0 };
field.update();
const streamer = new TerrainStreamer(field, V);
scene.add(streamer.group);
const desert = new DesertLook(scene, app.renderer, V);

const pick = document.getElementById("model") as HTMLSelectElement;
for (const e of ENEMIES) pick.add(new Option(e.label, e.id));
let current = ENEMIES.find((e) => e.id === params.get("model")) ?? ENEMIES[0];
let shown: Shown | null = null;
let cam: "game" | "close" = params.get("cam") === "close" ? "close" : "game";
let spin = 0, zoom = Number(params.get("zoom")) || 0;

const controls = new OrbitControls(camera, app.renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = 1.55;

/** The game camera looks 50° down from the south (W is up the screen); close is a low three-quarter. */
function setCam() {
  const e = current, far = zoom || (cam === "game" ? Math.max(14, e.size * 4) : e.size * 2.1);
  const down = (cam === "game" ? 50 : 24) * (Math.PI / 180);
  controls.target.set(0, e.look, 0);
  camera.position.set(0, e.look + Math.sin(down) * far, -Math.cos(down) * far);
  controls.update();
}

function show() {
  if (shown) scene.remove(shown.group);
  shown = current.make(field);
  scene.add(shown.group);
  pick.value = current.id;
  setCam();
}
const step = (d: number) => { current = ENEMIES[(ENEMIES.indexOf(current) + d + ENEMIES.length) % ENEMIES.length]; show(); };
pick.addEventListener("change", () => { current = ENEMIES.find((e) => e.id === pick.value)!; show(); });
addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (e.key === "]") step(1); else if (e.key === "[") step(-1);
  else if (e.code === "KeyC") { cam = cam === "game" ? "close" : "game"; setCam(); }
});

const panel = tweakPanel({
  id: "bestiary-lab",
  title: "Enemy models",
  params: [...VIEWER_PARAMS, ...LOOK_PARAMS],
  values: V,
  defaults: DEFAULTS,
  actions: [
    { label: "Next", onClick: () => step(1) },
    { label: "Game camera", onClick: () => { cam = cam === "game" ? "close" : "game"; setCam(); }, active: () => cam === "game" },
  ],
  topics: [{ id: "viewer", label: "Viewer", groups: ["Viewer"] }, { id: "light", label: "Light", groups: LIGHT_GROUPS }],
});
installReport(app, "bestiary", V, () => ({ topic: panel.focused, model: current.id }));
if (params.has("bare")) {
  const st = document.createElement("style");
  st.textContent = "body > *:not(#view) { display: none !important; }";
  document.head.append(st);
}

/** For shots: show a model from a camera at a facing (the page's shaders are kept between them). */
(window as unknown as { __bestiary: unknown }).__bestiary = (id: string, view: "game" | "close", turn: number, far = 0) => {
  current = ENEMIES.find((e) => e.id === id) ?? current; cam = view; V.facing = turn; zoom = far; show();
};

show();
streamer.fill(0, 0);
app.onTick((dt) => {
  spin += V.turnSpeed * (Math.PI / 180) * dt;
  // 0 faces the camera (which stands to the south, -Z).
  shown?.update(dt, Math.PI + V.facing * (Math.PI / 180) + spin);
  controls.update();
  const d = camera.position.distanceTo(controls.target);
  desert.update(controls.target, d + 120, Math.max(0.6, d / 40), dt);
  streamer.update(0, 0);
  app.hud.set("model", `${current.label} · ${shown?.tris() ?? 0} triangles`);
});
