import { FACES, IDLE_L, IDLE_R, defaultState, drawCharacter, type FaceName, type HandType, type CharState } from "./character";
import { VISEME_SHAPE, buildLipTrack, visemeAt, wordAt, type LipTrack } from "./lipsync";
import { GESTURES, type Cue, type Gesture, type GestureName, type HeadAction, type Line, type SceneId } from "./script";
import { GROUND_Y, H, W, drawEndCard, drawScene, drawSubtitle, drawTitle } from "./scenes";
import { Sound } from "./audio";

class Spring {
  x: number;
  v = 0;
  constructor(x = 0) {
    this.x = x;
  }
  step(target: number, freq: number, zeta: number, dt: number) {
    const w = 2 * Math.PI * freq;
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = -w * w * (this.x - target) - 2 * zeta * w * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  set(x: number) {
    this.x = x;
    this.v = 0;
  }
}

const ease = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
};
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Status {
  playing: boolean;
  lineIndex: number;
  total: number;
  scene: SceneId;
  voice: "tts" | "silent" | "off";
  voiceReady: "ready" | "missing" | "unsupported";
  elapsed: number;
  finished: boolean;
}

interface Prep {
  track: LipTrack;
  cueFr: number[];
  words: string[];
}

type Phase = "idle" | "gap" | "speak" | "tail" | "done";

export class Player {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lines: Line[] = [];
  private prep: Prep[] = [];
  private raf = 0;
  private last = 0;
  private gt = 0;
  private playing = false;
  private idx = 0;
  private phase: Phase = "idle";
  private pt = 0;
  private sceneT = 0;
  private sceneId: SceneId = "bamboo";
  private playT = 0;
  private cueIdx = 0;
  private pace = 1;
  private p = 0;
  private wsync: { p: number; pt: number } | null = null;
  private tts: "none" | "pending" | "started" | "done" = "none";
  private ttsToken = 0;
  private voice: SpeechSynthesisVoice | null = null;
  voiceReady: "ready" | "missing" | "unsupported" = "unsupported";
  private sound: Sound | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private statusAt = 0;

  opts = { voice: true, music: true };
  onStatus?: (s: Status) => void;
  onRecorded?: (b: Blob) => void;

  // rig
  private sp: Record<string, Spring> = {};
  private faceName: FaceName = "normal";
  private lookOverride: [number, number] | null = null;
  private saccade: [number, number] = [0, 0];
  private nextSaccade = 2;
  private nextBlink = 1.6;
  private blinkT0 = -10;
  private blinkQueue: number[] = [];
  private winkT0 = -10;
  private nextShift = 3.5;
  private shiftDir = 1;
  private fx: { type: HeadAction; t0: number }[] = [];
  private gest: { g: Gesture; t0: number; name: GestureName } | null = null;
  private releaseAt = 0;
  private handR: { type: HandType; rot: number } = { type: "relaxed", rot: 0 };
  private handL: { type: HandType; rot: number } = { type: "relaxed", rot: 0 };
  private leanBoost = 0;
  private state: CharState = defaultState();
  private speaking = false;
  private titleT = 0;
  private endT = -1;

  constructor(canvas: HTMLCanvasElement, lines: Line[]) {
    this.canvas = canvas;
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext("2d")!;
    this.setLines(lines);
    this.initVoice();
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  // ───────── setup ─────────
  setLines(lines: Line[]) {
    this.stop();
    this.lines = lines;
    this.prep = lines.map((l) => {
      const track = buildLipTrack(l.text);
      const cueFr = l.cues.map((c) => {
        if (c.w !== undefined && track.wordStart.length) return track.wordStart[Math.min(c.w, track.wordStart.length - 1)];
        return (c.t ?? 0) / l.dur;
      });
      return { track, cueFr, words: track.words };
    });
    this.idx = 0;
    this.phase = "idle";
    this.sceneId = lines[0].scene;
    this.faceName = lines[0].face;
    this.sceneT = 0;
  }

  private initVoice() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      this.voiceReady = "unsupported";
      return;
    }
    const pick = () => {
      const vs = window.speechSynthesis.getVoices();
      const bn =
        vs.find((v) => v.lang.toLowerCase().startsWith("bn")) ||
        vs.find((v) => /bengali|bangla/i.test(v.name));
      this.voice = bn ?? null;
      this.voiceReady = bn ? "ready" : "missing";
    };
    pick();
    window.speechSynthesis.onvoiceschanged = pick;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.stop();
  }

  // ───────── transport ─────────
  play(record = false) {
    this.stop();
    this.playing = true;
    this.playT = 0;
    this.pace = 1;
    this.endT = -1;
    this.titleT = 0;
    this.leanBoost = 0;
    this.gest = null;
    this.handR = { type: "relaxed", rot: 0 };
    this.handL = { type: "relaxed", rot: 0 };
    try {
      this.sound = new Sound();
      this.sound.enabled = this.opts.music;
      void this.sound.ctx.resume();
    } catch {
      this.sound = null;
    }
    if (record) this.startRecorder();
    this.sceneId = this.lines[0].scene;
    this.sceneT = 0;
    this.enterLine(0);
  }

  stop() {
    this.playing = false;
    this.phase = "idle";
    this.ttsToken++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    if (this.recorder && this.recorder.state !== "inactive") this.recorder.stop();
    this.recorder = null;
    if (this.sound) {
      this.sound.close();
      this.sound = null;
    }
    this.speaking = false;
    this.endT = -1;
    this.idx = 0;
    if (this.lines.length) {
      this.sceneId = this.lines[0].scene;
      this.faceName = this.lines[0].face;
    }
    this.emit(true);
  }

  private startRecorder() {
    try {
      const stream = this.canvas.captureStream(24);
      if (this.sound) this.sound.dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
      const mimes = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
      const mime = mimes.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
      this.chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 8_000_000 });
      rec.ondataavailable = (e) => {
        if (e.data.size) this.chunks.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(this.chunks, { type: "video/webm" });
        this.onRecorded?.(blob);
      };
      rec.start(250);
      this.recorder = rec;
    } catch {
      this.recorder = null;
    }
  }

  // ───────── sequencer ─────────
  private enterLine(i: number) {
    this.idx = i;
    const line = this.lines[i];
    this.phase = "gap";
    this.pt = 0;
    this.cueIdx = 0;
    this.p = 0;
    this.wsync = null;
    if (line.scene !== this.sceneId) {
      this.sceneId = line.scene;
      this.sceneT = 0;
    }
    this.faceName = line.face;
    this.lookOverride = null;
    this.sound?.setMood(line.music);
    if (line.sfx) this.sound?.sfx(line.sfx);
    if (line.title) this.titleT = 0;
    if (i > 0 && Math.random() < 0.7) this.forceBlink();
  }

  private beginSpeak(line: Line) {
    this.tts = "none";
    this.wsync = null;
    if (!line.text || line.speaker === "none" || !this.opts.voice || !this.voice) return;
    if (!("speechSynthesis" in window)) return;
    const token = ++this.ttsToken;
    const u = new SpeechSynthesisUtterance(line.text);
    u.voice = this.voice;
    u.lang = this.voice.lang || "bn-BD";
    u.rate = clamp(line.rate, 0.6, 1.6);
    u.pitch = clamp(line.pitch, 0.5, 1.8);
    u.onstart = () => {
      if (token === this.ttsToken) this.tts = "started";
    };
    u.onend = () => {
      if (token === this.ttsToken) this.tts = "done";
    };
    u.onerror = () => {
      if (token === this.ttsToken) this.tts = "done";
    };
    const prep = this.prep[this.idx];
    u.onboundary = (e) => {
      if (token !== this.ttsToken) return;
      if (e.name && e.name !== "word") return;
      const wi = u.text.slice(0, e.charIndex).split(/\s+/).filter(Boolean).length;
      const ws = prep.track.wordStart[Math.min(wi, prep.track.wordStart.length - 1)] ?? 0;
      this.wsync = { p: ws, pt: this.pt };
    };
    window.speechSynthesis.speak(u);
    this.tts = "pending";
  }

  private endSpeak(line: Line) {
    if (this.tts === "started" || this.tts === "done") {
      this.pace = clamp(0.5 * this.pace + 0.5 * (this.pt / line.dur), 0.6, 2.4);
    }
    if (this.tts === "started") {
      this.ttsToken++;
      window.speechSynthesis.cancel();
    }
    this.tts = "none";
    this.speaking = false;
    if (line.tail || this.idx === this.lines.length - 1) {
      this.phase = "tail";
      this.pt = 0;
      if (line.endCard) this.endT = 0;
    } else {
      this.enterLine(this.idx + 1);
    }
  }

  private stepSequencer(dt: number) {
    if (!this.playing) return;
    this.playT += dt;
    this.sceneT += dt;
    this.pt += dt;
    const line = this.lines[this.idx];
    const prep = this.prep[this.idx];
    if (this.phase === "gap") {
      if (this.pt >= line.gap) {
        this.phase = "speak";
        this.pt = 0;
        this.beginSpeak(line);
      }
    }
    if (this.phase === "speak") {
      const est = line.dur * (this.tts === "none" ? 1 : this.pace);
      if (this.tts === "pending" && this.pt > 1.6) this.tts = "none";
      let pp = this.wsync ? this.wsync.p + (this.pt - this.wsync.pt) / est : this.pt / est;
      pp = clamp(pp, 0, 0.99);
      this.p = Math.max(this.p, pp);
      while (this.cueIdx < line.cues.length && this.p >= prep.cueFr[this.cueIdx] - 1e-6) {
        this.applyCue(line.cues[this.cueIdx]);
        this.cueIdx++;
      }
      let end = false;
      if (this.tts === "done") end = true;
      else if (this.tts === "started") end = this.pt > est * 2 + 3;
      else if (this.tts === "none") end = this.pt >= est;
      this.speaking = line.speaker === "roni" && !!line.text && !end && this.tts !== "done";
      if (end) this.endSpeak(line);
    } else if (this.phase === "tail") {
      this.speaking = false;
      if (this.endT >= 0) this.endT += dt;
      const tail = line.tail ?? 0.6;
      if (this.pt >= tail) {
        const wasRecording = this.recorder !== null;
        this.phase = "done";
        this.playing = false;
        this.sound?.setMood("none");
        setTimeout(() => {
          if (wasRecording && this.recorder && this.recorder.state !== "inactive") this.recorder.stop();
          this.recorder = null;
          if (this.sound) {
            this.sound.close();
            this.sound = null;
          }
          this.emit(true);
        }, 400);
      }
    }
  }

  private applyCue(c: Cue) {
    if (c.f) {
      this.faceName = c.f;
      if (!c.look) this.lookOverride = null;
    }
    if (c.look) this.lookOverride = c.look;
    if (c.g) this.startGesture(c.g);
    if (c.head) this.fx.push({ type: c.head, t0: this.gt });
    if (c.blink) {
      this.forceBlink();
      this.blinkQueue.push(this.gt + 0.32);
    }
    if (c.wink) this.winkT0 = this.gt;
    if (c.sfx) this.sound?.sfx(c.sfx);
    if (c.lean !== undefined) this.leanBoost = c.lean;
  }

  private startGesture(name: GestureName) {
    if (name === "none") {
      if (this.gest) this.releaseAt = this.gt + 0.25;
      this.gest = null;
      return;
    }
    const g = GESTURES[name] as Gesture;
    this.gest = { g, t0: this.gt, name };
    if (g.r) this.handR = { type: g.r.hand, rot: g.r.rot ?? 0 };
    if (g.l) this.handL = { type: g.l.hand, rot: g.l.rot ?? 0 };
  }

  private forceBlink() {
    if (this.gt - this.blinkT0 > 0.25) this.blinkT0 = this.gt;
  }

  // ───────── rig ─────────
  private s(key: string, init = 0) {
    return (this.sp[key] ??= new Spring(init));
  }

  private update(dt: number) {
    this.gt += dt;
    if (!this.playing && this.phase !== "tail") this.sceneT += dt;
    this.stepSequencer(dt);
    this.sound?.update();
    if (this.titleT >= 0 && this.playing) this.titleT += dt;
    this.stepRig(dt);
    this.statusAt += dt;
    if (this.statusAt > 0.12) {
      this.statusAt = 0;
      this.emit();
    }
  }

  private stepRig(dt: number) {
    const gt = this.gt;
    const st = this.state;
    const line = this.lines[this.idx];
    const f = FACES[this.faceName];
    const S = (k: string, target: number, freq: number, zeta: number, init = 0) => this.s(k, init).step(target, freq, zeta, dt);

    // ---- blink
    if (gt >= this.nextBlink) {
      this.blinkT0 = gt;
      this.nextBlink = gt + 2 + Math.random() * 2;
    }
    if (this.blinkQueue.length && gt >= this.blinkQueue[0]) {
      this.blinkQueue.shift();
      this.blinkT0 = gt;
    }
    const bt = gt - this.blinkT0;
    let bc = 0;
    if (bt >= 0 && bt < 0.17) bc = bt < 0.05 ? bt / 0.05 : bt < 0.09 ? 1 : 1 - (bt - 0.09) / 0.08;
    const wtm = gt - this.winkT0;
    const wc = wtm >= 0 && wtm < 0.55 ? clamp(Math.sin((Math.PI * wtm) / 0.55) * 1.8, 0, 1) : 0;

    // ---- face
    const open = S("open", f.open, 9, 0.85, 1);
    st.eyeL = Math.max(0, open * (1 - bc));
    st.eyeR = Math.max(0, open * (1 - Math.max(bc, wc)));
    st.slant = S("slant", f.slant, 9, 0.85);
    st.cheek = S("cheek", f.cheek, 9, 0.85);
    st.browLy = S("browLy", f.browLy, 10, 0.7);
    st.browLa = S("browLa", f.browLa, 10, 0.7);
    st.browRy = S("browRy", f.browRy, 10, 0.7);
    st.browRa = S("browRa", f.browRa, 10, 0.7);
    st.smile = S("smile", f.smile, 9, 0.85, 0.2);
    st.skew = S("skew", f.skew, 9, 0.9);
    st.blush = S("blush", f.blush, 5, 1);
    st.sweat = S("sweat", f.sweat, 4, 1);
    st.pupil = S("pupil", f.pupil, 9, 0.9, 1);

    // ---- eyes look
    if (gt >= this.nextSaccade) {
      this.saccade = [(Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.12];
      this.nextSaccade = gt + 1.2 + Math.random() * 2;
    }
    const lk = this.lookOverride ?? f.look;
    st.lookX = S("lookX", lk[0] + this.saccade[0], 11, 0.8);
    st.lookY = S("lookY", lk[1] + this.saccade[1], 11, 0.8);

    // ---- mouth / lip sync
    let tw = f.restW;
    let th = f.restH;
    if (this.speaking && this.phase === "speak") {
      const v = visemeAt(this.prep[this.idx].track, this.p);
      const sh = VISEME_SHAPE[v];
      tw = sh.w * (1 + Math.max(0, f.smile) * 0.08);
      th = sh.h * line.energy;
    }
    st.mouthW = S("mouthW", tw, 20, 0.9, 58);
    st.mouthH = Math.max(0, S("mouthH", th, 22, 0.9));

    // ---- head effects
    let nod = 0;
    let shake = 0;
    let pull = 0;
    let tilt = 0;
    this.fx = this.fx.filter((e) => gt - e.t0 < 3);
    for (const e of this.fx) {
      const t = gt - e.t0;
      if (e.type === "nod") nod += 15 * Math.sin(2 * Math.PI * 2.3 * t) * Math.exp(-2.6 * t);
      else if (e.type === "shake") shake += 0.85 * Math.sin(2 * Math.PI * 2.6 * t) * Math.exp(-1.9 * t);
      else if (e.type === "pull") pull += (1 - Math.exp(-t * 18)) * Math.exp(-0.9 * t);
      else if (e.type === "tilt") tilt += 0.09 * (1 - Math.exp(-t * 8)) * Math.exp(-0.8 * t);
    }

    // ---- body: breathing, sway, weight shift
    st.time = gt;
    st.breath = Math.sin((2 * Math.PI * gt) / 3.8);
    st.lean = S("lean", 0.012 * Math.sin((2 * Math.PI * gt) / 6.3) + this.leanBoost - pull * 0.02, 3, 1);
    if (gt >= this.nextShift) {
      this.shiftDir *= -1;
      this.nextShift = gt + 4 + Math.random() * 2.5;
    }
    st.hipShift = S("hip", this.shiftDir * 14, 0.5, 1);
    const g = this.gest && gt - this.gest.t0 <= this.gest.g.d ? this.gest : null;
    if (this.gest && !g) {
      this.releaseAt = gt + 0.25;
      this.gest = null;
    }
    st.shoulderUp = S("sh", clamp((g?.g.shoulderUp ?? 0) + pull * 0.8, 0, 1.2), 4, 0.8);
    st.tremble = S("trem", g?.g.tremble ?? f.tremble, 6, 1);
    st.headTilt = S("tilt", (f.tilt * Math.PI) / 180 + 0.026 * Math.sin(gt * 0.7) + tilt - pull * 0.04, 5, 0.75);
    st.headTurn = S("turn", 0.07 * Math.sin(gt * 0.45 + 1) + shake, 8, 0.8);
    st.headY = S("hy", nod + pull * 16 + st.mouthH * 0.04, 8, 0.8);
    st.headScale = S("hs", 1 - pull * 0.035, 8, 0.9, 1);

    // ---- arms (springs chase gesture targets: quick out, hold, settle with small follow-through)
    const sway = Math.sin(gt * 0.9) * 3;
    const idleBob = st.breath * 3;
    const pr = g?.g.r;
    const pl = g?.g.l;
    const osc = g?.g.osc ? Math.sin(gt * 16) * g.g.osc : 0;
    // Damped transitions avoid the abrupt elastic overshoot in the original rig.
    const act = (v: boolean) => (v ? 2.8 : 2.4);
    const zeta = (_v: boolean) => 0.96;
    const jig = g ? Math.sin(gt * 5) * 0.5 : 0;
    st.armR.x = S("rx", (pr ? pr.x + osc : IDLE_R.x + sway), act(!!pr), zeta(!!pr), IDLE_R.x);
    st.armR.y = S("ry", (pr ? pr.y + jig : IDLE_R.y + idleBob), act(!!pr), zeta(!!pr), IDLE_R.y);
    st.armL.x = S("lx", (pl ? pl.x - osc : IDLE_L.x - sway), act(!!pl), zeta(!!pl), IDLE_L.x);
    st.armL.y = S("ly", (pl ? pl.y + jig : IDLE_L.y + idleBob), act(!!pl), zeta(!!pl), IDLE_L.y);
    if (!pr && gt > this.releaseAt) this.handR = { type: "relaxed", rot: 0 };
    if (!pl && gt > this.releaseAt) this.handL = { type: "relaxed", rot: 0 };
    st.armR.hand = this.handR.type;
    st.armR.rot = this.handR.rot;
    st.armL.hand = this.handL.type;
    st.armL.rot = this.handL.rot;

    // ---- camera
    let camT = 1;
    if (line?.cam && this.playing) camT = lerp(line.cam[0], line.cam[1], this.phase === "speak" ? this.p : this.phase === "gap" ? 0 : 1);
    const cam = this.s("cam", 1);
    if (line?.intro && this.playing && this.idx === 0) {
      cam.set(1 + 0.1 * ease(this.playT / 0.9));
    } else {
      cam.step(camT, 1.1, 1, dt);
    }
  }

  // ───────── render ─────────
  private render() {
    const ctx = this.ctx;
    const line = this.lines[this.idx];
    if (!line) return;
    const cam = this.s("cam", 1).x;
    const k = clamp((cam - 1) / 0.34, 0, 1);
    const fy = lerp(H / 2, 780, k);
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.translate(W / 2, fy);
    ctx.scale(cam, cam);
    ctx.translate(-W / 2, -fy);
    if (this.sceneId === "red" && this.playing) {
      const amp = 12 * Math.exp(-this.sceneT * 1.5) + 1.1;
      ctx.translate(Math.sin(this.sceneT * 47) * amp, Math.cos(this.sceneT * 53) * amp * 0.7);
    }
    drawScene(ctx, this.sceneId, this.sceneT, this.gt);
    drawCharacter(ctx, this.state, W / 2, GROUND_Y, 1.1);
    ctx.restore();

    // overlays (not affected by camera)
    if (this.playing || this.phase === "tail") {
      if (line.title && this.idx === 0) {
        const a = ease(this.titleT / 0.35) * (1 - ease((this.titleT - 3.6) / 0.5));
        drawTitle(ctx, a, 1 + (1 - ease(this.titleT / 0.45)) * 0.35);
      }
      if (line.endCard && this.endT >= 0) drawEndCard(ctx, ease(this.endT / 0.5));

    }
  }

  private emit(force = false) {
    if (!this.onStatus) return;
    const line = this.lines[this.idx];
    void force;
    this.onStatus({
      playing: this.playing || this.phase === "tail",
      lineIndex: this.idx,
      total: this.lines.length,
      scene: line ? line.scene : "bamboo",
      voice: !this.opts.voice ? "off" : this.tts === "started" || this.tts === "pending" ? "tts" : this.voice ? "tts" : "silent",
      voiceReady: this.voiceReady,
      elapsed: this.playT,
      finished: this.phase === "done",
    });
  }
}
