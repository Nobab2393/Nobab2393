// Frame-render entry for the headless build: canvas + timeline + Player.
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import { makeFullTimeline } from "../lib/anim/timeline";
import { Player, plain } from "../lib/anim/engine";
import { W, H } from "../lib/anim/world";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Vrinda", "Bangla Sangam MN"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

/* the engine's own subtitle splitter (not exported) — kept identical */
function chunkSubs(text: string, t0: number, dur: number, who?: string) {
  const raw = text.split(/([,।?!:;])\s+/);
  const parts: string[] = [];
  raw.forEach((seg, i) => { if (i % 2 === 0) { if (seg) parts.push(seg); } else if (parts.length) parts[parts.length - 1] += seg; });
  const chunks: string[] = [];
  for (const p of parts) {
    const last = chunks[chunks.length - 1];
    if (last && plain(last).length + plain(p).length < 34) chunks[chunks.length - 1] = last + " " + p;
    else chunks.push(p);
  }
  const total = chunks.reduce((s, x) => s + plain(x).length + 4, 0);
  let acc = 0;
  return chunks.map((x) => {
    const a = t0 + (acc / total) * dur;
    acc += plain(x).length + 4;
    return { t0: a, t1: t0 + (acc / total) * dur, text: x, who };
  });
}

export const tl = makeFullTimeline();

/* real VO timings (from tools/vo_track.py) replace the engine's word-count estimate */
const timingPath = new URL("../assets/vo/timing.json", import.meta.url).pathname;
if (fs.existsSync(timingPath)) {
  const timing: { t: number; dur: number }[] = JSON.parse(fs.readFileSync(timingPath, "utf8"));
  tl.subs = [];
  for (let i = 0; i < tl.vo.length; i++) {
    const cue = tl.vo[i];
    const tm = timing[i] ?? { t: cue.t, dur: cue.dur };
    tl.subs.push(...chunkSubs(cue.text, tm.t, tm.dur));
  }
  for (const d of tl.dlg) tl.subs.push(...chunkSubs(d.text, d.t, d.dur, d.who));
  tl.subs.sort((a, b) => a.t0 - b.t0);
}

const stubAudio = {
  init() {}, sfx() {}, speak() {}, blip() {}, setAmbience() {}, ambTick() {}, musicTick() {},
  resetMusic() {}, stopSpeech() {}, voice: null, dest: null,
} as never;

export const canvas = createCanvas(W, H);
export const player = new Player(canvas as never, tl, stubAudio);

export function renderFrame(T: number): Buffer {
  player.render(T);
  const c = canvas.getContext("2d");
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}
export { W, H };
