import "./shim";
import createGL from "@kmamal/gl";
import * as THREE from "three";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { HERO, FRIEND } from "./ep/engine";
import { World } from "./ep/world";
import { Character } from "./ep/character";
import { Director, DURATION, CUES } from "./ep/episode";
import { makeLights, OL } from "./ep/toon";
import { drawOverlay } from "./ep/overlay";
import fs from "node:fs";
import { rebuild, total } from "./ep/timeline";

export const W = 1080;
export const H = 1920;
export const FPS = 60;
// the timeline is warped to the real voice lengths (src/audiomix.ts writes them out)
if (fs.existsSync("build/mix.json")) rebuild(CUES.length ? CUES : [], JSON.parse(fs.readFileSync("build/mix.json", "utf8")).durs, DURATION);
export const DUR = total();

const FONT = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const a of ["Noto Sans Bengali", "Noto Sans", "Hind Siliguri", "Nirmala UI", "sans-serif", "system-ui"])
  GlobalFonts.registerFromPath(FONT, a);

const AA = process.env.AA !== "0";
const SHADOW = process.env.SHADOW !== "0";
const gl = createGL(W, H, { antialias: AA, preserveDrawingBuffer: true }) as unknown as WebGLRenderingContext;
const stub = { width: W, height: H, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
const renderer = new THREE.WebGLRenderer({ canvas: stub as unknown as HTMLCanvasElement, context: gl, antialias: AA });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = SHADOW;
renderer.shadowMap.type = process.env.SHADOW === "basic" ? THREE.BasicShadowMap : THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 80);
const rig = makeLights(scene);
export const world = new World(scene);
export const hero = new Character(HERO);
export const friend = new Character(FRIEND);
scene.add(hero.root, friend.root);
export const director = new Director(hero, friend, world, rig, camera);

// Engine.setMode("episode")
world.g.visible = true;
world.cup.visible = true;
world.paper.visible = false;
scene.background = world.bg;
hero.root.visible = true;
friend.root.visible = true;
hero.rootYaw = 0;

const out = createCanvas(W, H);
const octx = out.getContext("2d");
const rgba = new Uint8Array(W * H * 4);
const flipped = new Uint8ClampedArray(W * H * 4);
const img = octx.createImageData(W, H);

export function renderFrameAt(t: number, dt = 1 / FPS): void {
  director.level = 0.9;
  director.update(t, dt);
  OL.tan.value = 2 * Math.tan((camera.fov * Math.PI) / 360);
  renderer.render(scene, camera);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  for (let y = 0; y < H; y++) {
    const src = (H - 1 - y) * W * 4;
    flipped.set(rgba.subarray(src, src + W * 4), y * W * 4);
  }
  img.data.set(flipped);
  octx.putImageData(img, 0, 0);
  drawOverlay(octx as unknown as CanvasRenderingContext2D, W, H, director.ts, director.overlay);
}

export function frameRGBA(): Buffer {
  return Buffer.from(octx.getImageData(0, 0, W, H).data.buffer);
}
export function framePNG(): Promise<Buffer> {
  return out.encode("png");
}
