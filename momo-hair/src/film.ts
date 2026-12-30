import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { renderStory, DURATION, LINES, SFX_EVENTS, IMPACTS } from "../lib/ep/story";
import { W, H } from "../lib/ep/util";
import fs from "node:fs";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["Noto Sans Bengali", "Hind Siliguri", "Kalpurush", "Nirmala UI", "Vrinda", "system-ui"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

export const FPS = 60;

// the rendered build clamps every line's lip-sync/subtitle window to its real TTS take
// (windows in the engine are sized for browser speech; ours are 1.25x takes)
{
  const tp = new URL("../assets/vo/timing.json", import.meta.url).pathname;
  if (fs.existsSync(tp)) {
    const timing = JSON.parse(fs.readFileSync(tp, "utf8")) as { clip: string; dur: number }[];
    const byClip: Record<string, number> = {};
    for (const t of timing) byClip[t.clip] = t.dur;
    LINES.forEach((l: any, i: number) => {
      const d = byClip["l" + (i + 1)];
      if (d) l.t1 = Math.min(l.t1, l.t0 + d + 0.08);
    });
  }
}
export const DUR = DURATION;
export const canvas = createCanvas(W, H);
export { W, H };

export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  renderStory(c as never, T);
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const meta = {
    dur: DURATION, fps: FPS, w: W, h: H,
    lines: LINES.map((l) => ({ id: l.id, who: l.voice, t0: l.t0, t1: l.t1, text: l.text,
      sub: l.sub, style: l.style })),
    sfx: SFX_EVENTS, impacts: IMPACTS,
  };
  fs.writeFileSync(new URL("../assets/meta.json", import.meta.url).pathname, JSON.stringify(meta, null, 1));
  console.log("meta", DURATION + "s", LINES.length, "lines", SFX_EVENTS.length, "sfx events");
}
