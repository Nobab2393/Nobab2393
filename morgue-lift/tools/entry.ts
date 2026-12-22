import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import {
  MORGUE_SCENES,
  DR_SAYAN_DESIGN,
  DEFAULT_FACE_STATES,
} from "../src/lib/seedData";
import { renderFullCelFrame } from "../src/lib/celRenderer";
import TL from "../src/lib/timeline.json";
import VENV from "../src/lib/vo-env.json";

export const W = 1080;
export const H = 1920;
export const FONT =
  "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";

GlobalFonts.registerFromPath(FONT, "Noto Sans Bengali");

type BeatT = { id: string; new0: number; new1: number };
type SceneT = { i: number; code: string; new0: number; new1: number; beats: BeatT[] };

const TLd = TL as unknown as { fps: number; total: number; scenes: SceneT[] };

/** Seed scenes re-timed onto the VO-driven timeline (24 fps) */
export const SCENES = MORGUE_SCENES.map((s, idx) => {
  const t = TLd.scenes.find((x) => x.i === idx + 1) ?? TLd.scenes[idx];
  const oldLen = Math.max(0.001, s.endTime - s.startTime);
  const newLen = Math.max(0.001, t.new1 - t.new0);
  const f = newLen / oldLen;
  return {
    ...s,
    startTime: t.new0,
    endTime: t.new1,
    beats: s.beats.map((b) => {
      const bt = t.beats.find((x) => x.id === b.id);
      const bStart = bt ? bt.new0 : t.new0 + (b.startTime - s.startTime) * f;
      const bEnd = bt ? bt.new1 : t.new0 + (b.endTime - s.startTime) * f;
      const bs = Math.max(0.001, b.endTime - b.startTime);
      return {
        ...b,
        startTime: bStart,
        endTime: bEnd,
        gesturePeakTime: bStart + (b.gesturePeakTime - b.startTime) * ((bEnd - bStart) / bs),
        extraBlinkAt:
          b.extraBlinkAt === undefined
            ? undefined
            : bStart + Math.min(bEnd - bStart - 0.05, (b.extraBlinkAt - b.startTime) * ((bEnd - bStart) / bs)),
      };
    }),
  };
});

export const DURATION = Math.max(...SCENES.map((s) => s.endTime));
export const FPS = TLd.fps ?? 24;

const ENV = VENV as unknown as { fps: number; jaw: number[]; vis: string[] };

/** VO এনভেলপ থেকে প্রতি ফ্রেমের মুখ (টেক্সট-টাইমিং নয়) */
export function lipAt(t: number) {
  if (!ENV.jaw || ENV.jaw.length < 2) return undefined;
  const i = Math.max(0, Math.min(ENV.jaw.length - 1, Math.round(t * ENV.fps)));
  return { jawOpen: ENV.jaw[i], viseme: (ENV.vis[i] ?? "SMALL") as never };
}

function ctxFor() {
  const c = createCanvas(W, H);
  return { c, ctx: c.getContext("2d") };
}

export function draw(t: number, opts: { subs?: boolean } = {}) {
  const { c, ctx } = ctxFor();
  const scene =
    SCENES.find((s) => t >= s.startTime && t < s.endTime) ??
    [...SCENES].reverse().find((s) => t >= s.startTime) ??
    SCENES[0];
  const beat =
    scene.beats.find((b) => t >= b.startTime && t < b.endTime) ??
    [...scene.beats].reverse().find((b) => t >= b.startTime) ??
    scene.beats[0];

  renderFullCelFrame({
    ctx: ctx as never,
    width: W,
    height: H,
    scene: scene as never,
    beat: (opts.subs === false ? { ...beat, subtitle: "" } : beat) as never,
    design: DR_SAYAN_DESIGN as never,
    faceStates: DEFAULT_FACE_STATES as never,
    globalTime: t,
    isPlaying: true,
    lipOverride: lipAt(t),
    totalDuration: DURATION,
  });
  return { c, ctx };
}

export function frameRGB(t: number, subs = true) {
  const { c, ctx } = draw(t, { subs });
  const d = ctx.getImageData(0, 0, W, H).data;
  const rgb = Buffer.allocUnsafe(W * H * 3);
  for (let i = 0, j = 0; i < d.length; i += 4) {
    rgb[j++] = d[i];
    rgb[j++] = d[i + 1];
    rgb[j++] = d[i + 2];
  }
  return rgb;
}

export function framePNG(t: number, subs = true) {
  return draw(t, { subs }).c.encode("png");
}
