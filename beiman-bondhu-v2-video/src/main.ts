import "@fontsource/baloo-da-2/bengali-800.css";
import "@fontsource/noto-sans-bengali/bengali-700.css";
import { buildEpisode } from "./engine/episode";
import { Program } from "./engine/program";
import { retimeSegment } from "./engine/lipsync";

declare global {
  interface Window {
    __ready: boolean;
    __renderAt: (t: number) => Promise<void>;
    __applyTimeline: (segments: { id: string; t0: number; t1: number }[]) => void;
    __probeSubtitle: (t: number) => { changed: number; minX: number; minY: number; maxX: number; maxY: number };
    __program: Program;
    __frame: number;
  }
}

const program = buildEpisode();
const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false })!;
const seek = document.getElementById("seek") as HTMLInputElement;
const timeLabel = document.getElementById("time") as HTMLSpanElement;
const playBtn = document.getElementById("play") as HTMLButtonElement;
let frame = 0;
let playing = false;
let raf = 0;

function draw(t: number) {
  const clamped = Math.max(0, Math.min(program.duration - 0.0001, t));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  program.render(ctx, canvas.width / 1080, clamped);
  frame = Math.round(clamped * 24);
  timeLabel.textContent = clamped.toFixed(3) + " s";
  seek.value = String(clamped);
  window.__frame = frame;
}
window.__probeSubtitle = (t: number) => {
  const segs = program.segments;
  const saved = [...segs];
  draw(t);
  const withSub = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  segs.splice(0, segs.length);
  draw(t);
  const withoutSub = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  segs.push(...saved);
  draw(t);
  let changed = 0, minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
  for (let y = 1500; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      if (Math.abs(withSub[i] - withoutSub[i]) + Math.abs(withSub[i+1] - withoutSub[i+1]) + Math.abs(withSub[i+2] - withoutSub[i+2]) > 24) {
        changed++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { changed, minX, minY, maxX, maxY };
};
window.__program = program;
window.__applyTimeline = (segments) => {
  for (const next of segments) {
    const seg = program.segments.find(s => s.id === next.id);
    if (!seg) continue;
    seg.t0 = next.t0;
    seg.t1 = next.t1;
    retimeSegment(seg.id, seg.t0, seg.t1);
  }
};
window.__renderAt = async (t: number) => { playing = false; cancelAnimationFrame(raf); playBtn.textContent = "▶ Play"; draw(t); };
window.__ready = false;

seek.addEventListener("input", () => draw(Number(seek.value)));
playBtn.addEventListener("click", () => {
  playing = !playing;
  playBtn.textContent = playing ? "❚❚ Pause" : "▶ Play";
  if (playing) {
    let start = performance.now();
    let from = Number(seek.value) >= program.duration - 0.02 ? 0 : Number(seek.value);
    const tick = (now: number) => {
      if (!playing) return;
      const t = from + (now - start) / 1000;
      if (t >= program.duration) { draw(program.duration - 0.0001); playing = false; playBtn.textContent = "▶ Play"; return; }
      draw(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
});

Promise.all([
  document.fonts.load('800 40px "Baloo Da 2"', "বেইমান বন্ধুর নরক যন্ত্রণা"),
  document.fonts.load('700 40px "Noto Sans Bengali"', "বেইমান বন্ধুর নরক যন্ত্রণা"),
]).then(async () => {
  await document.fonts.ready;
  draw(0);
  window.__ready = true;
});