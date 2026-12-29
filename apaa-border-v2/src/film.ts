import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import { buildRuntime, DEFAULT_EPISODE } from "../lib/ep/episode";
import { renderFrame } from "../lib/ep/director";

// Bengali face for everything the episode writes; DejaVu (same family list, later) covers
// the geometric glyphs the Bengali face has no outline for: ● ★ → • ☕
const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
const DEJAVU = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
for (const a of ["Noto Sans Bengali", "Noto Sans", "sans-serif", "system-ui"])
  GlobalFonts.registerFromPath(FONT_FILE, a);
for (const a of ["Hind Siliguri", "Nirmala UI", "DejaVu"])
  GlobalFonts.registerFromPath(DEJAVU, a);

// No emoji font is installed in this sandbox, so pictographs would draw as tofu boxes.
// Strip them (and the spaces they leave behind) on the way into every text call.
const PICTO = /[\u{1F000}-\u{1FAFF}\u{FE0F}\u{200D}\u{2764}]/gu;
const clean = (s: string) => s.replace(PICTO, "");

export const rt = buildRuntime(DEFAULT_EPISODE);
export const FPS = DEFAULT_EPISODE.fps;
export const DUR = DEFAULT_EPISODE.duration;
export const W = 1080, H = 1920;
export const canvas = createCanvas(W, H);

const ctx = canvas.getContext("2d") as unknown as Record<string, (...a: unknown[]) => unknown>;
for (const m of ["fillText", "strokeText"]) {
  const orig = ctx[m].bind(ctx);
  ctx[m] = (s: unknown, ...rest: unknown[]) => orig(typeof s === "string" ? clean(s) : s, ...rest);
}
// word-by-word advances are measured from pieces with a trailing space; Skia gives that space
// ~16 px at 60 px type, which a 13 px outline almost eats, so words read as one. Widen the
// advance a touch (only for strings that end in a space, which is only the per-word draw path).
const om = ctx.measureText.bind(ctx) as (s: string) => { width: number };
ctx.measureText = (s: string) => {
  const m = om(clean(s));
  if (!/ $/.test(s)) return m;
  return { ...m, width: m.width + 5 } as unknown as { width: number };
};

export function renderFrameAt(T: number): Buffer {
  renderFrame(canvas.getContext("2d") as never, rt, T, W, H);
  return Buffer.from((canvas.getContext("2d") as never as { getImageData(a: number, b: number, c: number, d: number): { data: Uint8ClampedArray } }).getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const meta = {
    dur: DUR, fps: FPS, w: W, h: H,
    cuts: DEFAULT_EPISODE.shots,
    lines: rt.lines.map((l) => ({ id: l.id, spk: l.speaker, t0: l.start, t1: l.end, text: l.text })),
  };
  fs.writeFileSync(new URL("../assets/meta.json", import.meta.url).pathname, JSON.stringify(meta, null, 1));
  console.log("meta", DUR.toFixed(2) + "s", rt.lines.length, "lines", DEFAULT_EPISODE.shots.length, "shots");
}
