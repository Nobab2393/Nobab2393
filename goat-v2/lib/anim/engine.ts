import { clamp, eBack, rnd, prog } from "./math";
import { visemeTrack } from "./face";
import { AudioEngine } from "./audio";
import { W, H, FONT, CAM0, grade, type Cam } from "./world";
import type { Ctx } from "./person";

export interface VOCue { t: number; text: string }
export interface DlgCue { t: number; dur: number; who: string; text: string; pitch?: number }
export interface SfxEv { t: number; type: string; vol?: number }
export interface TextCue { t0: number; t1: number; text: string; style?: "hook" | "q" | "plain" | "end" | "foot"; y?: number; size?: number }
export interface SceneDef {
  id: string; name: string; dur: number;
  render: (c: Ctx, t: number, cam: Cam, T: number) => void;
  cam?: (t: number) => Cam;
  grade?: [string, number];
  amb?: string;
  music?: (t: number) => number;
  vo?: VOCue[]; dlg?: DlgCue[]; sfx?: SfxEv[]; texts?: TextCue[];
  hideSubs?: boolean;
}
export interface Sub { t0: number; t1: number; text: string; who?: string }
export interface Timeline {
  scenes: { def: SceneDef; start: number }[];
  total: number;
  vo: { t: number; text: string; dur: number }[];
  dlg: (DlgCue & { track: ReturnType<typeof visemeTrack> })[];
  sfx: SfxEv[];
  texts: TextCue[];
  subs: Sub[];
}

export const RENDER_FPS = 60;   // film render rate (browser player uses rAF)

export const plain = (s: string) => s.replace(/\*/g, "");
export const wordCount = (s: string) => plain(s).split(/\s+/).filter(Boolean).length;
export const voDur = (s: string) => wordCount(s) * 0.33 + 0.32;

function chunkSubs(text: string, t0: number, dur: number, who?: string): Sub[] {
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

export function buildTimeline(defs: SceneDef[]): Timeline {
  let start = 0;
  const tl: Timeline = { scenes: [], total: 0, vo: [], dlg: [], sfx: [], texts: [], subs: [] };
  for (const def of defs) {
    tl.scenes.push({ def, start });
    for (const v of def.vo ?? []) {
      const d = voDur(v.text);
      tl.vo.push({ t: start + v.t, text: v.text, dur: d });
      if (!def.hideSubs) tl.subs.push(...chunkSubs(v.text, start + v.t, d));
    }
    for (const d of def.dlg ?? []) {
      tl.dlg.push({ ...d, t: start + d.t, track: visemeTrack(plain(d.text), start + d.t + 0.05, d.dur - 0.1) });
      tl.subs.push(...chunkSubs(d.text, start + d.t, d.dur, d.who));
    }
    for (const s of def.sfx ?? []) tl.sfx.push({ ...s, t: start + s.t });
    for (const x of def.texts ?? []) tl.texts.push({ ...x, t0: start + x.t0, t1: start + x.t1 });
    start += def.dur;
  }
  tl.total = start;
  tl.sfx.sort((a, b) => a.t - b.t);
  return tl;
}

/** active lip-sync track at global time T, if any */
export function dlgAt(tl: Timeline, T: number, who: string) {
  for (const d of tl.dlg) if (d.who === who && T >= d.t - 0.05 && T <= d.t + d.dur + 0.05) return d.track;
  return null;
}

export class Player {
  canvas: HTMLCanvasElement;
  c: CanvasRenderingContext2D;
  tl: Timeline;
  audio: AudioEngine;
  T = 0;
  playing = false;
  loop = true;
  subs = true;
  private raf = 0;
  private last = 0;
  private prevT = 0;
  private curAmb: string | undefined;
  private lastTok = -1;
  onTick?: (T: number) => void;
  onEnd?: () => void;
  recording = false;

  constructor(canvas: HTMLCanvasElement, tl: Timeline, audio: AudioEngine) {
    this.canvas = canvas;
    this.c = canvas.getContext("2d") as CanvasRenderingContext2D;
    this.tl = tl; this.audio = audio;
  }
  locate(T: number) {
    const sc = this.tl.scenes;
    for (let i = sc.length - 1; i >= 0; i--) if (T >= sc[i].start) return sc[i];
    return sc[0];
  }
  renderScene(c: Ctx, sceneIdx: number, t: number, T: number, alpha = 1) {
    const s = this.tl.scenes[sceneIdx];
    const cam = s.def.cam ? s.def.cam(t) : CAM0;
    const f = Math.floor(T * RENDER_FPS);
    c.save();
    c.globalAlpha = alpha;
    c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const shx = (rnd(f) - 0.5) * 2 * cam.shake, shy = (rnd(f + 99) - 0.5) * 2 * cam.shake;
    c.translate(W / 2 + shx, H / 2 + shy); c.rotate(cam.roll ?? 0); c.scale(cam.z, cam.z); c.translate(-W / 2, -H / 2 - cam.y);
    s.def.render(c, t, cam, T);
    c.restore();
    if (s.def.grade) { c.save(); c.globalAlpha = alpha; grade(c, s.def.grade[0], s.def.grade[1]); c.restore(); }
  }
  render(Tin: number) {
    const T = Math.floor(clamp(Tin, 0, this.tl.total - 0.001) * RENDER_FPS) / RENDER_FPS;
    const c = this.c;
    const sc = this.canvas.width / W;
    c.setTransform(sc, 0, 0, sc, 0, 0);
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    const s = this.locate(T);
    const idx = this.tl.scenes.indexOf(s);
    this.renderScene(c, idx, T - s.start, T);
    // seamless loop: dissolve back to the very first frame
    const rem = this.tl.total - T;
    if (this.loop && rem < 0.7) this.renderScene(c, 0, 0, 0, 1 - rem / 0.7);
    this.overlays(c, T, s.def);
  }
  private overlays(c: Ctx, T: number, def: SceneDef) {
    // on-screen text
    for (const x of this.tl.texts) {
      if (T < x.t0 || T > x.t1) continue;
      const pop = eBack(prog(T, x.t0, x.t0 + 0.35));
      const fade = 1 - prog(T, x.t1 - 0.25, x.t1);
      const size = x.size ?? 78;
      c.save(); c.globalAlpha = fade; c.translate(W / 2, x.y ?? 250); c.scale(pop, pop); c.rotate(x.style === "end" || x.style === "foot" ? 0 : -0.03 + Math.sin(T * 3) * 0.006);
      c.font = `900 ${size}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      const lines = x.text.split("\n");
      lines.forEach((ln, i) => {
        const y = (i - (lines.length - 1) / 2) * size * 1.15;
        if (x.style === "foot") { c.strokeStyle = "#1d1424"; c.lineWidth = size * 0.25; c.strokeText(ln, 0, y); c.fillStyle = "#e9e9ef"; c.fillText(ln, 0, y); return; }
        if (x.style === "end") { c.strokeStyle = "#1d1424"; c.lineWidth = size * 0.2; c.strokeText(ln, 0, y); c.fillStyle = i ? "#ffffff" : "#ffe03a"; c.fillText(ln, 0, y); return; }
        c.strokeStyle = "#c4101b"; c.lineWidth = size * 0.32; c.strokeText(ln, 0, y);
        c.strokeStyle = "#1d1424"; c.lineWidth = size * 0.1; c.strokeText(ln, 0, y);
        c.fillStyle = "#ffe03a"; c.fillText(ln, 0, y);
      });
      c.restore();
    }
    // subtitles — bold white, dark outline, bottom; key words yellow
    if (this.subs && !def.hideSubs) {
      const cur = this.tl.subs.filter((s) => T >= s.t0 - 0.02 && T < s.t1);
      const s = cur[cur.length - 1];
      if (s) this.drawSub(c, s);
    }
    // AI label
    c.save(); c.globalAlpha = 0.85;
    c.fillStyle = "rgba(0,0,0,0.45)"; c.beginPath(); c.roundRect(28, 30, 232, 40, 20); c.fill();
    c.font = `700 22px ${FONT}`; c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText("AI • নাট্যরূপায়িত স্যাটায়ার", 44, 51);
    c.restore();
  }
  private drawSub(c: Ctx, s: Sub) {
    const size = 60;
    c.font = `900 ${size}px ${FONT}`;
    const words = s.text.split(/\s+/).filter(Boolean).map((w) => ({ w: w.replace(/\*/g, ""), key: /\*/.test(w) }));
    const lines: { w: string; key: boolean }[][] = [[]];
    let width = 0;
    for (const wd of words) {
      const m = c.measureText(wd.w + " ").width;
      if (width + m > 930 && lines[lines.length - 1].length) { lines.push([]); width = 0; }
      lines[lines.length - 1].push(wd); width += m;
    }
    const y0 = 1560 - ((lines.length - 1) * size * 1.2) / 2;
    c.textBaseline = "middle"; c.textAlign = "left"; c.lineJoin = "round";
    lines.forEach((ln, i) => {
      const tw = ln.reduce((a, wd) => a + c.measureText(wd.w + " ").width, 0);
      let x = W / 2 - tw / 2;
      const y = y0 + i * size * 1.2;
      if (s.who) { /* speaker colour accent via underline below */ }
      for (const wd of ln) {
        c.strokeStyle = "#140c1c"; c.lineWidth = 15; c.strokeText(wd.w, x, y);
        c.fillStyle = wd.key ? "#ffe03a" : "#ffffff"; c.fillText(wd.w, x, y);
        x += c.measureText(wd.w + " ").width;
      }
    });
  }

  play() {
    if (this.playing) return;
    this.audio.init();
    if (this.T >= this.tl.total - 0.05) this.T = 0;
    this.playing = true; this.last = performance.now(); this.prevT = this.T;
    this.audio.resetMusic(this.T);
    const loopFn = (now: number) => {
      if (!this.playing) return;
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.T += dt;
      if (this.T >= this.tl.total) {
        if (this.loop && !this.recording) { this.T = 0; this.prevT = 0; this.audio.stopSpeech(); this.audio.resetMusic(0); }
        else { this.T = this.tl.total; this.playing = false; this.render(this.T); this.audio.stopSpeech(); this.audio.setAmbience(null); this.onTick?.(this.T); this.onEnd?.(); return; }
      }
      this.events(this.prevT, this.T);
      this.prevT = this.T;
      this.render(this.T);
      this.onTick?.(this.T);
      this.raf = requestAnimationFrame(loopFn);
    };
    this.raf = requestAnimationFrame(loopFn);
  }
  pause() {
    this.playing = false; cancelAnimationFrame(this.raf);
    this.audio.stopSpeech(); this.audio.setAmbience(null); this.curAmb = undefined;
  }
  seek(T: number) {
    this.T = clamp(T, 0, this.tl.total); this.prevT = this.T;
    this.audio.stopSpeech(); this.audio.resetMusic(this.T);
    this.render(this.T); this.onTick?.(this.T);
  }
  private events(a: number, b: number) {
    const au = this.audio;
    if (b < a) return;
    for (const e of this.tl.sfx) if (e.t > a && e.t <= b) au.sfx(e.type, e.vol ?? 1);
    for (const v of this.tl.vo) if (v.t > a && v.t <= b) au.speak(v.text, 0.8, 1.1);
    for (const d of this.tl.dlg) {
      if (d.t > a && d.t <= b) au.speak(d.text, d.pitch ?? 1, 1.05);
      if (b >= d.t && b <= d.t + d.dur && !au.voice) {
        const p = (b - d.track.t0) / d.track.dur;
        const i = d.track.toks.findIndex((k) => p >= k.a && p < k.b);
        if (i !== this.lastTok && i >= 0) { this.lastTok = i; const v = d.track.toks[i].v; if (v !== "R") au.blip(d.pitch ?? 1, v); }
      }
    }
    const s = this.locate(b);
    if (s.def.amb !== this.curAmb) { this.curAmb = s.def.amb; au.setAmbience(s.def.amb ?? null); }
    au.ambTick(s.def.amb, b);
    au.musicTick(b, s.def.music ? s.def.music(b - s.start) : 0.6);
  }

  /** real-time capture to WebM (canvas + SFX/music audio; browser TTS voice cannot be captured) */
  async record(onProgress?: (p: number) => void): Promise<Blob> {
    this.audio.init();
    const stream = this.canvas.captureStream(24);
    const at = this.audio.dest?.stream.getAudioTracks()[0];
    if (at) stream.addTrack(at);
    const mimes = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mime = mimes.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6_000_000 } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    this.pause(); this.recording = true; this.loop = false; this.T = 0;
    const done = new Promise<Blob>((res) => {
      rec.onstop = () => res(new Blob(chunks, { type: "video/webm" }));
    });
    const prevTick = this.onTick;
    this.onTick = (T) => { onProgress?.(T / this.tl.total); prevTick?.(T); };
    this.onEnd = () => { setTimeout(() => rec.stop(), 300); };
    rec.start(500);
    this.play();
    const blob = await done;
    this.recording = false; this.loop = true; this.onTick = prevTick; this.onEnd = undefined;
    return blob;
  }
  destroy() { this.pause(); }
}
