import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { EpisodeRenderer, LEN, LINES, SUBS, SFX, NOTES, MUSIC_CURVE, RAIN_CURVE, footEvents } from "../lib/ep/episode";
import { buildVisemes } from "../lib/ep/lipsync";
import fs from "node:fs";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["NotoBn", "Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Kalpurush",
  "Siyam Rupali", "Vrinda", "Impact", "Arial Black"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

export const W = 1080, H = 1920, FPS = 60, DUR = LEN;
export const canvas = createCanvas(W, H);
const renderer = new EpisodeRenderer();
let lastT = -1;

/** render one frame at time T; the rig keeps per-frame state, so frames must be requested in order
 *  (random access is supported too: seek backwards resets the rig, as EpisodeRenderer.render does). */
export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  const dt = lastT < 0 ? 1 / FPS : Math.max(1e-4, T - lastT);
  renderer.render(c as never, T, Math.min(dt, 0.1));
  lastT = T;
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const meta = {
    dur: DUR, fps: FPS, w: W, h: H,
    lines: LINES.map((l) => ({ t0: l.t0, t1: l.t1, sync: l.sync, whisper: !!l.whisper, text: l.text })),
    subs: SUBS,
  };
  fs.writeFileSync(new URL("../assets/meta.json", import.meta.url).pathname, JSON.stringify(meta, null, 1));
  const audio = { dur: DUR, sfx: [...SFX, ...footEvents()].sort((a, b) => a.t - b.t), notes: NOTES,
    musicCurve: MUSIC_CURVE, rainCurve: RAIN_CURVE };
  fs.writeFileSync(new URL("../assets/audio.json", import.meta.url).pathname, JSON.stringify(audio, null, 1));
  console.log("audio plan:", audio.sfx.length, "sfx,", audio.notes.length, "notes");
  console.log("meta", meta.lines.length, "lines", meta.subs.length, "subs", DUR + "s");
}
