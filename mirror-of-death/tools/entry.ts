import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { DEFAULT_SCENES } from "../src/lib/story-seed";
import { renderStudioFrame } from "../src/lib/cel-renderer";
import TL from "../src/lib/timeline.json";
import VENV from "../src/lib/vo-env.json";

export const W = 1080, H = 1920;
export const FONT = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";

GlobalFonts.registerFromPath(FONT, "Noto Sans Bengali");

const T: Record<number, { new0: number; new1: number; f: number }> = {};
for (const sc of (TL as any).scenes) T[sc.i] = sc;

// VO-অনুযায়ী টানা টাইমলাইন: সিন + বিট দুটোই একই ফ্যাক্টরে স্কেল
export const SCENES = DEFAULT_SCENES.map((s) => {
  const t = T[s.orderIndex] ?? { new0: s.startSec, new1: s.endSec, f: 1 };
  return {
    orderIndex: s.orderIndex,
    title: s.title,
    startSec: t.new0,
    endSec: t.new1,
    backgroundType: s.backgroundType,
    voText: s.voText,
    subtitleKeywords: s.subtitleKeywords,
    screenText: s.screenText,
    beats: s.beats.map((b) => ({
      ...b,
      startSec: t.new0 + (b.startSec - s.startSec) * t.f,
      endSec: t.new0 + (b.endSec - s.startSec) * t.f,
    })),
  };
});

export const DURATION = Math.max(...SCENES.map((s) => s.endSec));
export const TIMELINE = TL;

function ctxFor() {
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  return { c, ctx };
}

export function lipAt(t: number) {
  const j = VENV.jaw;
  const i = Math.max(0, Math.min(j.length - 1, Math.round(t * VENV.fps)));
  return { jawOpen: j[i] as number, viseme: (VENV.vis[i] ?? "REST") as never };
}

export function draw(t: number, opts: { subs?: boolean } = {}) {
  const { c, ctx } = ctxFor();
  renderStudioFrame(ctx, W, H, {
    currentSec: t,
    scenes: SCENES as never,
    showSubtitles: opts.subs !== false,
    lipOverride: lipAt(t),
  });
  return { c, ctx };
}

export function frameRGB(t: number, subs = true) {
  const { c, ctx } = draw(t, { subs });
  const d = ctx.getImageData(0, 0, W, H).data;
  const rgb = Buffer.allocUnsafe(W * H * 3);
  for (let i = 0, j = 0; i < d.length; i += 4) {
    rgb[j++] = d[i]; rgb[j++] = d[i + 1]; rgb[j++] = d[i + 2];
  }
  return rgb;
}

export function framePNG(t: number, subs = true) {
  return draw(t, { subs }).c.encode("png");
}
