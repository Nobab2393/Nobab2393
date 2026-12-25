import { CharCfg, CharState, Particle, Pose, drawChar, mkPose, newChar, setExpr, solveRig, stepChar } from "./character";
import { VisKey, VIS, buildVisemes, visAt } from "./lipsync";
import { AudioEngine } from "./audio";
import * as K from "./poses";
import {
  DOOR, SetState, drawCorridor, drawCorridorFG, drawOffice, drawOfficeChairs, drawOfficeDesk, drawWashroom, drawWashroomFG,
} from "./sets";
import { TAU, clamp, lerp, sstep } from "./util";

export const W = 1080;
export const H = 1920;
export const END = 52.8;
export const FREEZE = 50.2;

type Ctx = CanvasRenderingContext2D;

/* ───────────── characters ───────────── */
export const CFG: Record<string, CharCfg> = {
  rafi: { name: "rafi", skin: "#c98a5b", hair: "#1d1b26", hairStyle: "spiky", outfit: "suit", top: "#2f3f7a", shirt: "#f6f6f6", tie: "#d93b3b", pants: "#4d5268", shoes: "#1b1b22", width: 1, belly: 0, headW: 1, pitch: 1, seed: 11 },
  knocker: { name: "knocker", skin: "#d9a273", hair: "#4a2f20", hairStyle: "cap", capColor: "#f08a24", outfit: "polo", top: "#2f9e6b", shirt: "#fff", collar: "#8fe0b8", pants: "#7a6650", shoes: "#e8e8e8", stache: true, width: 1.14, belly: 14, headW: 1.04, pitch: 0.75, seed: 23 },
  interviewer: { name: "interviewer", skin: "#e2b48a", hair: "#9a9aa6", hairStyle: "bald", outfit: "suit", top: "#767c8f", shirt: "#ffffff", tie: "#2b6cb0", pants: "#5c6070", shoes: "#2a2a2a", glasses: true, stache: true, width: 1.06, belly: 12, headW: 1.02, pitch: 0.8, seed: 37 },
  e1: { name: "e1", skin: "#b9774f", hair: "#161216", hairStyle: "long", outfit: "kurta", top: "#d8527a", shirt: "#fff", collar: "#f4a3bd", pants: "#f0f0f0", shoes: "#8a3b3b", width: 0.92, belly: 0, headW: 0.98, pitch: 1.4, seed: 41 },
  e2: { name: "e2", skin: "#e0aa7c", hair: "#2a1c12", hairStyle: "spiky", outfit: "polo", top: "#e0a030", shirt: "#fff", collar: "#ffd88a", pants: "#3b4a6b", shoes: "#222", width: 1.05, belly: 6, headW: 1, pitch: 1, seed: 53 },
  e3: { name: "e3", skin: "#c58a62", hair: "#2a1a14", hairStyle: "bun", outfit: "kurta", top: "#7b4fb0", shirt: "#fff", collar: "#b99ae0", pants: "#e8e0f0", shoes: "#333", glasses: true, width: 0.92, belly: 0, headW: 0.98, pitch: 1.35, seed: 67 },
  e4: { name: "e4", skin: "#a8704a", hair: "#3a2a1c", hairStyle: "spiky", outfit: "suit", top: "#8a3b3b", shirt: "#fff", pants: "#2e3040", shoes: "#111", width: 1, belly: 0, headW: 1, pitch: 1, seed: 79 },
};
const VOICE_KEY: Record<string, string> = { rafi: "rafi", knocker: "knocker", interviewer: "interviewer", e1: "extra", e2: "extra", e3: "extra", e4: "extra", vo: "vo" };
const VOICE_HZ: Record<string, number> = { rafi: 135, knocker: 92, interviewer: 108, extra: 190, vo: 118 };

/* ───────────── script ───────────── */
export interface Line { who: string; text: string; t0: number; t1: number; vo?: boolean; style?: "normal" | "shout" | "shaky" | "caption"; track: VisKey[] }
const L = (who: string, t0: number, t1: number, text: string, o: Partial<Line> = {}): Line => ({ who, text, t0, t1, track: buildVisemes(text, t1 - t0), ...o });
export const LINES: Line[] = [
  L("rafi", 0.9, 2.3, "Jibone *breakup*-o dekhechi,"),
  L("rafi", 2.5, 3.7, "*bill*-o dekhechi,"),
  L("rafi", 3.9, 5.5, "*exam result*-o dekhechi..."),
  L("rafi", 5.9, 8.1, "kintu ei *ek second er kosto*-r kache sob *har mane*."),
  L("rafi", 8.4, 10.9, "Interview-er *5 minute* age...", { vo: true }),
  L("rafi", 11.7, 14.4, "Washroom-e dhuke, *jhotpot* pant pore *chain* tani...", { vo: true }),
  L("rafi", 15.1, 16.4, "Chain *atke gelo*.", { style: "shaky" }),
  L("rafi", 17.0, 18.1, "Tanchi... *atkey*.", { style: "shaky" }),
  L("rafi", 18.6, 20.2, "Aro jore tanchi... *aro beshi atkey*.", { style: "shaky" }),
  L("knocker", 22.5, 23.9, "Bhai, *ar koto time*?"),
  L("rafi", 24.4, 25.6, "*Ek minute*... ekta...", { style: "shaky" }),
  L("rafi", 25.8, 27.4, "...*juddho* cholche.", { style: "shaky" }),
  L("rafi", 28.0, 29.7, "...ek *moment of silence*...", { style: "caption" }),
  L("rafi", 29.8, 30.6, "Ek *tan*...", { vo: true }),
  L("rafi", 31.3, 32.9, "AAAAHHH!", { style: "shout" }),
  L("rafi", 33.3, 34.1, "*Mukti.*"),
  L("interviewer", 41.0, 42.8, "Tomar *biggest challenge* ki?"),
  L("rafi", 44.4, 48.0, "Sir... *aj sokal-e* ekta chhilo. Ami *ekhono recover* korchi."),
];

interface Cue { t: number; who: string; e: string; k?: number; r?: number }
const Q = (t: number, who: string, e: string, k = 1, r = 10): Cue => ({ t, who, e, k, r });
const CUES: Cue[] = [
  Q(0, "rafi", "shock", 0.75, 5), Q(0.9, "rafi", "sad", 0.6, 6), Q(2.5, "rafi", "worry", 0.9, 8), Q(3.9, "rafi", "terror", 0.8, 8),
  Q(5.4, "rafi", "flat", 1, 5), Q(5.9, "rafi", "resolve", 0.75, 6), Q(7.3, "rafi", "sad", 0.55, 5), Q(8.3, "rafi", "urgent", 1, 12),
  Q(8.3, "e1", "polite", 0.5, 6), Q(9.0, "e1", "gasp", 1, 16), Q(9.9, "e1", "worry", 0.9, 6), Q(8.3, "e2", "polite", 0.6, 6), Q(9.88, "e2", "shock", 1, 18), Q(10.5, "e2", "anger", 0.9, 8),
  Q(10.45, "rafi", "fear", 0.5, 14), Q(10.8, "rafi", "resolve", 0.8, 10),
  Q(11.5, "rafi", "urgent", 1, 14), Q(12.15, "rafi", "anger", 0.55, 20), Q(13.2, "rafi", "panic", 0.8, 10), Q(13.75, "rafi", "shock", 1, 22), Q(14.3, "rafi", "fear", 0.7, 3),
  Q(15.1, "rafi", "fear", 1, 8), Q(15.7, "rafi", "strain", 0.65, 10), Q(16.6, "rafi", "worry", 1, 8), Q(17.0, "rafi", "strain", 0.8, 10), Q(18.15, "rafi", "panic", 0.85, 9),
  Q(18.6, "rafi", "strain", 1, 10), Q(19.9, "rafi", "terror", 1, 12),
  Q(20.6, "rafi", "shock", 1, 24), Q(21.1, "rafi", "panic", 0.85, 8),
  Q(21.8, "knocker", "bored", 0.9, 6), Q(22.3, "knocker", "urgent", 0.7, 10), Q(22.5, "knocker", "urgent", 1, 12), Q(23.9, "knocker", "urgent", 0.7, 6),
  Q(24.2, "rafi", "worry", 1, 8), Q(25.0, "rafi", "panic", 0.7, 6), Q(25.8, "rafi", "resolve", 1, 8), Q(27.3, "rafi", "resolve", 0.8, 6),
  Q(27.9, "rafi", "flat", 0.9, 3), Q(28.4, "rafi", "think", 0.8, 2.5), Q(29.3, "rafi", "resolve", 0.6, 3), Q(29.8, "rafi", "strain", 1, 10), Q(30.8, "rafi", "squeak", 1, 22),
  Q(31.2, "rafi", "fear", 0.9, 14), Q(31.3, "rafi", "scream", 1, 26), Q(32.9, "rafi", "relief", 0.5, 4), Q(33.3, "rafi", "relief", 1, 5), Q(34.0, "rafi", "relief", 0.9, 3),
  Q(34.4, "rafi", "smug", 0.8, 4), Q(36.0, "rafi", "smug", 1, 3),
  Q(34.4, "knocker", "urgent", 1, 8), Q(35.6, "knocker", "shock", 1, 16), Q(36.2, "knocker", "urgent", 1, 16),
  Q(36.0, "e3", "gasp", 1, 10), Q(37.4, "e4", "impressed", 1, 8), Q(34.4, "e4", "bored", 1, 6), Q(34.4, "e3", "polite", 0.5, 6),
  Q(40.0, "rafi", "flat", 1, 5), Q(40.0, "interviewer", "think", 0.6, 5), Q(41.0, "interviewer", "polite", 1, 10), Q(42.8, "interviewer", "polite", 0.6, 6), Q(43.4, "interviewer", "doubt", 0.8, 6),
  Q(44.4, "rafi", "deadpan", 1, 8), Q(44.6, "interviewer", "doubt", 1, 8), Q(45.0, "rafi", "smug", 0.5, 6), Q(45.8, "interviewer", "shock", 0.9, 16), Q(46.0, "rafi", "flat", 0.8, 6),
  Q(47.5, "interviewer", "impressed", 1, 8), Q(47.6, "rafi", "smug", 0.9, 6), Q(48.4, "interviewer", "grin", 0.85, 8), Q(49.4, "interviewer", "joy", 0.75, 12),
];

/* ───────────── scenes ───────────── */
export const SCENES = [
  { id: "hook", label: "1 · Hook", t0: 0, t1: 8.3 },
  { id: "corr", label: "2 · Dash", t0: 8.3, t1: 11.5 },
  { id: "wash", label: "3 · Zip", t0: 11.5, t1: 14.7 },
  { id: "stuck", label: "4 · Stuck", t0: 14.7, t1: 20.6 },
  { id: "knock", label: "5 · Knock", t0: 20.6, t1: 27.9 },
  { id: "silence", label: "6 · Mukti", t0: 27.9, t1: 34.4 },
  { id: "walk", label: "7 · Strut", t0: 34.4, t1: 40.0 },
  { id: "office", label: "8 · Interview", t0: 40.0, t1: END },
] as const;
type SceneId = (typeof SCENES)[number]["id"];
const sceneAt = (t: number) => SCENES.find((s) => t >= s.t0 && t < s.t1) || SCENES[SCENES.length - 1];

const MOOD: Record<string, [string, number]> = {
  hook: ["#6fa8b8", 0.22], corr: ["#ffe6a8", 0.14], wash: ["#a0d4d6", 0.12], stuck: ["#7fa6c6", 0.2], knockOut: ["#ffe0a0", 0.12], knock: ["#7fa6c6", 0.2],
  silence: ["#8fa0c0", 0.22], walk: ["#ffcf80", 0.2], office: ["#ffd89a", 0.14],
};

const RUN_V = K.gaitSpeed(K.RUN, 1.2);
const WALK_V = K.gaitSpeed(K.WALK, 1.2);
const SHUF = { freq: 1.4, duty: 0.5, span: 90, lift: 34, hipY: 30, lean: 0.12, arm: 0, armY: 150, bob: 5, bobSign: 1, armBend: 0 };
const SHUF_V = K.gaitSpeed(SHUF, 1.2);
const SLOW_V = K.gaitSpeed(K.SLOWMO, 1.25);
const pulse = (u: number, a: number, b: number) => (u > a && u < b ? Math.sin((Math.PI * (u - a)) / (b - a)) : 0);

interface Popup { t0: number; dur: number; text: string; x: number; y: number; size: number; col: string; rot: number }
interface Ev { t: number; fn: (e: Episode) => void }

export class Episode {
  t = 0;
  silent = false;
  frozen = false;
  fz = 0;
  flash = 0;
  audio: AudioEngine | null = null;
  onLine: ((l: Line) => void) | null = null;
  C: Record<string, CharState> = {};
  P: Record<string, Pose> = {};
  last: Record<string, Pose> = {};
  S: SetState;
  cam = { x: 540, y: 960, z: 1, shake: 0 };
  camT = { x: 540, y: 960, z: 1, rate: 6 };
  particles: Particle[] = [];
  popups: Popup[] = [];
  events: Ev[] = [];
  evI = 0;
  cueI = 0;
  lineActive = new Set<Line>();
  shot = "";
  sceneId: SceneId = "hook";
  extras = { zipInset: 0, zipPos: 0, zipTug: 0, swords: -10, speed: 0, stampUp: 0 };
  doorSlamCool = 0;
  flickUntil = 0;
  lastDrip = -1;
  papersDown = false;
  cupHeld = true;
  e3Folder = true;
  musicLevel = 0;

  constructor() {
    for (const k of Object.keys(CFG)) this.C[k] = newChar(CFG[k]);
    this.S = {
      t: 0, camX: 540, camY: 960, zoom: 1, door: { th: 0, w: 0, shake: 0 }, fan: 0, fanSpeed: 14, flicker: 1, tubeSwing: 0, towel: 0, poster: 0,
      birds: [], glow: 0, scream: 0, wind: 0, blinds: 0, wetSign: 0, stampShake: 0, cupShake: 0, hired: 0, tubeOn: 1, dustPulse: 0,
    };
    this.reset();
  }

  /* ─────────── lifecycle ─────────── */
  reset() {
    this.t = 0; this.frozen = false; this.fz = 0; this.flash = 0; this.evI = 0; this.cueI = 0;
    this.particles = []; this.popups = []; this.lineActive.clear(); this.shot = "";
    this.papersDown = false; this.cupHeld = true; this.e3Folder = true; this.doorSlamCool = 0; this.flickUntil = 0;
    for (const k of Object.keys(CFG)) {
      this.C[k] = newChar(CFG[k]);
      setExpr(this.C[k], "neutral", 1, 10);
      this.C[k].nextBlink = 1.2 + this.C[k].rnd() * 2;
    }
    this.C.rafi.zip = 0;
    const S = this.S;
    S.door = { th: 0, w: 0, shake: 0 }; S.fan = 0; S.flicker = 1; S.tubeSwing = 0; S.towel = 0; S.poster = 0; S.glow = 0; S.scream = 0;
    S.wetSign = 0; S.hired = 0; S.cupShake = 0; S.tubeOn = 1; S.dustPulse = 0;
    S.birds = [0, 1, 2].map((i) => ({ x: 800 + i * 70, y: 528, vx: 0, vy: 0, fly: false, ph: i * 2, home: 800 + i * 70 }));
    this.extras = { zipInset: 0, zipPos: 0, zipTug: 0, swords: -10, speed: 0, stampUp: 0 };
    this.buildEvents();
    this.cam = { x: 548, y: 790, z: 2.3, shake: 0 };
  }

  seek(t: number) {
    this.reset();
    this.silent = true;
    const dt = 1 / 24;
    while (this.t + dt < t && !this.frozen) this.step(dt);
    if (this.frozen && t > FREEZE) this.fz = Math.min(END - FREEZE, t - FREEZE);
    this.silent = false;
  }

  sfx(name: string) { if (!this.silent && this.audio) this.audio.sfx(name); }
  pop(text: string, x: number, y: number, size = 120, col = "#ffe14a", dur = 1.1, rot = -0.08) {
    this.popups.push({ t0: this.t, dur, text, x, y, size, col, rot });
  }
  shake(a: number) { this.cam.shake = Math.max(this.cam.shake, a); }
  emit(p: Particle) { if (this.particles.length < 600) this.particles.push(p); }
  dust(x: number, y: number, n = 4, power = 1) {
    for (let i = 0; i < n; i++) this.emit({ x: x + (Math.random() - 0.5) * 30, y: y - 4, vx: (Math.random() - 0.5) * 160 * power, vy: -30 - Math.random() * 90 * power, life: 0, max: 0.6 + Math.random() * 0.4, kind: "dust", size: 14 + Math.random() * 14, col: "#e9e0cf", g: -30, drag: 2 });
  }
  sparks(x: number, y: number, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = 200 + Math.random() * 400;
      this.emit({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 0.5 + Math.random() * 0.4, kind: "spark", size: 12 + Math.random() * 12, col: Math.random() < 0.5 ? "#ffe14a" : "#fff", g: 600, drag: 1.5 });
    }
  }
  papers(x: number, y: number, n = 8) {
    for (let i = 0; i < n; i++) this.emit({ x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 60, vx: 100 + Math.random() * 420, vy: -250 - Math.random() * 300, life: 0, max: 5 + Math.random() * 2, kind: "paper", size: 34 + Math.random() * 16, col: "#fff", g: 520, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, floor: 1330 + Math.random() * 60, drag: 1.2 });
  }
  scatterBirds() {
    for (const b of this.S.birds) { b.fly = true; b.vx = 140 + Math.random() * 160; b.vy = -170 - Math.random() * 120; }
    this.sfx("birds");
  }
  doorKick(w: number) { this.S.door.w = w; }
  knockShake() { this.S.door.shake = 1; this.S.poster += 0.03; this.S.towel += 0.04; this.particles.push({ x: 300 + Math.random() * 500, y: 80, vx: 0, vy: 30, life: 0, max: 1.5, kind: "dust", size: 6, col: "#d9d1c0", g: 200, drag: 0 }); }

  private buildEvents() {
    const E: Ev[] = [];
    const at = (t: number, fn: (e: Episode) => void) => E.push({ t, fn });
    at(8.35, (e) => e.sfx("whoosh"));
    at(8.98, (e) => { e.papers(1090, 1010, 10); e.sfx("paper"); e.sfx("crowd"); });
    at(9.1, (e) => e.sfx("whoosh"));
    at(9.88, (e) => { e.cupHeld = false; e.sfx("splash"); e.particles.push({ x: 1990, y: 1010, vx: 160, vy: -260, life: 0, max: 40, kind: "cup", size: 36, col: "#f4f4f4", g: 1500, rot: 0, vr: 9, floor: 1318 }); for (let i = 0; i < 12; i++) e.emit({ x: 1990, y: 1010, vx: -120 + Math.random() * 360, vy: -300 + Math.random() * 100, life: 0, max: 1.2, kind: "tea", size: 12, col: "#b86a3a", g: 1500, floor: 1330 }); });
    at(10.38, (e) => e.sfx("slip"));
    at(10.62, (e) => { e.doorKick(5.6); e.sfx("doorOpen"); });
    at(12.24, (e) => { e.doorKick(-9); e.sfx("impact"); e.shake(8); });
    at(13.45, (e) => { e.sfx("zip"); });
    at(13.75, (e) => { e.sfx("zipStop"); e.pop("ZIIIP… ruk.", 540, 520, 96, "#ffe14a", 1.5); });
    at(14.9, (e) => e.sfx("heartbeat"));
    at(15.75, (e) => e.sfx("tug"));
    at(17.1, (e) => e.sfx("tug"));
    at(18.7, (e) => { e.sfx("tug"); });
    at(19.3, (e) => e.sfx("tug"));
    at(20.6, (e) => { e.sfx("knock"); e.knockShake(); e.pop("KNOCK KNOCK!", 540, 440, 110, "#ffffff", 1.1); e.shake(4); e.flickUntil = e.t + 1.2; });
    at(20.83, (e) => e.knockShake());
    at(21.06, (e) => e.knockShake());
    at(22.1, (e) => { e.sfx("knock"); e.knockShake(); });
    at(26.0, (e) => { e.extras.swords = e.t; e.sfx("clash"); e.sparks(540, 700, 12); });
    at(26.5, (e) => e.sfx("clash"));
    at(28.8, (e) => e.sfx("sigh"));
    at(29.85, (e) => e.sfx("tug"));
    at(30.8, (e) => { e.sfx("squeak"); e.pop("eep!", 640, 620, 76, "#ffffff", 0.8, 0.1); });
    at(31.3, (e) => {
      e.sfx("zip"); e.sfx("scream"); e.sfx("impact"); e.scatterBirds(); e.shake(26); e.S.scream = 1; e.S.tubeSwing += 0.16; e.S.poster += 0.2; e.S.towel += 0.25;
      e.flickUntil = e.t + 1.6; e.doorKick(0); e.S.door.shake = 1.4; e.C.rafi.zip = 1; e.S.dustPulse += 1;
      e.pop("AAAAHHH!!", 540, 520, 128, "#ffe14a", 1.7, -0.06);
      for (let i = 0; i < 14; i++) e.emit({ x: 250 + Math.random() * 600, y: 90, vx: (Math.random() - 0.5) * 40, vy: 20, life: 0, max: 2.4, kind: "dust", size: 7, col: "#d9d1c0", g: 260, drag: 0.4 });
    });
    at(33.3, (e) => { e.sfx("chime"); e.sfx("sigh"); });
    at(34.5, (e) => { e.doorKick(5.6); e.sfx("doorOpen"); });
    at(34.95, (e) => e.sfx("ding"));
    at(36.3, (e) => e.sfx("whoosh"));
    at(36.85, (e) => { e.doorKick(-9); e.shake(7); });
    at(37.0, (e) => e.sfx("crowd"));
    at(37.1, (e) => { e.e3Folder = false; e.papers(3010, 1010, 8); });
    at(43.9, (e) => e.sfx("gulp"));
    at(49.0, (e) => { e.extras.stampUp = 1; });
    at(49.55, (e) => { e.sfx("stamp"); e.S.hired = 0.001; e.S.stampShake = 1; e.S.cupShake = 1; e.S.poster += 0.12; e.shake(10); e.sparks(540, 1050, 14); });
    this.events = E;
  }

  /* ─────────── simulation step (24 fps) ─────────── */
  step(dt: number) {
    if (this.frozen) {
      this.fz += dt;
      this.flash = Math.max(0, this.flash - dt * 2.2);
      this.updateParticles(dt, this.fz);
      return;
    }
    this.t += dt;
    const t = this.t;
    if (t >= FREEZE) {
      this.frozen = true; this.fz = 0; this.flash = 1;
      this.sfx("scratch"); this.sfx("ding");
      if (this.audio && !this.silent) { this.audio.silenceVoices(); }
      return;
    }
    while (this.evI < this.events.length && this.events[this.evI].t <= t) this.events[this.evI++].fn(this);
    while (this.cueI < CUES.length && CUES[this.cueI].t <= t) {
      const c = CUES[this.cueI++];
      setExpr(this.C[c.who], c.e, c.k ?? 1, c.r ?? 10);
      if (["shock", "terror", "squeak", "scream", "gasp", "fear", "relief"].includes(c.e)) this.C[c.who].nextBlink = Math.min(this.C[c.who].nextBlink, t + 0.35);
    }
    this.S.t = t;
    this.choreo(t, dt);
    this.physics(dt, t);
    this.lines(t);
    const hooks = {
      emit: (p: Particle) => this.emit(p),
      step: (heavy: boolean, who: string, wx: number, wy: number) => {
        if (!this.silent && this.audio && ["rafi", "knocker", "e1", "e2", "e3", "e4"].includes(who) && this.P[who]) this.audio.sfx(heavy ? "stepHeavy" : "step");
        if (heavy) this.dust(wx, wy, 2, 0.8);
      },
    };
    for (const k of Object.keys(this.C)) {
      const p = this.P[k] || this.last[k] || mkPose({ visible: false });
      stepChar(this.C[k], p, dt, hooks);
    }
    for (const k of Object.keys(this.P)) this.last[k] = this.P[k];
    this.updateParticles(dt, t);
    this.audioStep(t);
  }

  private lines(t: number) {
    for (const k of Object.keys(this.C)) { this.C[k].speaking = false; }
    const act = new Set<Line>();
    for (const l of LINES) {
      if (t >= l.t0 && t < l.t1) {
        act.add(l);
        if (l.style === "caption") continue;
        const c = this.C[l.who];
        const vis = visAt(l.track, t - l.t0);
        if (!l.vo) {
          c.speaking = true; c.vis = vis;
          c.shoutK = l.style === "shout" ? 1.35 : 1;
        }
        this.curVoice[l.vo ? "vo" : l.who] = { vis, line: l };
      }
    }
    for (const l of act) if (!this.lineActive.has(l)) { if (!this.silent && this.onLine) this.onLine(l); }
    this.lineActive = act;
  }
  curVoice: Record<string, { vis: (typeof VIS)[string]; line: Line }> = {};

  private audioStep(t: number) {
    const a = this.audio;
    if (!a || this.silent) { this.curVoice = {}; return; }
    // voices
    for (const key of ["rafi", "knocker", "interviewer", "vo"]) {
      const cv = this.curVoice[key];
      if (cv) {
        const sh = cv.line.style === "shout" ? 1.5 : 1;
        const base = VOICE_HZ[VOICE_KEY[key] || key] * (cv.line.style === "shout" ? 1.5 : 1) * (key === "rafi" ? 1 : 1);
        a.voice(VOICE_KEY[key], cv.vis, sh, base, t, cv.line.style === "shaky" ? 1 : 0);
      } else a.voice(VOICE_KEY[key], null, 1, 100, t);
    }
    this.curVoice = {};
    // ambience
    const id = this.sceneId;
    a.ambience(id === "office" ? 0.5 : 1, id === "corr" || id === "walk" ? 0.2 : 1, id === "corr" || id === "walk" ? 0.8 : 0.1);
    // music level script
    let m = 0;
    if (t < 8.3) m = 0;
    else if (t < 13.7) m = 1;
    else if (t < 20.6) m = 0.18;
    else if (t < 27.9) m = 0.22;
    else if (t < 31.3) m = 0;
    else if (t < 33.2) m = 0.0;
    else if (t < 40) m = 0.9;
    else if (t < 43.0) m = 0.3;
    else if (t < 44.4) m = 0;
    else m = 0.35;
    if (t > 13.75 && t < 14.2) m = 0;
    a.music(t, m);
    // drip in quiet beats
    const dripN = Math.floor((t + 0.35) / 1.3);
    if (dripN !== this.lastDrip) {
      this.lastDrip = dripN;
      if ((id === "silence" && t < 31.2) || (id === "wash" && t > 13.8) || id === "hook") a.sfx("drip");
    }
  }

  /* ─────────── physics of the world ─────────── */
  private physics(dt: number, t: number) {
    const S = this.S;
    const D = S.door;
    D.th += D.w * dt; D.w *= Math.exp(-4 * dt);
    D.shake *= Math.exp(-5 * dt);
    this.doorSlamCool -= dt;
    if (D.th <= 0) {
      if (D.w < -1.2 && this.doorSlamCool <= 0) {
        this.sfx("doorSlam"); this.shake(10); D.shake = 1; this.doorSlamCool = 0.4;
        S.tubeSwing += 0.08; S.poster += 0.1; S.towel += 0.12; S.wind += 1;
        this.dust(DOOR.x + 140, 1300, 6, 1);
        D.w = -D.w * 0.18;
      } else D.w = Math.abs(D.w) < 0.4 ? 0 : -D.w * 0.2;
      D.th = 0;
    }
    if (D.th > 1.5) { D.th = 1.5; D.w = -D.w * 0.2; }
    // springs
    this.tubeV = (this.tubeV || 0) + (-S.tubeSwing * 30 - (this.tubeV || 0) * 1.4) * dt; S.tubeSwing += this.tubeV * dt;
    this.towelV = (this.towelV || 0) + (-S.towel * 22 - (this.towelV || 0) * 1.8) * dt; S.towel += this.towelV * dt;
    this.posterV = (this.posterV || 0) + (-S.poster * 40 - (this.posterV || 0) * 2.4) * dt; S.poster += this.posterV * dt;
    S.wind *= Math.exp(-1.5 * dt); S.scream *= Math.exp(-1.2 * dt); S.dustPulse *= Math.exp(-1.5 * dt);
    S.stampShake *= Math.exp(-4 * dt); S.cupShake *= Math.exp(-2.5 * dt);
    if (S.hired > 0) S.hired += dt;
    // fan
    const sc = this.sceneId;
    const targetFan = sc === "office" ? 6 : sc === "corr" || sc === "walk" ? 7 : 16;
    S.fanSpeed += (targetFan - S.fanSpeed) * (1 - Math.exp(-2 * dt));
    S.fan += S.fanSpeed * dt;
    // tube flicker
    if (t < this.flickUntil) S.flicker = Math.sin(t * 47) + Math.sin(t * 31) > 0.1 ? 1 : 0.2;
    else S.flicker = (t > 13.2 && t < 13.75) || (t > 28 && t < 28.2) ? (Math.sin(t * 60) > 0 ? 1 : 0.5) : 1;
    // glow
    const gTarget = t > 33.1 && t < 36 ? 1 : 0;
    S.glow += (gTarget - S.glow) * (1 - Math.exp(-(gTarget ? 2.5 : 0.8) * dt));
    // birds
    for (const b of S.birds) {
      if (b.fly) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 40 * dt; } else b.y = 528 + Math.max(0, Math.sin(t * 2.3 + b.ph)) * -1.5;
    }
    S.blinds = Math.sin(t * 0.7) * 0.5;
    S.wetSign = t > 9.5 && t < 12 ? 0.14 * Math.exp(-(t - 9.5) * 2.2) * Math.sin((t - 9.5) * 20) : 0;
    this.cam.shake *= Math.exp(-5.5 * dt);
  }
  tubeV = 0; towelV = 0; posterV = 0;

  private updateParticles(dt: number, t: number) {
    void t;
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life += dt;
      p.vy += p.g * dt;
      if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; if (p.kind !== "paper") p.vy *= p.kind === "dust" ? d : 1; }
      if (p.kind === "paper") { p.vx += Math.sin(p.life * 7 + (p.rot || 0)) * 260 * dt; p.vy = Math.min(p.vy, 140 + Math.sin(p.life * 5) * 60); }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.rot !== undefined && p.vr) p.rot += p.vr * dt;
      if (p.floor !== undefined && p.y >= p.floor && p.vy > 0) {
        if (p.kind === "sweat" || p.kind === "tear" || p.kind === "tea") { ps.splice(i, 1); ps.push({ x: p.x, y: p.floor, vx: 0, vy: 0, life: 0, max: 0.35, kind: "ring", size: 6, col: p.col, g: 0 }); continue; }
        if (p.kind === "cup") { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vr = (p.vr || 0) * 0.4; if (Math.abs(p.vy) < 40) { p.vy = 0; p.g = 0; p.vx = 0; p.vr = 0; } }
        if (p.kind === "paper") { p.y = p.floor; p.vy = 0; p.g = 0; p.vx *= 0.9; p.vr = 0; p.rot = (p.rot || 0) * 0.9; p.max = Math.max(p.max, p.life + 30); }
      }
      if (p.life > p.max) ps.splice(i, 1);
    }
  }

  /* ─────────── choreography ─────────── */
  private choreo(t: number, dt: number) {
    const sc = sceneAt(t);
    this.sceneId = sc.id;
    const u = t - sc.t0;
    const P: Record<string, Pose> = {};
    this.P = P;
    const R = this.C.rafi;
    const S = this.S;
    const ct = this.camT;
    let shot: string = sc.id;
    const hide = (p: Pose) => { p.visible = false; return p; };
    void hide;
    this.extras.zipInset = 0; this.extras.speed = 0;
    let set: "wash" | "corr" | "office" = "wash";
    let lightX = 540, shLen = 0.4;
    const sunTint = false; void sunTint;

    switch (sc.id) {
      /* ═════ 1 HOOK ═════ */
      case "hook": {
        const r = sstep(0.8, 1.15, t) - sstep(5.6, 6.0, t);
        const n = t < 2.45 ? 1 : t < 3.85 ? 2 : 3;
        const shrug = sstep(6.9, 7.4, t);
        const p = K.idlePose(t, { x: 540, yaw: 0.12 }, 1, 0.7);
        const beat = [1.45, 2.95, 4.5].some((b) => Math.abs(t - b) < 0.12) ? -8 : 0;
        p.handR = { x: lerp(8, 36, r) , y: lerp(160, 30, r) + beat };
        p.fingR = r > 0.5 ? n : 0;
        if (shrug > 0) {
          p.handL = { x: lerp(-6, -52, shrug), y: lerp(160, 64, shrug) }; p.handR = { x: lerp(36 * r + 8, 52, shrug), y: lerp(30 * r + 160 * (1 - r), 64, shrug) };
          p.fingL = shrug > 0.5 ? 5 : 0; p.fingR = shrug > 0.5 ? 5 : p.fingR;
          p.headTilt += 0.12 * shrug; p.hipY += 5 * shrug;
        }
        P.rafi = p;
        const k = u / 8.3;
        ct.x = 548 + Math.sin(t * 0.7) * 3; ct.y = 800; ct.z = lerp(2.3, 2.75, k); ct.rate = 20;
        this.sceneId = "hook";
        break;
      }
      /* ═════ 2 CORRIDOR DASH ═════ */
      case "corr": {
        set = "corr"; lightX = -2500; shLen = 0.7;
        const x0 = 312, jS = 0.81, jE = 1.51, brS = 1.75, brE = 2.15;
        let x: number;
        if (u < brS) x = x0 + RUN_V * u;
        else if (u < brE) { const tau = u - brS; x = x0 + RUN_V * brS + RUN_V * (tau - (tau * tau) / (2 * 0.4)); }
        else if (u < 2.6) x = x0 + RUN_V * brS + RUN_V * 0.2;
        else x = 2330 + WALK_V * (u - 2.6);
        const base = { x, y: 1300, s: 1.2, yaw: 0.35 };
        let p: Pose;
        const ph = K.RUN.freq * u;
        if (u < jS) p = K.gaitPose(K.RUN, ph, base, t);
        else if (u < jE) {
          const jp = K.jumpPose((u - jS) / (jE - jS), base, 195);
          p = u < jS + 0.1 ? K.blendPose(K.gaitPose(K.RUN, ph, base, t), jp, sstep(jS, jS + 0.1, u)) : jp;
        }
        else if (u < brS) p = K.blendPose(K.jumpPose(1, base, 195), K.gaitPose(K.RUN, ph, base, t), sstep(jE, jE + 0.14, u));
        else if (u < brE) {
          const k = (u - brS) / 0.4;
          p = K.mkPoseFrom(base, { hipY: 50, lean: -0.22, footL: { x: 40, y: 0 }, footR: { x: 105, y: 0 }, toeL: 0.3, toeR: 0.35, handL: { x: -56, y: 60 }, handR: { x: 60, y: 80 }, fingL: 5, fingR: 5, squash: 1 - 0.05 * Math.sin(Math.PI * k) });
          if ((1 - k) > 0.1 && Math.floor(t * 24) % 2 === 0) this.dust(x + 80, 1300, 2, 1.2);
        } else if (u < 2.3) {
          const e = K.idlePose(t, base, 3, 1.6);
          p = { ...e, lean: 0.26, hipY: 48, handL: { x: 20, y: -108, abs: true }, handR: { x: 56, y: -100, abs: true }, breath: Math.sin(t * 14) * 0.03, footL: { x: -20, y: 0 }, footR: { x: 46, y: 0 } };
        } else if (u < 2.6) {
          const k = sstep(2.3, 2.42, u);
          const e = K.idlePose(t, base, 3, 1);
          p = { ...e, lean: 0.12 + 0.12 * k, hipY: 20 + 10 * k, handR: { x: 92, y: -250, abs: true }, fingR: 5, handL: { x: -8, y: 150 } };
        } else p = K.gaitPose(K.WALK, K.WALK.freq * (u - 2.6), base, t, { lean: 0.1 });
        P.rafi = p!;
        // E1: woman with folder walks the other way, gets startled
        {
          const b1 = { y: 1262, s: 1.05, yaw: 0.45, facing: -1 as const };
          const v1 = K.gaitSpeed(K.WALK, 1.05);
          let e1: Pose;
          if (u < 0.68) e1 = K.gaitPose(K.WALK, K.WALK.freq * u, { ...b1, x: 1250 - v1 * u }, t, {});
          else if (u < 1.5) {
            const k = sstep(0.68, 0.8, u);
            const idle = K.idlePose(t, { ...b1, x: 1250 - v1 * 0.68 + 20 * k }, 5, 1.4);
            e1 = { ...idle, lean: -0.22 * k, handL: { x: lerp(-6, 60, k), y: lerp(160, -30, k) }, handR: { x: lerp(8, 50, k), y: lerp(160, -10, k) }, fingL: 5, fingR: 5, headNod: -6 * k, hipY: 10 + 12 * k };
          } else e1 = K.idlePose(t, { ...b1, x: 1250 - v1 * 0.68 + 20, facing: 1 }, 5, 1.2);
          P.e1 = e1;
        }
        // E2: tea man
        {
          const b2 = { x: 1950, y: 1270, s: 1.1, yaw: 0.5, facing: -1 as const };
          let e2: Pose;
          if (u < 1.58) {
            e2 = K.idlePose(t, b2, 7, 1);
            const sip = (Math.sin(t * 1.1) + 1) / 2;
            e2.handR = { x: 36, y: lerp(70, -72, sip) };
          } else if (u < 1.95) { e2 = K.jumpPose((u - 1.58) / 0.37, { ...b2, x: b2.x + 38 * sstep(1.58, 1.9, u) }, 26, { handL: { x: 60, y: -40 }, handR: { x: 70, y: -60 }, fingL: 5, fingR: 5, lean: -0.2 }); }
          else {
            e2 = K.idlePose(t, { ...b2, x: b2.x + 38 }, 7, 1.3);
            e2.handR = { x: 44 + Math.sin(t * 14) * 10, y: -50 }; e2.fingR = 0; e2.lean = 0.08; e2.headNod = 4;
          }
          P.e2 = e2;
        }
        const camX = P.rafi.x + 260;
        ct.x = camX; ct.y = 960; ct.z = 0.92; ct.rate = u < 2.15 ? 7 : 5;
        this.extras.speed = (u > 0.15 && u < 0.78) || (u > 1.52 && u < 1.95) ? 1 : 0;
        if (u > 1.55 && u < 1.8) this.dust(P.rafi.x - 20, 1300, 3, 1.2);
        if (u < 2.1 && u < jS && Math.abs(u - 0.4) < 0.01) { /* noop */ }
        break;
      }
      /* ═════ 3 WASHROOM ═════ */
      case "wash": {
        lightX = 540; shLen = 0.4;
        const base = { x: 100, y: 1300, s: 1.2, yaw: 0.35, facing: 1 as 1 | -1 };
        let p: Pose;
        const flyY = (q: Pose) => K.flyTarget(q.hipX, q.hipY, q.yaw);
        if (u < 0.12) { base.x = 100 + RUN_V * u; p = K.gaitPose(K.RUN, K.RUN.freq * u, base, t); }
        else if (u < 0.37) {
          const tau = u - 0.12; base.x = 100 + RUN_V * 0.12 + RUN_V * (tau - (tau * tau) / 0.5);
          p = K.mkPoseFrom(base, { hipY: 44, lean: -0.24, footL: { x: 40, y: 0 }, footR: { x: 100, y: 0 }, toeL: 0.3, toeR: 0.35, handL: { x: -50, y: 70 }, handR: { x: 56, y: 80 }, fingL: 5, fingR: 5 });
          if (Math.floor(t * 24) % 2 === 0) this.dust(base.x + 80, 1300, 2, 1);
        } else if (u < 1.05) {
          base.x = 352;
          const kk = (q: number) => sstep(0.52, 0.66, q);
          if (u < 0.52) {
            p = K.jumpPose((u - 0.37) / 0.15, { ...base, facing: u < 0.45 ? 1 : -1 }, 36);
          } else if (u < 0.78) {
            base.facing = -1;
            const ext = sstep(0.66, 0.74, u);
            const cham = kk(u);
            p = K.mkPoseFrom(base, { hipX: 60 * cham, hipY: 24, lean: -0.15 * cham, footL: { x: -16, y: 0 }, footR: { x: lerp(60, 185, ext), y: lerp(-92, -70, ext) * cham, }, toeR: 0.2, handL: { x: -40, y: 90 }, handR: { x: 60, y: 60 }, fingL: 0, fingR: 0 });
          } else {
            base.facing = u < 1.0 ? -1 : 1;
            const k = sstep(0.78, 0.9, u);
            p = K.mkPoseFrom(base, { hipX: 60 * (1 - k), hipY: 24, lean: -0.1 * (1 - k), footL: { x: -16, y: 0 }, footR: { x: lerp(185, 36, k), y: lerp(-70, 0, k) }, handL: { x: -20, y: 130 }, handR: { x: 20, y: 130 } });
          }
        } else if (u < 1.67) {
          base.x = 352 + SHUF_V * (u - 1.05);
          p = K.gaitPose(SHUF, SHUF.freq * (u - 1.05), base, t, { lean: 0.14 });
          const tug = Math.abs(Math.sin(u * 16)) * 14;
          p.handL = { x: p.hipX - 46, y: -226 + p.hipY + 2 - tug, abs: true }; p.handR = { x: p.hipX + 50, y: -226 + p.hipY + 2 - tug, abs: true };
        } else {
          base.x = 540;
          p = K.idlePose(t, base, 2, 1.5);
          p.hipY = 30; p.lean = 0.28;
          const pullK = sstep(1.95, 2.25, u);
          const tr = u > 2.25 ? Math.sin(t * 40) * 1.6 : 0;
          p.hipX += tr;
          p.handR = flyY(p); p.handR.y -= pullK * 34 * (u < 2.25 ? 1 : 0.4); p.fingR = 0;
          p.handL = { x: p.hipX - 46, y: -226 + p.hipY + 4, abs: true };
          R.zip = u < 1.95 ? 0 : u < 2.25 ? 0.55 * sstep(1.95, 2.22, u) : 0.55;
          this.extras.zipInset = u > 1.9 ? 1 : 0; this.extras.zipPos = R.zip; this.extras.zipTug = u > 1.95 && u < 2.25 ? 1 : u >= 2.25 ? 0.2 : 0;
        }
        if (u < 1.67) R.zip = 0;
        P.rafi = p;
        const zoomK = sstep(2.25, 3.2, u);
        ct.x = lerp(540, 540, zoomK); ct.y = lerp(960, 900, zoomK); ct.z = lerp(1.0, 1.32, zoomK); ct.rate = 8;
        break;
      }
      /* ═════ 4 STUCK ═════ */
      case "stuck": {
        lightX = 540; shLen = 0.4;
        const t1 = pulse(u, 1.0, 1.7), t2 = pulse(u, 2.3, 3.4), t3 = u > 3.9 ? Math.min(1, (u - 3.9) / 0.4) * (u < 5.9 ? 1 : 0) : 0;
        const k = Math.max(t1 * 0.55, t2 * 0.85, t3);
        const p = K.idlePose(t, { x: 540, yaw: 0.3 }, 2, 1);
        const spread = 36 * k;
        p.footL = { x: -34 - spread, y: 0 }; p.footR = { x: 36 + spread, y: 0 };
        p.hipY = 24 + 38 * k; p.lean = 0.28 + 0.1 * k + Math.sin(u * 26) * 0.03 * k;
        p.hipX += Math.sin(t * 38) * 3 * k;
        const pullPhase = Math.abs(Math.sin(u * 7.2));
        p.handR = K.flyTarget(p.hipX, p.hipY, p.yaw); p.handR.y -= 28 * k * pullPhase; p.fingR = 0;
        p.handL = (t2 > 0.1 || t3 > 0.1) ? { ...K.flyTarget(p.hipX - 14, p.hipY, p.yaw), y: K.flyTarget(p.hipX, p.hipY, p.yaw).y - 8 - 22 * k * pullPhase } : { x: p.hipX - 46, y: -226 + p.hipY + 4, abs: true };
        if (u < 0.45) { p.lean = 0.22; p.hipY = 30; p.handR = K.flyTarget(p.hipX, p.hipY, p.yaw); p.handL = { x: p.hipX - 46, y: -226 + p.hipY + 4, abs: true }; }
        p.headNod = 8 * sstep(0.4, 0.8, u);
        P.rafi = p;
        R.zip = 0.55 + 0.03 * k * pullPhase;
        this.extras.zipInset = u > 0.9 && u < 5.3 ? 1 : 0; this.extras.zipPos = R.zip; this.extras.zipTug = k * pullPhase;
        const zk = sstep(4.2, 5.9, u);
        ct.x = lerp(560, 560, zk); ct.y = lerp(930, 770, zk); ct.z = lerp(1.35, 2.35, zk); ct.rate = 5;
        if (u < 0.2) { ct.x = 560; ct.y = 930; ct.z = 1.35; }
        break;
      }
      /* ═════ 5 KNOCK ═════ */
      case "knock": {
        if (u < 1.15) {
          shot = "knockA";
          const jk = u / 0.5;
          const base = { x: 540, y: 1300, s: 1.2, yaw: 0.35, facing: (u < 0.26 ? 1 : -1) as 1 | -1 };
          const p = u < 0.5 ? K.jumpPose(jk, base, 46, { handL: { x: 30, y: 60 }, handR: { x: 40, y: 70 }, fingL: 5, fingR: 5 }) : K.idlePose(t, base, 2, 1.8);
          if (u >= 0.5) { p.lean = 0.12; p.hipY = 26; p.handL = { x: 36, y: 70 }; p.handR = { x: 26, y: 78 }; p.fingL = 5; p.fingR = 5; p.hipX += Math.sin(t * 30) * 1.5; }
          P.rafi = p; R.zip = 0.55;
          ct.x = 430; ct.y = 930; ct.z = 1.15; ct.rate = 8;
        } else if (u < 3.4) {
          shot = "knockB";
          set = "corr"; lightX = -2500; shLen = 0.7;
          const base = { x: 2285, y: 1295, s: 1.2, yaw: 0.5, facing: 1 as 1 | -1 };
          const p = K.idlePose(t, base, 4, 1.3);
          const ut = u - 1.15;
          p.footR = { x: 36, y: -16 * Math.max(0, Math.sin(ut * 19)) };
          if (u < 1.95) {
            const w = sstep(1.3, 1.6, u) - sstep(1.8, 1.95, u);
            p.handL = { x: lerp(-6, 26, w), y: lerp(160, 14, w) }; p.headNod = 14 * w; p.headTilt = 0.1 * w; p.handR = { x: 58, y: -196, abs: true };
            p.lean = 0.05;
          } else {
            const kn = u < 2.35 ? Math.sin((u - 1.95) * 34) : 0;
            p.handR = { x: 112 - 14 * Math.max(0, kn), y: -248, abs: true };
            p.lean = 0.14; p.handL = { x: lerp(-6, 54, sstep(2.4, 2.7, u)), y: lerp(160, 70, sstep(2.4, 2.7, u)) }; p.fingL = u > 2.7 ? 5 : 0;
            p.headTilt = 0.08 * Math.sin(u * 5);
          }
          P.knocker = p;
          ct.x = 2430; ct.y = 940; ct.z = 1.22; ct.rate = 8;
        } else {
          shot = "knockC";
          const base = { x: 540, y: 1300, s: 1.2, yaw: 0.35, facing: -1 as 1 | -1 };
          const p = K.idlePose(t, base, 2, 1.6);
          p.lean = 0.14; p.hipY = 28;
          p.hipX += Math.sin(t * 34) * 1.8;
          const wait = sstep(3.8, 4.0, u) - sstep(5.0, 5.2, u);
          const fist = sstep(5.3, 5.6, u);
          p.handR = fist > 0 ? { x: lerp(50, 40, fist), y: lerp(10, -40, fist) } : { x: 54, y: lerp(70, -10, wait) };
          p.fingR = fist > 0.4 ? 0 : wait > 0.4 ? 5 : 0;
          p.handL = { x: p.hipX - 46, y: -226 + p.hipY + 6, abs: true };
          p.footL = { x: -34, y: 0 }; p.footR = { x: 36, y: 0 };
          P.rafi = p; R.zip = 0.55;
          const zk = sstep(3.4, 7.3, u);
          ct.x = lerp(420, 440, zk); ct.y = lerp(930, 880, zk); ct.z = lerp(1.2, 1.65, zk); ct.rate = 8;
        }
        break;
      }
      /* ═════ 6 SILENCE → SCREAM → MUKTI ═════ */
      case "silence": {
        lightX = 540; shLen = 0.4;
        const base = { x: 540, y: 1300, s: 1.2, yaw: 0.3, facing: 1 as 1 | -1 };
        let p = K.idlePose(t, base, 2, 0.6);
        p.breath = Math.sin(t * 1.6) * 0.016;
        const fly = (q: Pose) => K.flyTarget(q.hipX, q.hipY, q.yaw);
        const grip = (q: Pose, up = 0) => { q.handR = fly(q); q.handR.y -= up; q.handL = { ...fly(q), x: fly(q).x - 14, y: fly(q).y - 8 - up }; };
        if (u < 1.9) {
          p.hipY = 28; p.lean = 0.2 + sstep(0, 1.8, u) * 0.04; grip(p);
          p.headTilt = -0.12 * sstep(0.2, 1.0, u); p.headNod = -4 * sstep(0.2, 1, u);
        } else if (u < 3.4) {
          const q = sstep(1.9, 2.5, u);
          p.footL = { x: -34 - 44 * q, y: 0 }; p.footR = { x: 36 + 44 * q, y: 0 };
          p.hipY = 28 + 36 * q; p.lean = 0.24 + 0.14 * q + Math.sin(u * 30) * 0.02 * q;
          grip(p, 26 * q * (0.5 + 0.5 * Math.sin(u * 9)));
          p.hipX += Math.sin(t * 40) * 2.4 * q;
          if (u > 2.9) { // squeak shiver + inhale
            const sq = sstep(2.9, 3.0, u);
            p.hipX += Math.sin(t * 70) * 3 * sq; p.headTilt = -0.2 * sstep(3.1, 3.4, u);
            p.breath = 0.03 * sstep(3.1, 3.4, u);
          }
          R.zip = 0.55 + 0.02 * Math.sin(u * 9);
        } else if (u < 5.0) {
          const q = sstep(3.4, 3.55, u);
          const rec = sstep(3.4, 4.9, u);
          p.footL = { x: -86 - 10 * q, y: 0 }; p.footR = { x: 92 + 8 * q, y: 0 };
          p.hipY = 46 - 20 * rec; p.lean = lerp(0.38, -0.22, q) + Math.sin(t * 42) * 0.02;
          p.handL = { x: -130 + Math.sin(t * 30) * 5, y: -50 + 70 * rec }; p.handR = { x: 140 + Math.sin(t * 31) * 5, y: -40 + 70 * rec };
          p.fingL = 5; p.fingR = 5; p.headTilt = -0.28 + 0.1 * rec; p.headNod = -10; p.hipX = Math.sin(t * 38) * 3;
          p.breath = 0.03;
          R.zip = 1;
        } else if (u < 5.45) {
          const q = sstep(5.0, 5.4, u);
          p.hipY = lerp(30, 78, q); p.lean = lerp(0.1, 0.62, q); p.footL = { x: -40, y: 0 }; p.footR = { x: 40, y: 0 };
          p.handL = { x: 14, y: -112, abs: true }; p.handR = { x: 52, y: -106, abs: true };
          p.breath = Math.sin(t * 16) * 0.03; p.headNod = 14 * q; R.zip = 1;
        } else {
          const q = sstep(5.45, 6.4, u);
          p.hipY = lerp(78, 14, q); p.lean = lerp(0.62, -0.06, q); p.footL = { x: -36, y: 0 }; p.footR = { x: 36, y: 0 };
          const hk = sstep(5.9, 6.3, u);
          p.handL = { x: lerp(14, -8, q), y: lerp(-112, 160, q) , abs: q < 0.5 }; if (q >= 0.5) p.handL = { x: -8, y: 160 };
          p.handR = q < 0.5 ? { x: 52, y: -106, abs: true } : { x: lerp(40, -26, hk), y: lerp(120, 56, hk) };
          p.headTilt = -0.1 * q; p.breath = Math.sin(t * 3) * 0.02; R.zip = 1;
          p.headNod = lerp(14, -4, q);
        }
        P.rafi = p;
        const zoom = lerp(1.25, 1.95, sstep(0, 3.3, u));
        const pun = u > 3.4 && u < 5 ? 0.22 : 0;
        ct.x = 560; ct.y = lerp(940, 800, sstep(0, 3.3, u)); ct.z = zoom + pun; ct.rate = u > 3.3 ? 18 : 3;
        if (u > 5.0) { ct.z = lerp(1.9, 1.5, sstep(5, 6.4, u)); ct.y = lerp(800, 880, sstep(5, 6.4, u)); ct.rate = 4; }
        if (u > 3.6 && u < 5.0 && Math.floor(t * 24) % 3 === 0) this.dust(P.rafi.x, 1300, 2, 1.5);
        if (u > 5.5) for (let i = 0; i < 1; i++) if (this.rnd01() < 0.45) this.emit({ x: 420 + Math.random() * 300, y: 520 + Math.random() * 500, vx: 0, vy: -20, life: 0, max: 1.1, kind: "glint", size: 14 + Math.random() * 16, col: "#fff3b0", g: 0 });
        break;
      }
      /* ═════ 7 STRUT ═════ */
      case "walk": {
        set = "corr"; lightX = 3600; shLen = 0.9;
        const hs = { x: 2535, y: 1310, s: 1.25, yaw: 0.4, facing: 1 as 1 | -1 };
        const gu = u - 0.9;
        let p: Pose;
        if (u < 0.9) {
          p = K.idlePose(t, hs, 3, 0.8);
          const hk = sstep(0.1, 0.5, u) - sstep(0.7, 0.9, u);
          p.handR = { x: lerp(8, 36, hk), y: lerp(160, -62, hk) }; p.fingR = hk > 0.5 ? 2 : 0; p.headTilt = -0.1 * hk; p.lean = -0.03;
          R.sunglasses = sstep(0.35, 0.75, u);
        } else {
          hs.x = 2535 + SLOW_V * gu;
          p = K.gaitPose(K.SLOWMO, K.SLOWMO.freq * gu, hs, t, { headTilt: -0.06 });
          R.sunglasses = 1;
        }
        P.rafi = p;
        // knocker: hopping, then dashes into the washroom
        {
          const kb = { x: 2250, y: 1290, s: 1.2, yaw: 0.5, facing: 1 as 1 | -1 };
          let kp: Pose;
          if (u < 1.95) {
            kp = K.idlePose(t, kb, 6, 1);
            const hop = Math.abs(Math.sin(t * 9));
            kp.footL = { x: -8, y: -10 * hop }; kp.footR = { x: 10, y: -10 * hop }; kp.hipY = 40 - 12 * hop; kp.lean = 0.1;
            kp.handL = { x: 30, y: 90 }; kp.handR = { x: 20, y: 96 }; kp.fingL = 0; kp.fingR = 0; kp.headTilt = Math.sin(t * 9) * 0.05;
            if (u > 1.2) { kp.headNod = -10; kp.footL.y = 0; kp.footR.y = 0; kp.hipY = 14; kp.handL = { x: 30, y: 10 }; kp.handR = { x: 50, y: -8 }; kp.fingL = 5; kp.fingR = 5; kp.lean = -0.14; }
          } else if (u < 2.35) {
            const ru = u - 1.95; kb.x = 2250 + RUN_V * ru;
            kp = K.gaitPose(K.RUN, K.RUN.freq * ru, kb, t);
            if (kb.x > 2440) kp.alpha = clamp(1 - (kb.x - 2440) / 70, 0, 1);
            if (kb.x > 2510) kp.visible = false;
          } else kp = K.idlePose(t, kb, 6, 1), kp.visible = false;
          P.knocker = kp;
        }
        // onlookers
        {
          const e3 = K.idlePose(t, { x: 3050, y: 1280, s: 1.1, yaw: 0.45, facing: -1 }, 8, 1.2);
          const gp = sstep(1.5, 1.7, u);
          if (this.e3Folder) { e3.handL = { x: lerp(40, 30, gp), y: lerp(72, 70, gp) }; }
          else { e3.handL = { x: 36, y: -80 }; e3.fingL = 5; e3.headNod = -6; }
          e3.handR = u > 1.5 ? { x: 30, y: -80 } : { x: 8, y: 160 }; e3.fingR = u > 1.5 ? 5 : 0; e3.lean = u > 1.5 ? -0.12 : 0;
          P.e3 = e3;
          const e4 = K.idlePose(t, { x: 3225, y: 1275, s: 1.1, yaw: 0.45, facing: -1 }, 9, 1);
          const ph = sstep(2.8, 3.2, u);
          e4.handR = { x: 40, y: lerp(-70, 110, ph) }; e4.fingR = 0; e4.headNod = lerp(8, -3, ph); e4.hipX += lerp(0, 0, ph);
          P.e4 = e4;
        }
        ct.x = P.rafi.x + 150; ct.y = 1000; ct.z = 1.15; ct.rate = 4;
        if (u < 0.2) { ct.x = 2600; }
        break;
      }
      /* ═════ 8 INTERVIEW ═════ */
      case "office": {
        set = "office"; lightX = -3000; shLen = 0.9;
        const rb = { x: 230, y: 1300, s: 1.2, yaw: 0.55, facing: 1 as 1 | -1 };
        const ib = { x: 850, y: 1300, s: 1.2, yaw: 0.55, facing: -1 as 1 | -1 };
        R.sunglasses = 1;
        const rp = K.sitPose(t, rb, 1);
        rp.lean = -0.04;
        const sir = sstep(4.4, 4.7, u) - sstep(5.2, 5.5, u);
        const one = sstep(5.3, 5.6, u) - sstep(6.1, 6.4, u);
        const chest = sstep(6.4, 6.7, u) - sstep(7.2, 7.5, u);
        const salute = sstep(7.5, 7.95, u);
        rp.handL = { x: 60, y: 120 };
        let hr = { x: 84, y: 120 };
        let fr = 0;
        if (sir > 0) { hr = { x: lerp(hr.x, 74, sir), y: lerp(hr.y, -6, sir) }; fr = sir > 0.4 ? 5 : 0; }
        if (one > 0) { hr = { x: lerp(84, 52, one), y: lerp(120, -50, one) }; fr = one > 0.4 ? 1 : 0; }
        if (chest > 0) { hr = { x: lerp(84, -4, chest), y: lerp(120, 44, chest) }; fr = chest > 0.4 ? 5 : 0; }
        if (salute > 0) { hr = { x: lerp(hr.x, 48, salute), y: lerp(hr.y, -142, salute) }; fr = salute > 0.4 ? 4 : fr; rp.headTilt = -0.05 * salute; rp.lean = -0.1 * salute; }
        rp.handR = hr; rp.fingR = fr;
        rp.handL = { x: 70, y: 112 }; rp.hipX += 0;
        if (u > 3.2 && u < 4.4) rp.headTilt = 0.04 * Math.sin(u * 1.5);
        P.rafi = rp;

        const ip = K.sitPose(t, ib, 4, { yaw: 0.55 });
        const read = 1 - sstep(0.9, 1.3, u);
        ip.headNod = 18 * read; ip.lean = 0.12 * read + 0.06;
        ip.handL = { x: 60, y: 120 }; ip.handR = { x: 90, y: 118 + 4 * Math.sin(t * 6) * read };
        ip.fingR = 0;
        if (u > 1.7 && u < 2.7) { const g = sstep(1.7, 1.9, u) - sstep(2.5, 2.7, u); ip.handR = { x: lerp(90, 102, g), y: lerp(118, 40, g) }; ip.fingR = g > 0.4 ? 5 : 0; }
        if (u > 3.5 && u < 4.4) { const g = sstep(3.5, 3.75, u) - sstep(4.2, 4.4, u); ip.handR = { x: lerp(90, 52, g), y: lerp(118, -92, g) }; ip.fingR = g > 0.4 ? 2 : 0; }
        if (u > 5.7) ip.lean = 0.02 - 0.1 * sstep(5.8, 6.1, u) + 0.12 * sstep(7.5, 8.2, u);
        if (u > 8.3 && u < 9.2) { // stamp: raise, then slam
          const up = sstep(8.3, 8.8, u), down = sstep(8.95, 9.1, u);
          const hx = 96 - 24 * down;
          ip.handR = { x: lerp(90, hx, up), y: lerp(118, -70, up) + down * 188 }; ip.fingR = 0; ip.lean = 0.1 - 0.05 * up + 0.1 * down;
        } else if (u >= 9.2) { ip.handR = { x: 72, y: 130 }; ip.lean = 0.14 - 0.1 * sstep(9.2, 9.8, u); ip.headNod = -3; }
        if (u > 7.7 && u < 8.4) ip.headNod = 5 * Math.sin((u - 7.7) * 12);
        P.interviewer = ip;
        this.stampPose = u > 8.3 && u < 9.5 ? 1 : 0;
        // camera
        if (u < 1.0) { ct.x = 540; ct.y = 960; ct.z = 1.0; ct.rate = 8; shot = "o1"; }
        else if (u < 2.9) { ct.x = 790; ct.y = 940; ct.z = 1.5; ct.rate = 8; shot = "o2"; }
        else if (u < 5.7) { ct.x = 300 + (u - 2.9) * 6; ct.y = 930; ct.z = lerp(1.45, 1.95, sstep(2.9, 5.7, u)); ct.rate = 20; shot = "o3"; }
        else if (u < 6.6) { ct.x = 790; ct.y = 940; ct.z = 1.6; ct.rate = 8; shot = "o4"; }
        else if (u < 8.2) { ct.x = 310; ct.y = 930; ct.z = 1.85; ct.rate = 10; shot = "o5"; }
        else if (u < 9.0) { ct.x = 790; ct.y = 940; ct.z = 1.65; ct.rate = 8; shot = "o6"; }
        else { ct.x = 540; ct.y = 990; ct.z = 1.12; ct.rate = 5; shot = "o7"; }
        break;
      }
    }
    this.setKind = set; this.lightX = lightX; this.shLen = shLen;
    const lastShot = this.shot;
    this.shot = shot;
    this.cam.shake = Math.max(0, this.cam.shake);
    if (shot !== lastShot) {
      this.cam.x = ct.x; this.cam.y = ct.y; this.cam.z = ct.z;
      if (shot === "hook") this.cam.z = ct.z;
    } else {
      const a = 1 - Math.exp(-ct.rate * dt);
      this.cam.x += (ct.x - this.cam.x) * a; this.cam.y += (ct.y - this.cam.y) * a; this.cam.z += (ct.z - this.cam.z) * a;
    }
    // idle everyone else is invisible; extras idle when needed
    for (const k of Object.keys(CFG)) if (!P[k]) { /* not in shot */ }
    // door/knocker state mirrors for corridor-knock shot
    if (sc.id === "knock" && shot === "knockB") S.door.th = Math.min(S.door.th, 0);
  }
  stampPose = 0;
  setKind: "wash" | "corr" | "office" = "wash";
  lightX = 540;
  shLen = 0.4;
  private rnd01() { return Math.random(); }

  /* ─────────── render ─────────── */
  render(ctx: Ctx) {
    const S = this.S;
    const cam = this.cam;
    S.camX = cam.x; S.camY = cam.y; S.zoom = cam.z;
    ctx.save();
    ctx.fillStyle = "#101018"; ctx.fillRect(0, 0, W, H);
    const sh = cam.shake;
    const shx = sh > 0.2 ? Math.sin(this.t * 91) * sh : 0;
    const shy = sh > 0.2 ? Math.cos(this.t * 77) * sh : 0;
    ctx.translate(W / 2, H / 2);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x + shx, -cam.y + shy);
    const set = this.setKind;
    if (set === "wash") drawWashroom(ctx, S);
    else if (set === "corr") drawCorridor(ctx, S);
    else { drawOffice(ctx, S); drawOfficeChairs(ctx); }

    const env = { lightX: this.lightX, shadowLen: this.shLen, time: this.frozen ? this.fz + this.t : this.t };
    const order = Object.keys(this.P).filter((k) => this.P[k].visible).sort((a, b) => this.P[a].y - this.P[b].y);
    for (const k of order) {
      const p = this.P[k];
      drawChar(ctx, this.C[k], p, env);
    }
    this.drawProps(ctx);
    if (set === "office") drawOfficeDesk(ctx, S);
    this.drawParticles(ctx);
    if (set === "wash") drawWashroomFG(ctx, S);
    if (set === "corr") drawCorridorFG(ctx, S);
    ctx.restore();

    this.drawOverlay(ctx);
  }

  private handW(k: string, side: "L" | "R") {
    const p = this.P[k]; const cfg = CFG[k];
    const r = solveRig(p, cfg);
    const h = side === "L" ? r.hL : r.hR;
    return { x: p.x + h.x * p.facing * p.s, y: p.y + h.y * p.s };
  }

  private drawProps(ctx: Ctx) {
    // tea cup in E2's hand, folders, phone, wristwatch, stamp
    if (this.P.e2?.visible && this.cupHeld) {
      const h = this.handW("e2", "R");
      this.cup(ctx, h.x, h.y - 16, 1);
    }
    if (this.P.e1?.visible) {
      const h = this.handW("e1", "L");
      this.folder(ctx, h.x, h.y, "#e0b24a", 1);
    }
    if (this.P.e3?.visible && this.e3Folder) {
      const h = this.handW("e3", "L");
      this.folder(ctx, h.x, h.y, "#4aa0e0", 1);
    }
    if (this.P.e4?.visible) {
      const h = this.handW("e4", "R");
      ctx.save(); ctx.translate(h.x, h.y - 14); ctx.rotate(-0.2 * this.P.e4.facing);
      ctx.fillStyle = "#222"; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-12, -26, 24, 46, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = Math.sin(this.t * 3) > 0 ? "#6fd0ff" : "#3a7aa8"; ctx.fillRect(-8, -21, 16, 34);
      ctx.restore();
    }
    if (this.P.knocker?.visible) {
      const h = this.handW("knocker", "L");
      ctx.fillStyle = "#222"; ctx.strokeStyle = "#f2c94c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.x - 12 * this.P.knocker.facing, h.y + 16, 14, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(h.x - 12 * this.P.knocker.facing, h.y + 16, 8, 0, TAU); ctx.fill();
    }
    if (this.P.interviewer?.visible && this.stampPose) {
      const h = this.handW("interviewer", "R");
      ctx.save(); ctx.translate(h.x, h.y + 10); ctx.strokeStyle = "#17141f"; ctx.lineWidth = 5;
      ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.roundRect(-18, -4, 36, 26, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#6b4a2f"; ctx.beginPath(); ctx.roundRect(-8, -36, 16, 34, 6); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  private cup(ctx: Ctx, x: number, y: number, s: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "#f4f4f4"; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-14, -20, 28, 30, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b86a3a"; ctx.beginPath(); ctx.ellipse(0, -19, 12, 3.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3;
    for (let k = 0; k < 2; k++) { const ph = (this.t * 0.9 + k * 0.5) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(-4 + k * 8, -24 - ph * 24); ctx.quadraticCurveTo(-8 + k * 8, -34 - ph * 24, -4 + k * 8, -42 - ph * 24); ctx.stroke(); }
    ctx.restore();
  }
  private folder(ctx: Ctx, x: number, y: number, col: string, s: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = col; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-8, -44, 56, 72, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.fillRect(2, -38, 40, 6);
    ctx.restore();
  }

  private drawParticles(ctx: Ctx) {
    for (const p of this.particles) {
      const k = p.life / p.max;
      ctx.save(); ctx.translate(p.x, p.y);
      switch (p.kind) {
        case "sweat": case "tear": case "tea":
          ctx.fillStyle = p.col; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.quadraticCurveTo(p.size * 0.9, 0, 0, p.size * 0.7); ctx.quadraticCurveTo(-p.size * 0.9, 0, 0, -p.size); ctx.fill(); ctx.stroke(); break;
        case "dust":
          ctx.globalAlpha = Math.max(0, 0.7 * (1 - k)); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(0, 0, p.size * (0.6 + k * 0.9), 0, TAU); ctx.fill(); break;
        case "spark": case "glint": {
          ctx.globalAlpha = Math.max(0, 1 - k); ctx.fillStyle = p.col; ctx.rotate(p.life * 3);
          const s = p.size * (p.kind === "glint" ? Math.sin(Math.PI * k) : 1 - k * 0.5);
          ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.28 : s; const a = (i * Math.PI) / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); break;
        }
        case "ring":
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, p.size + k * 34, (p.size + k * 34) * 0.28, 0, 0, TAU); ctx.stroke(); break;
        case "paper":
          ctx.rotate(p.rot || 0); ctx.scale(1, 0.4 + Math.abs(Math.sin(p.life * 6 + (p.rot || 0))) * 0.6);
          ctx.fillStyle = "#fff"; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 3; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.25); ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.25);
          ctx.fillStyle = "rgba(0,0,0,0.3)"; for (let i = 0; i < 4; i++) ctx.fillRect(-p.size / 2 + 5, -p.size / 2 + 8 + i * 8, p.size - 12, 3);
          break;
        case "cup":
          ctx.rotate(p.rot || 0); ctx.fillStyle = "#f4f4f4"; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-14, -20, 28, 30, 5); ctx.fill(); ctx.stroke(); break;
      }
      ctx.restore();
    }
  }

  /* ─────────── screen-space overlays ─────────── */
  private drawOverlay(ctx: Ctx) {
    const id = this.sceneId;
    const S = this.S;
    // grading
    let key = id as string;
    if (id === "knock" && this.shot === "knockB") key = "knockOut";
    const [col, a0] = MOOD[key] || ["#fff", 0];
    let col2 = col, a = a0;
    if (id === "silence") { const g = S.glow; col2 = g > 0.05 ? "#ffd27a" : col; a = lerp(a0, 0.2, g); }
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = a; ctx.fillStyle = col2; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    if (this.setKind === "wash") { ctx.globalAlpha = (1 - S.flicker) * 0.28; ctx.fillStyle = "#07151c"; ctx.fillRect(0, 0, W, H); }
    ctx.globalAlpha = 1;
    // vignette
    const g = ctx.createRadialGradient(W / 2, H / 2, 650, W / 2, H / 2, 1250);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(10,6,24,0.35)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // speed lines
    if (this.extras.speed) {
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.32)"; ctx.lineWidth = 6; ctx.lineCap = "round";
      for (let i = 0; i < 16; i++) {
        const y = 240 + ((i * 197 + Math.floor(this.t * 24) * 53) % 1400);
        const x = ((i * 331 + Math.floor(this.t * 24) * 211) % 1500) - 300;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 260 + (i % 4) * 60, y); ctx.stroke();
      }
      ctx.restore();
    }
    // zipper cutaway
    if (this.extras.zipInset) this.drawZipInset(ctx, 790, 400, 210);
    // swords
    const sw = this.t - this.extras.swords;
    if (sw >= 0 && sw < 1.8 && !this.frozen) this.drawSwords(ctx, 540, 380, sw);
    // pops
    for (const p of this.popups) {
      const q = (this.t - p.t0) / p.dur;
      if (q < 0 || q > 1) continue;
      const sc = q < 0.12 ? lerp(0.3, 1.25, q / 0.12) : q < 0.22 ? lerp(1.25, 1, (q - 0.12) / 0.1) : 1;
      ctx.save(); ctx.translate(p.x + Math.sin(this.t * 60) * (q < 0.5 ? 3 : 0), p.y); ctx.rotate(p.rot); ctx.scale(sc, sc); ctx.globalAlpha = q > 0.8 ? (1 - q) / 0.2 : 1;
      ctx.font = `900 ${p.size}px "Arial Black", Impact, sans-serif`; ctx.textAlign = "center"; ctx.lineJoin = "round";
      ctx.lineWidth = p.size * 0.18; ctx.strokeStyle = "#17141f"; ctx.strokeText(p.text, 0, 0);
      ctx.lineWidth = p.size * 0.07; ctx.strokeStyle = "#e5322d"; ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.col; ctx.fillText(p.text, 0, 0); ctx.restore();
    }
    this.popups = this.popups.filter((p) => this.t - p.t0 < p.dur + 0.1);
    this.drawSubtitle(ctx);
    // freeze frame treatment
    if (this.frozen) this.drawFreeze(ctx);
    if (this.flash > 0) { ctx.save(); ctx.globalAlpha = this.flash; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }

  private drawFreeze(ctx: Ctx) {
    const q = this.fz;
    ctx.save();
    ctx.fillStyle = "rgba(10,6,30,0.38)"; ctx.fillRect(0, 0, W, H);
    // pulsing radial burst
    ctx.translate(W / 2, 520);
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 18; i++) { ctx.rotate(TAU / 18); ctx.fillStyle = i % 2 ? "#ffe14a" : "#ff7a3d"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1200, -40 - Math.sin(q * 3) * 10); ctx.lineTo(1200, 40 + Math.sin(q * 3) * 10); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const sc = q < 0.25 ? lerp(0.2, 1.15, q / 0.25) : q < 0.4 ? lerp(1.15, 1, (q - 0.25) / 0.15) : 1 + Math.sin(q * 4) * 0.012;
    ctx.save(); ctx.translate(W / 2, 560); ctx.scale(sc, sc); ctx.rotate(-0.04);
    ctx.textAlign = "center"; ctx.lineJoin = "round";
    const lines = ["কষ্ট একদিকে,", "চেইন আর একদিকে।"];
    lines.forEach((tx, i) => {
      ctx.font = '900 100px "Noto Sans Bengali", sans-serif';
      ctx.lineWidth = 22; ctx.strokeStyle = "#17141f"; ctx.strokeText(tx, 0, i * 130);
      ctx.lineWidth = 8; ctx.strokeStyle = "#e5322d"; ctx.strokeText(tx, 0, i * 130);
      ctx.fillStyle = i ? "#ffe14a" : "#ffffff"; ctx.fillText(tx, 0, i * 130);
    });
    ctx.restore();
    // sparkles
    for (let i = 0; i < 12; i++) {
      const x = (i * 197 + 80) % W, y = 200 + ((i * 331) % 1100);
      const s = (Math.sin(q * 4 + i * 1.7) + 1) / 2 * 26;
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = "#fff6b0"; ctx.beginPath();
      for (let k = 0; k < 8; k++) { const r = k % 2 ? s * 0.25 : s; const a = (k * Math.PI) / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }

  private drawSwords(ctx: Ctx, x: number, y: number, q: number) {
    const sc = q < 0.2 ? lerp(0.2, 1.2, q / 0.2) : q < 0.35 ? lerp(1.2, 1, (q - 0.2) / 0.15) : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = q > 1.4 ? (1.8 - q) / 0.4 : 1;
    ctx.fillStyle = "rgba(255,255,255,0.88)"; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 150, 0, TAU); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.save(); ctx.rotate(s * 0.75 + Math.sin(q * 30) * 0.03);
      ctx.fillStyle = "#d9e2ee"; ctx.beginPath(); ctx.moveTo(-14, 90); ctx.lineTo(-14, -90); ctx.lineTo(0, -122); ctx.lineTo(14, -90); ctx.lineTo(14, 90); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#b0bccd"; ctx.fillRect(0, -90, 14, 180);
      ctx.fillStyle = "#e0a030"; ctx.beginPath(); ctx.roundRect(-44, 88, 88, 18, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7b4a2a"; ctx.beginPath(); ctx.roundRect(-9, 104, 18, 42, 6); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#ffe14a"; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 22 : 54 + Math.sin(q * 25) * 6; const a = (i * Math.PI) / 8; ctx.lineTo(Math.cos(a) * r, -40 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  private drawZipInset(ctx: Ctx, cx: number, cy: number, r: number) {
    const { zipPos, zipTug } = this.extras;
    const t = this.t;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 10, 0, TAU); ctx.clip();
    const shk = zipTug > 0.05 ? Math.sin(t * 60) * 4 * zipTug : 0;
    ctx.translate(shk, 0);
    ctx.fillStyle = "#4d5268"; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#3d4156"; for (let i = -4; i < 5; i++) ctx.fillRect(-r, i * 56 + 10, r * 2, 6);
    // cloth bunching near slider
    const sy = lerp(r * 0.75, -r * 0.65, zipPos) - zipTug * 14;
    ctx.fillStyle = "#3a3e52"; ctx.beginPath(); ctx.moveTo(-70, sy - 30); ctx.quadraticCurveTo(-20, sy + 20, 70, sy - 40); ctx.quadraticCurveTo(0, sy - 10, -70, sy + 20); ctx.closePath(); ctx.fill();
    // zipper teeth
    for (let y = -r; y < r; y += 20) {
      const closed = y < sy;
      const gap = closed ? 2 : 18 + Math.max(0, (y - sy)) * 0.04;
      for (const s of [-1, 1]) {
        ctx.fillStyle = "#d9dde4"; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 3;
        const off = closed ? (s * ((y / 20) % 2 === 0 ? 4 : -4)) : 0;
        ctx.beginPath(); ctx.roundRect(s * gap - (s > 0 ? 0 : 20) + off, y, 20, 14, 4); ctx.fill(); ctx.stroke();
      }
    }
    // slider + tab
    ctx.fillStyle = "#e9edf2"; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(-30, sy - 22, 60, 44, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.roundRect(-14, sy + 18, 28, 66, 10); ctx.fill(); ctx.stroke();
    // thread snag
    ctx.strokeStyle = "#d33"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, sy - 20); ctx.quadraticCurveTo(50, sy - 50, 30 + Math.sin(t * 20) * 6, sy - 80); ctx.stroke();
    // pinching fingers
    const fy = sy + 50 - zipTug * 26;
    ctx.strokeStyle = "#17141f"; ctx.lineWidth = 36; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(150, fy + 60); ctx.lineTo(18, fy + 4); ctx.stroke();
    ctx.strokeStyle = "#c98a5b"; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(150, fy + 60); ctx.lineTo(18, fy + 4); ctx.stroke();
    ctx.strokeStyle = "#17141f"; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(150, fy + 110); ctx.lineTo(22, fy + 40); ctx.stroke();
    ctx.strokeStyle = "#c98a5b"; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(150, fy + 110); ctx.lineTo(22, fy + 40); ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 10; ctx.strokeStyle = "#17141f"; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = "#ffe14a"; ctx.beginPath(); ctx.arc(0, 0, r - 8, 0, TAU); ctx.stroke();
    if (zipPos > 0.4 && zipPos < 0.7 && this.sceneId === "stuck") {
      ctx.fillStyle = "#e5322d"; ctx.font = '900 54px "Arial Black", Impact, sans-serif'; ctx.textAlign = "center"; ctx.lineWidth = 10; ctx.strokeStyle = "#17141f";
      ctx.strokeText("STUCK!", 0, -r - 18); ctx.fillText("STUCK!", 0, -r - 18);
    }
    ctx.restore();
  }

  private drawSubtitle(ctx: Ctx) {
    let line: Line | null = null;
    const t = this.frozen ? FREEZE : this.t;
    for (const l of LINES) if (t >= l.t0 && t < l.t1 + 0.25) line = l;
    if (!line || this.frozen) return;
    type Seg = { s: string; hl: boolean };
    const words: Seg[][] = [[]];
    let hl = false, cur = "";
    const flush = () => { if (cur) { words[words.length - 1].push({ s: cur, hl }); cur = ""; } };
    const subtitleBn = ["জীবনে *ব্রেকআপও* দেখেছি,", "*বিলও* দেখেছি,", "*এক্সাম রেজাল্টও* দেখেছি...", "কিন্তু এই *এক সেকেন্ডের কষ্টের* কাছে সব *হার মানে*।", "ইন্টারভিউয়ের *৫ মিনিট* আগে...", "ওয়াশরুমে ঢুকে, *ঝটপট* প্যান্ট পরে *চেইন* টানি...", "চেইন *আটকে গেল*।", "টানছি... *আটকে*।", "আরো জোরে টানছি... *আরো বেশি আটকে*।", "ভাই, *আর কত টাইম*?", "*এক মিনিট*... একটা...", "...*যুদ্ধ* চলছে।", "...এক *মুহূর্তের নীরবতা*...", "এক *টান*...", "আআআহ!", "*মুক্তি*।", "তোমার *বিগেস্ট চ্যালেঞ্জ* কী?", "স্যার... *আজ সকালে* একটা ছিল। আমি *এখনো রিকভার* করছি।"];
    for (const ch of subtitleBn[LINES.indexOf(line)] ?? line.text) {
      if (ch === "*") { flush(); hl = !hl; } else if (ch === " ") { flush(); words.push([]); } else cur += ch;
    }
    flush();
    const size = line.style === "shout" ? 92 : 68;
    ctx.save();
    ctx.font = `900 ${size}px "Noto Sans Bengali", sans-serif`;
    ctx.textAlign = "left"; ctx.lineJoin = "round";
    const sp = ctx.measureText(" ").width;
    const ww = words.filter((w) => w.length).map((w) => ({ w, width: w.reduce((a, s) => a + ctx.measureText(s.s).width, 0) }));
    const rows: { items: typeof ww; width: number }[] = [{ items: [], width: 0 }];
    for (const it of ww) {
      const row = rows[rows.length - 1];
      if (row.width + it.width > 940 && row.items.length) rows.push({ items: [it], width: it.width });
      else { row.items.push(it); row.width += it.width + (row.items.length > 1 ? sp : 0); }
    }
    const q = clamp((t - line.t0) / 0.12, 0, 1);
    const lh = size * 1.15;
    const y0 = 1700 - ((rows.length - 1) * lh) / 2;
    ctx.translate(W / 2, y0); ctx.scale(lerp(0.9, 1, q), lerp(0.9, 1, q));
    ctx.globalAlpha = line.style === "caption" ? 0.95 : 1;
    rows.forEach((row, ri) => {
      let x = -row.width / 2;
      const y = ri * lh;
      row.items.forEach((it) => {
        for (const seg of it.w) {
          ctx.lineWidth = size * 0.2; ctx.strokeStyle = "#101018"; ctx.strokeText(seg.s, x, y);
          ctx.fillStyle = seg.hl ? "#ffd400" : "#ffffff"; ctx.fillText(seg.s, x, y);
          x += ctx.measureText(seg.s).width;
        }
        x += sp;
      });
    });
    ctx.restore();
  }
}
