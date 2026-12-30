import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import { renderEpisode, audioEvents, DURATION, SCENE2, LINES, BEATS } from "../lib/ep/story";
import { W, H } from "../lib/ep/bgStreet";

export const FPS = 60;
export const DUR = DURATION;

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Vrinda", "sans-serif"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

// the rendered build clamps each line's mouth/subtitle window to its real TTS take
{
  const tp = new URL("../assets/vo/timing.json", import.meta.url).pathname;
  if (fs.existsSync(tp)) {
    const timing = JSON.parse(fs.readFileSync(tp, "utf8")) as { clip: string; dur: number }[];
    const by: Record<string, number> = {};
    for (const t of timing) by[t.clip] = t.dur;
    LINES.forEach((l: any, i: number) => {
      const d = by[l.id];
      if (d) l.t1 = Math.min(l.t1, l.t0 + d + 0.08);
    });
  }
}

export const canvas = createCanvas(W, H);
export { W, H };

export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  renderEpisode(c as never, T, { subs: true });
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const ev = audioEvents(0, DURATION);
  const meta = {
    dur: DURATION, scene2: SCENE2, fps: FPS, w: W, h: H,
    lines: LINES.map((l) => ({ id: l.id, who: l.who, t0: l.t0, t1: l.t1, text: l.text, beat: l.beat })),
    beats: BEATS,
    events: ev.filter((e) => e.kind !== "blip"),
    blips: ev.filter((e) => e.kind === "blip").length,
  };
  fs.writeFileSync(new URL("../assets/meta.json", import.meta.url).pathname, JSON.stringify(meta, null, 1));
  console.log("meta", DURATION + "s", LINES.length, "lines", meta.events.length, "sfx/step events",
    meta.blips, "voice blips (dropped: real TTS instead)");
}
