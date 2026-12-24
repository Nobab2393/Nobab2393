import { Seg, evalTrack, loopDist, resolveTrack, WALK, ease } from "./anim";
import { Actor, DESIGNS, FACES, C, clamp, forceBlink, lerp, makeActor, updateActor, drawActor, drawShadow } from "./rig";
import { BG, Cam, FONT, H, W, drawBack, drawFront, drawSky } from "./world";
import { LipTrack, lipAt } from "./lip";
import type { StudioAudio } from "./audio";

export interface TrackDef { id: string; actor: Actor; segs: Seg[] }
export type Ev = [number, string, number?];
export interface RCtx { ctx: C; t: number; lt: number; canvas: HTMLCanvasElement; r: Renderer; scene: SceneDef; xOf: (id: string, t: number) => number }
export interface SceneDef {
  id: string; bg: BG; t0: number; t1: number; tracks: TrackDef[];
  cam: (t: number, xOf: (id: string, t: number) => number) => Cam;
  grow?: (t: number) => number; cold?: boolean; glitch?: (t: number) => number;
  world?: (c: RCtx) => void; overlay?: (c: RCtx) => void; sfx?: Ev[];
}
export interface VoiceDef { id: string; t: number; offset: number; dur: number; actor: string; text: string; gain: number; lowpass: number }
export interface Sub { t0: number; t1: number; text: string }
export interface Story {
  kind: "main" | "test"; duration: number; scenes: SceneDef[]; voices: VoiceDef[]; subs: Sub[];
  host?: TrackDef; musicPlan?: { riseStart: number; twist: number; sad: number; end: number };
}

export const VOICE_TEXT: Record<string, string> = {
  v1: "এক সেকেন্ডের জন্য কল্পনা করো — তুমি পুরো পৃথিবীর সব বাঁশ একাই কিনে নিলে!",
  v2: "তারপর সেই সব বাঁশ জোড়া দিয়ে তুমি এমন এক দানবীয় টাওয়ার বানালে — যেটা প্যারিসের আইফেল টাওয়ারের চেয়েও তিন গুণ লম্বা, আর দশ গুণ বেশি মোটা!",
  v3: "গোটা দুনিয়া হাঁ করে তাকিয়ে, তোমার এই বাঁশের কীর্তি দেখছে।",
  v4: "এখন একটু ঠান্ডা মাথায় ভাবো...",
  v5: "বিশ্ব কাঁপানো এই সুবিশাল, ধারালো বাঁশের টাওয়ারটা, যদি পুরোটা তোমার পেছন দিয়ে ঢুকিয়ে দেওয়া হয়...",
  v6: "তাহলে তুমি শরীরে যে পরিমাণ অসহ্য ব্যথা পাবে না...",
  v7: "ভাইরে ভাই, তার চেয়েও অনেক বেশি ব্যথা, তোমার ওই এক্স, তোমাকে একা ফেলে গিয়ে দিয়ে গেছে!",
  v8: "কথা সত্যি হলে, কমেন্টে ওরে মেনশন করো!",
  t1: "ভাই, পুরো দুনিয়ার সব বাঁশ, কিন্তু এখন তোমারই!",
  t2: "কী! আমি সত্যিই, সব বাঁশ কিনে ফেলেছি?",
};
export const MAIN_VOICES = ["v1", "v2", "v3", "v4", "v5", "v6", "v7", "v8"];
export const TEST_VOICES = ["t1", "t2"];

const SUB_CHUNKS: Record<string, string[]> = {
  v1: ["এক সেকেন্ডের জন্য কল্পনা করো,", "তুমি পুরো পৃথিবীর *সব বাঁশ*", "একাই *কিনে নিলে!*"],
  v2: ["তারপর সেই সব বাঁশ জোড়া দিয়ে", "তুমি এমন এক *দানবীয় টাওয়ার* বানালে,", "যেটা প্যারিসের আইফেল টাওয়ারের চেয়েও", "*তিন গুণ লম্বা*, আর *দশ গুণ বেশি মোটা!*"],
  v3: ["গোটা দুনিয়া *হাঁ করে* তাকিয়ে,", "তোমার এই *বাঁশের কীর্তি* দেখছে।"],
  v4: ["এখন একটু *ঠান্ডা মাথায়* ভাবো..."],
  v5: ["বিশ্ব কাঁপানো এই সুবিশাল,", "*ধারালো* বাঁশের টাওয়ারটা,", "যদি পুরোটা *তোমার পেছন দিয়ে*", "ঢুকিয়ে দেওয়া হয়..."],
  v6: ["তাহলে তুমি শরীরে যে পরিমাণ", "*অসহ্য ব্যথা* পাবে না..."],
  v7: ["ভাইরে ভাই, তার চেয়েও *অনেক বেশি ব্যথা*", "তোমার ওই *এক্স* তোমাকে একা ফেলে", "গিয়ে দিয়ে গেছে!"],
  v8: ["কথা সত্যি হলে,", "কমেন্টে *ওরে মেনশন করো!*"],
  t1: ["ভাই, পুরো দুনিয়ার *সব বাঁশ*,", "কিন্তু এখন *তোমারই!*"],
  t2: ["কী! আমি সত্যিই,", "*সব বাঁশ* কিনে ফেলেছি?"],
};

const K = (t: number, keys: [number, number][]): number => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (t <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], ease((t - keys[i][0]) / Math.max(0.001, keys[i + 1][0] - keys[i][0])));
  return keys[keys.length - 1][1];
};
const gy = (z: number) => -250 / z;

function carry(segs: Seg[]) {
  for (let i = 1; i < segs.length; i++) {
    const p = segs[i - 1], s = segs[i];
    s.face = s.face ?? p.face; s.prop = s.prop ?? p.prop; s.view = s.view ?? p.view; s.look = s.look ?? p.look;
  }
  return segs;
}
function track(id: string, design: string, x0: number, facing: 1 | -1, segs: Seg[]): TrackDef {
  const a = makeActor(id, DESIGNS[design], x0, 0, facing);
  return { id, actor: a, segs: resolveTrack(carry(segs), x0, facing) };
}

function subsFor(id: string, t: number, dur: number): Sub[] {
  const ch = SUB_CHUNKS[id]; const total = ch.reduce((s, c) => s + c.replace(/\*/g, "").length, 0);
  let acc = 0; const out: Sub[] = [];
  for (const c of ch) { const l = c.replace(/\*/g, "").length; out.push({ t0: t + (acc / total) * dur - 0.04, t1: t + ((acc + l) / total) * dur + 0.06, text: c }); acc += l; }
  return out;
}

function heartPath(ctx: C, s: number) {
  ctx.beginPath(); ctx.moveTo(0, 30 * s); ctx.bezierCurveTo(-70 * s, -10 * s, -40 * s, -62 * s, 0, -28 * s); ctx.bezierCurveTo(40 * s, -62 * s, 70 * s, -10 * s, 0, 30 * s); ctx.closePath();
}

// ───────────────────────── MAIN STORY (30-sec "বাঁশের থিওরি")
export function buildMain(lips: Record<string, LipTrack>): Story {
  const dur = (id: string) => lips[id].end - lips[id].start;
  const T: Record<string, number> = {};
  T.v1 = 0.35; T.v2 = T.v1 + dur("v1") + 0.25; T.v3 = T.v2 + dur("v2") + 0.12;
  const tw = T.v3 + dur("v3") + 0.2;
  T.v4 = tw + 0.45; T.v5 = T.v4 + dur("v4") + 0.5; T.v6 = T.v5 + dur("v5") + 0.75; T.v7 = T.v6 + dur("v6") + 0.1; T.v8 = T.v7 + dur("v7") + 0.55;
  const END = T.v8 + dur("v8") + 1.5;
  const u = (id: string, f: number) => T[id] + f * dur(id);
  const S2s = T.v2 - 0.12, S3s = tw, S4s = T.v6 - 0.28;

  // ── scene 1 : bamboo market (hook)
  const s1: SceneDef = {
    id: "s1", bg: "market", t0: 0, t1: S2s,
    tracks: [
      track("kaka", "kaka", 170, -1, [
        { t0: 0, t1: u("v1", 0.5), a: "idle", face: "normal" },
        { t0: u("v1", 0.5), t1: u("v1", 0.76), a: "pose", k: "gasp", face: "shocked" },
        { t0: u("v1", 0.76), t1: S2s, a: "cheer", face: "excited" },
      ]),
      track("rafi", "rafi", -330, 1, [
        { t0: 0, t1: u("v1", 0.3), a: "walk", style: "fast", x0: -330, x1: -70, face: "smug" },
        { t0: u("v1", 0.3), t1: u("v1", 0.52), a: "pose", k: "pointUp", face: "excited" },
        { t0: u("v1", 0.52), t1: u("v1", 0.74), a: "pose", k: "wide", face: "greedy" },
        { t0: u("v1", 0.74), t1: S2s, a: "greed", face: "greedy" },
      ]),
    ],
    cam: (t, xOf) => {
      const z = K(t, [[0, 0.7], [0.9, 1.0], [S2s, 1.14]]);
      return { x: clamp(xOf("rafi", t) + 110, -200, 50), y: gy(z), zoom: z, shake: t > 0.05 && t < 0.35 ? 6 : 0 };
    },
    sfx: [[0.04, "boom", 0.9], [0.04, "whoosh", 0.8], [u("v1", 0.74), "cash"], [u("v1", 0.82), "cash"], [u("v1", 0.8), "boing", 0.6]],
    world: ({ ctx, t, xOf }) => {
      const t0 = u("v1", 0.8);
      if (t < t0) return;
      const ox = xOf("rafi", t) + 40, oy = -170;
      for (let i = 0; i < 16; i++) {
        const tb = t0 + i * 0.05, tau = t - tb; if (tau < 0) continue;
        const vx = 70 + ((i * 53) % 150), vy = -380 + ((i * 37) % 120);
        const x = ox + vx * tau, y = oy + vy * tau + 450 * tau * tau;
        if (y > -4) continue;
        ctx.save(); ctx.translate(x, y); ctx.rotate(tau * (4 + (i % 4)));
        ctx.beginPath(); ctx.roundRect(-14, -7, 28, 14, 2); ctx.fillStyle = "#6fd47a"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#1a1420"; ctx.stroke();
        ctx.fillStyle = "#d7f7c9"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); ctx.restore();
      }
    },
    overlay: ({ ctx, t }) => {
      if (t > 0.1 && t < 3.7) {
        const k = clamp((t - 0.1) / 0.35, 0, 1), s = 1 + Math.sin(k * Math.PI) * 0.18 * (1 - k) + (1 - ease(k)) * 0.6;
        const a = t > 3.2 ? 1 - (t - 3.2) / 0.5 : 1;
        ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(W / 2, 330); ctx.scale(s, s); ctx.rotate(-0.03);
        ctx.beginPath(); ctx.roundRect(-230, -52, 460, 104, 16); ctx.fillStyle = "#e63946"; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#1a1420"; ctx.stroke();
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 50px ${FONT}`;
        ctx.lineWidth = 8; ctx.strokeStyle = "#1a1420"; ctx.lineJoin = "round"; ctx.strokeText("পৃথিবীর সবচেয়ে", 0, -18); ctx.strokeText("বড় বাঁশ!", 0, 28);
        ctx.fillStyle = "#fff"; ctx.fillText("পৃথিবীর সবচেয়ে", 0, -18); ctx.fillStyle = "#ffe14d"; ctx.fillText("বড় বাঁশ!", 0, 28);
        ctx.restore();
      }
    },
  };

  // ── scene 2 : Paris build-up
  const grow = (t: number) => ease((t - (S2s + 0.25)) / (u("v2", 0.5) - S2s - 0.25));
  const s2: SceneDef = {
    id: "s2", bg: "paris", t0: S2s, t1: S3s,
    tracks: [
      track("kid", "kid", -130, 1, [
        { t0: S2s, t1: S2s + 1.2, a: "idle", face: "normal" },
        { t0: S2s + 1.2, t1: u("v3", 0.05), a: "pose", k: "lookUp", face: "shocked" },
        { t0: u("v3", 0.05), t1: S3s, a: "cheer", face: "excited" },
      ]),
      track("rafi", "rafi", -20, 1, [
        { t0: S2s, t1: u("v2", 0.25), a: "pose", k: "hips", face: "smug" },
        { t0: u("v2", 0.25), t1: u("v2", 0.6), a: "pose", k: "wide", face: "excited" },
        { t0: u("v2", 0.6), t1: u("v2", 0.82), a: "pose", k: "pointUp", face: "happy" },
        { t0: u("v2", 0.82), t1: u("v3", 0.45), a: "pose", k: "hips", face: "smug" },
        { t0: u("v3", 0.45), t1: S3s, a: "pose", k: "thumb", face: "smug" },
      ]),
      track("tourist", "tourist", 100, 1, [
        { t0: S2s, t1: S2s + 1.5, a: "idle", face: "normal" },
        { t0: S2s + 1.5, t1: S3s, a: "pose", k: "phone", face: "shocked", prop: "phone" },
      ]),
    ],
    grow,
    cam: (t) => {
      const z = K(t, [[S2s, 1.0], [S2s + 0.3, 1.0], [u("v2", 0.5), 0.5], [u("v2", 0.86), 0.5], [u("v3", 0.2), 0.72], [S3s, 0.76]]);
      const y = K(t, [[S2s, gy(1)], [S2s + 0.3, gy(1)], [u("v2", 0.5), -660], [u("v2", 0.86), -660], [u("v3", 0.2), gy(0.72) + 40], [S3s, gy(0.76) + 40]]);
      const g = grow(t);
      return { x: K(t, [[S2s, 10], [u("v2", 0.5), 70], [u("v3", 0.2), 50]]), y, zoom: z, shake: g > 0.02 && g < 0.98 ? 3.5 : 0 };
    },
    sfx: [[S2s + 0.25, "rumble", 1], [u("v2", 0.82), "pop"], [u("v2", 0.93), "pop"], [u("v3", 0.05), "whoosh", 0.5], [S2s + 1.5, "gasp", 0.5]],
    world: ({ ctx, t }) => {
      const k1 = clamp((t - u("v2", 0.82)) / 0.25, 0, 1), k2 = clamp((t - u("v2", 0.93)) / 0.25, 0, 1);
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      if (k1 > 0) {
        ctx.save(); ctx.translate(-30, -900); ctx.scale(0.5 + 0.5 * ease(k1), 0.5 + 0.5 * ease(k1));
        ctx.strokeStyle = "#e63946"; ctx.lineWidth = 8; ctx.setLineDash([22, 14]); ctx.beginPath(); ctx.moveTo(130, 430); ctx.lineTo(130, -430); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = `800 84px ${FONT}`; ctx.lineWidth = 14; ctx.strokeStyle = "#1a1420"; ctx.strokeText("৩× লম্বা", -20, 0); ctx.fillStyle = "#ffe14d"; ctx.fillText("৩× লম্বা", -20, 0); ctx.restore();
      }
      if (k2 > 0) {
        ctx.save(); ctx.translate(200, -120); ctx.scale(0.5 + 0.5 * ease(k2), 0.5 + 0.5 * ease(k2));
        ctx.strokeStyle = "#e63946"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-90, -16); ctx.lineTo(90, -16); ctx.moveTo(-90, -28); ctx.lineTo(-90, -4); ctx.moveTo(90, -28); ctx.lineTo(90, -4); ctx.stroke();
        ctx.font = `800 54px ${FONT}`; ctx.lineWidth = 11; ctx.strokeStyle = "#1a1420"; ctx.strokeText("১০× মোটা", 0, -72); ctx.fillStyle = "#fff"; ctx.fillText("১০× মোটা", 0, -72); ctx.restore();
      }
    },
  };

  // ── scene 3 : twist
  const e0 = u("v5", 0.73);
  const s3: SceneDef = {
    id: "s3", bg: "paris", t0: S3s, t1: S4s, cold: true, grow: () => 1,
    tracks: [
      track("kid", "kid", -130, 1, [
        { t0: S3s, t1: e0, a: "pose", k: "lookUp", face: "shocked" },
        { t0: e0, t1: S4s, a: "pose", k: "facepalm", face: "scared" },
      ]),
      track("rafi", "rafi", -20, 1, [
        { t0: S3s, t1: T.v4, a: "pose", k: "hips", face: "smug" },
        { t0: T.v4, t1: u("v5", 0.35), a: "pose", k: "think", face: "thinking" },
        { t0: u("v5", 0.35), t1: u("v5", 0.62), a: "pose", k: "lookUp", face: "thinking", look: [0.6, -0.8] },
        { t0: u("v5", 0.62), t1: e0, a: "pose", k: "stiff", face: "tense", tremble: 1 },
        { t0: e0, t1: e0 + 0.9, a: "seq", keys: [[0, "stiff"], [0.12, "shock"], [0.9, "shock"]], face: "shocked", tremble: 0.8, sfx: [[0.1, "gasp", 0.8]] },
        { t0: e0 + 0.9, t1: e0 + 1.8, a: "walk", style: "tiptoe", x0: -20, x1: -60, face: "scared" },
        { t0: e0 + 1.8, t1: S4s, a: "pose", k: "stiff", face: "scared", tremble: 2 },
      ]),
      track("tourist", "tourist", 100, 1, [
        { t0: S3s, t1: e0, a: "pose", k: "phone", face: "shocked", prop: "phone" },
        { t0: e0, t1: S4s, a: "pose", k: "gasp", face: "scared", prop: "none" },
      ]),
    ],
    glitch: (t) => (t < S3s + 0.5 ? 1 : 0) + (t > e0 - 0.05 && t < e0 + 0.35 ? 1.2 : 0) + (Math.sin(t * 9) > 0.93 ? 0.5 : 0),
    cam: (t) => {
      const z = K(t, [[S3s, 0.5], [T.v4, 0.55], [u("v5", 0.5), 0.9], [e0 - 0.06, 1.0], [e0, 1.5], [S4s, 1.78]]);
      const y = K(t, [[S3s, -660], [T.v4, -620], [u("v5", 0.5), -250], [e0 - 0.06, -240], [e0, -190], [S4s, -150]]);
      return { x: K(t, [[S3s, 70], [u("v5", 0.5), 40], [e0, 10], [S4s, -20]]), y, zoom: z, shake: t > e0 - 0.05 && t < e0 + 0.4 ? 8 : t < S3s + 0.4 ? 4 : 0 };
    },
    sfx: [[S3s, "glitch", 1], [e0, "glitch", 0.9], [T.v5 - 0.3, "heart", 0.5], [S4s - 0.9, "heart", 0.6]],
  };

  // ── scene 4 : breakup street
  const heartT = u("v7", 0.42), crackT = u("v7", 0.64);
  const s4: SceneDef = {
    id: "s4", bg: "street", t0: S4s, t1: END,
    tracks: [
      track("mitu", "mitu", 60, -1, [
        { t0: S4s, t1: S4s + 0.5, a: "idle", face: "deadpan", prop: "suitcase" },
        { t0: S4s + 0.5, t1: u("v7", 0.85), a: "walk", style: "leave", x0: 60, x1: -640, face: "deadpan" },
        { t0: u("v7", 0.85), t1: END, a: "idle", x0: -640 },
      ]),
      track("rafi", "rafi", 170, -1, [
        { t0: S4s, t1: u("v6", 0.5), a: "pose", k: "stiff", face: "scared", tremble: 1.5 },
        { t0: u("v6", 0.5), t1: T.v7 + 0.3, a: "pose", k: "drop", face: "sad", look: [0.5, 0.2] },
        { t0: T.v7 + 0.3, t1: u("v7", 0.42), a: "pose", k: "reachOut", face: "sad", look: [0.7, 0] },
        { t0: u("v7", 0.42), t1: u("v7", 0.7), a: "pose", k: "sad", face: "cry" },
        { t0: u("v7", 0.7), t1: T.v8 - 0.2, a: "pose", k: "wipe", face: "cry" },
        { t0: T.v8 - 0.2, t1: T.v8 + 0.35, a: "pose", k: "hRest", view: "front", face: "deadpan", look: [0, 0] },
        { t0: T.v8 + 0.35, t1: END, a: "pose", k: "hPointDown", view: "front", face: "smug", look: [0, 0] },
      ]),
    ],
    cam: (t, xOf) => {
      const mx = xOf("mitu", t);
      const z = K(t, [[S4s, 0.85], [T.v7, 0.85], [u("v7", 0.2), 0.95], [u("v7", 0.7), 1.5], [T.v8 + 0.2, 1.3], [END, 1.2]]);
      const x = t < u("v7", 0.08) ? K(t, [[S4s, 60], [S4s + 1.5, 20], [u("v7", 0.08), -50]]) : K(t, [[u("v7", 0.08), -50], [u("v7", 0.45), 150], [END, 150]]);
      void mx;
      return { x, y: gy(z), zoom: z, shake: t > crackT && t < crackT + 0.3 ? 7 : 0 };
    },
    sfx: [[heartT, "heart", 1], [crackT, "crack", 1], [T.v8 + 0.55, "ding", 0.7]],
    world: ({ ctx, t, xOf }) => {
      if (t < heartT) return;
      const rx = xOf("rafi", t);
      ctx.save(); ctx.translate(rx - 10, -400);
      const k = clamp((t - heartT) / 0.3, 0, 1); const pulse = 1 + (t < crackT ? Math.sin((t - heartT) * 12) * 0.06 : 0);
      const s = (0.4 + 0.6 * ease(k)) * pulse * 1.15;
      if (t < crackT) {
        heartPath(ctx, s); ctx.fillStyle = "#ff3b5c"; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#1a1420"; ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(-26 * s, -22 * s, 10 * s, 6 * s, -0.7, 0, 7); ctx.fill();
        if (t > crackT - 0.25) { ctx.strokeStyle = "#1a1420"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -30 * s); ctx.lineTo(-8 * s, -8 * s); ctx.lineTo(6 * s, 6 * s); ctx.lineTo(-4 * s, 30 * s); ctx.stroke(); }
      } else {
        const tau = t - crackT; const fade = clamp(1 - (tau - 1.6) / 0.6, 0, 1);
        ctx.globalAlpha = fade;
        for (const side of [-1, 1]) {
          ctx.save(); ctx.translate(side * (8 + tau * 60), tau * 20 + 260 * tau * tau * 0.5); ctx.rotate(side * Math.min(1.2, tau * 1.1));
          ctx.beginPath(); ctx.rect(side < 0 ? -200 : 0, -200, 200, 400); ctx.clip();
          ctx.beginPath(); ctx.moveTo(0, -200); ctx.lineTo(0, -30 * s); ctx.lineTo(-8 * s, -8 * s); ctx.lineTo(6 * s, 6 * s); ctx.lineTo(-4 * s, 30 * s); ctx.lineTo(0, 200); ctx.lineTo(side * 200, 200); ctx.lineTo(side * 200, -200); ctx.closePath(); ctx.clip();
          heartPath(ctx, s); ctx.fillStyle = "#ff3b5c"; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#1a1420"; ctx.stroke(); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    },
    overlay: ({ ctx, t }) => {
      // sad rain grade
      ctx.fillStyle = "rgba(40,30,90,.18)"; ctx.fillRect(0, 0, W, H);
      const k = clamp((t - (T.v8 + 0.55)) / 0.3, 0, 1);
      if (k > 0) {
        const bob = Math.sin(t * 5) * 6;
        ctx.save(); ctx.translate(W - 150, 270); ctx.scale(0.6 + 0.4 * ease(k), 0.6 + 0.4 * ease(k));
        ctx.beginPath(); ctx.roundRect(-130, -54, 260, 108, 18); ctx.moveTo(-20, 54); ctx.lineTo(-40, 84); ctx.lineTo(10, 54); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#1a1420"; ctx.stroke();
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `800 30px ${FONT}`; ctx.fillStyle = "#1a1420"; ctx.fillText("কমেন্টে মেনশন করো", 0, -20);
        ctx.font = `800 34px ${FONT}`; ctx.fillStyle = "#1877f2"; ctx.fillText("@তোমার_এক্স", 0, 22 + bob * 0);
        ctx.restore();
      }
    },
  };

  // ── narrator (documentary host, picture-in-picture, front view, lip-synced)
  const host = track("host", "host", 0, 1, [
    { t0: 0, t1: u("v1", 0.25), a: "pose", k: "hRest", view: "front", face: "normal" },
    { t0: u("v1", 0.25), t1: u("v1", 0.5), a: "pose", k: "hUp", view: "front", face: "normal" },
    { t0: u("v1", 0.5), t1: T.v2, a: "pose", k: "hOpen", view: "front", face: "excited" },
    { t0: T.v2, t1: u("v2", 0.55), a: "pose", k: "hOpen", view: "front", face: "normal" },
    { t0: u("v2", 0.55), t1: u("v2", 0.95), a: "pose", k: "hUp", view: "front", face: "excited" },
    { t0: u("v2", 0.95), t1: tw, a: "pose", k: "hShrug", view: "front", face: "normal" },
    { t0: tw, t1: T.v5, a: "pose", k: "hChin", view: "front", face: "deadpan" },
    { t0: T.v5, t1: T.v6, a: "pose", k: "hRest", view: "front", face: "tense" },
    { t0: T.v6, t1: T.v7, a: "pose", k: "hRest", view: "front", face: "deadpan" },
    { t0: T.v7, t1: u("v7", 0.6), a: "pose", k: "hOpen", view: "front", face: "smug" },
    { t0: u("v7", 0.6), t1: T.v8 - 0.1, a: "pose", k: "hHeart", view: "front", face: "smug" },
    { t0: T.v8 - 0.1, t1: END, a: "pose", k: "hPointDown", view: "front", face: "smug" },
  ]);

  const voices: VoiceDef[] = MAIN_VOICES.map((id) => ({
    id, t: T[id], offset: lips[id].start, dur: dur(id), actor: "host", text: VOICE_TEXT[id],
    gain: id === "v8" ? 1.6 : id === "v4" || id === "v5" ? 1.1 : 1, lowpass: 0,
  }));
  const subs = MAIN_VOICES.flatMap((id) => subsFor(id, T[id], dur(id)));
  return { kind: "main", duration: END, scenes: [s1, s2, s3, s4], voices, subs, host, musicPlan: { riseStart: T.v2, twist: tw, sad: T.v6 - 0.1, end: END } };
}

// ───────────────────────── MOVEMENT TEST (one character)
export function buildTest(lips: Record<string, LipTrack>): Story {
  const dur = (id: string) => lips[id].end - lips[id].start;
  const tv1 = 4.0, d1 = dur("t1");
  const u1 = (f: number) => tv1 + f * d1;
  const shockT = u1(0.45), shockEnd = shockT + 1.9;
  const jumpT = shockEnd + 0.1, runT = jumpT + 0.95, stopT = runT + 1.1, tv2 = stopT + 1.0;
  const d2 = dur("t2"); const u2 = (f: number) => tv2 + f * d2;
  const END = tv2 + d2 + 1.1;
  const tr = track("rafi", "rafi", -150, 1, [
    { t0: 0, t1: 1.6, a: "idle", face: "normal" },
    { t0: 1.6, t1: 3.5, a: "walk", style: "normal", x0: -150, x1: 20, face: "normal" },
    { t0: 3.5, t1: shockT, a: "idle", face: "normal", look: [0.2, 0] },
    { t0: shockT, t1: shockEnd, a: "seq", keys: [[0, "rest"], [0.14, "shock"], [1.2, "shock"], [1.9, "drop"]], face: "shocked", tremble: 0.6, sfx: [[0.05, "gasp", 0.9]] },
    { t0: shockEnd, t1: runT, a: "jump", H: 84, face: "excited", sfx: [[0.18, "whoosh", 0.8], [0.8, "thud", 0.9]] },
    { t0: runT, t1: stopT, a: "walk", style: "run", x0: 20, x1: 440, face: "excited" },
    { t0: stopT, t1: tv2, a: "pose", k: "drop", face: "excited", tremble: 0.5, sfx: [[0.05, "step", 0.6]] },
    { t0: tv2, t1: u2(0.4), a: "pose", k: "wide", face: "shocked" },
    { t0: u2(0.4), t1: u2(0.75), a: "pose", k: "thumb", face: "happy" },
    { t0: u2(0.75), t1: END, a: "pose", k: "hips", face: "smug" },
  ]);
  const scene: SceneDef = {
    id: "t", bg: "market", t0: 0, t1: END, tracks: [tr],
    cam: (t, xOf) => {
      const x = xOf("rafi", t);
      const z = K(t, [[0, 1.0], [shockT, 1.0], [shockT + 0.3, 1.25], [shockEnd, 1.25], [runT, 0.9], [stopT, 0.95], [tv2, 1.3], [END, 1.4]]);
      return { x: clamp(x + (t > runT ? 70 : 20), -60, 600), y: gy(z), zoom: z, shake: 0 };
    },
    sfx: [[0.05, "pop", 0.5]],
  };
  const voices: VoiceDef[] = [
    { id: "t1", t: tv1, offset: lips.t1.start, dur: d1, actor: "offscreen", text: VOICE_TEXT.t1, gain: 1, lowpass: 3200 },
    { id: "t2", t: tv2, offset: lips.t2.start, dur: d2, actor: "rafi", text: VOICE_TEXT.t2, gain: 1, lowpass: 0 },
  ];
  return { kind: "test", duration: END, scenes: [scene], voices, subs: [...subsFor("t1", tv1, d1), ...subsFor("t2", tv2, d2)] };
}

// ───────────────────────── RENDERER
const smoothCam = 0.2;

export class Renderer {
  story: Story; lips: Record<string, LipTrack>; audio: StudioAudio | null = null; enableSfx = false;
  cam: Cam = { x: 0, y: -250, zoom: 1, shake: 0 };
  lastFrame = -1; lastT = -1; sceneId = ""; segIdx: Record<string, number> = {}; stepIdx: Record<string, number> = {};
  constructor(story: Story, lips: Record<string, LipTrack>) { this.story = story; this.lips = lips; }

  reset() {
    this.lastFrame = -1; this.lastT = -1; this.sceneId = ""; this.segIdx = {}; this.stepIdx = {};
    for (const s of this.story.scenes) for (const tr of s.tracks) { tr.actor.sec.init = false; tr.actor.sec.prevH = null; tr.actor.sec.sway = 0; tr.actor.sec.swayV = 0; }
    if (this.story.host) { this.story.host.actor.sec.init = false; this.story.host.actor.sec.prevH = null; }
  }

  private sfx(name: string, vol = 1) { if (this.enableSfx && this.audio) this.audio.sfx(name, vol); }
  private fire(evs: Ev[] | undefined, base: number, a: number, b: number) {
    if (!evs) return;
    for (const e of evs) { const at = base + e[0]; if (at > a && at <= b) this.sfx(e[1], e[2] ?? 1); }
  }

  xOf = (scene: SceneDef) => (id: string, t: number) => {
    const tr = scene.tracks.find((q) => q.id === id); if (!tr) return 0;
    return evalTrack(tr.segs, Math.min(Math.max(t, scene.t0), scene.t1)).x;
  };

  private drive(tr: TrackDef, scene: SceneDef, t: number, dt: number, camX: number) {
    const a = tr.actor;
    const ev = evalTrack(tr.segs, t);
    const seg = ev.seg; const idx = tr.segs.indexOf(seg);
    a.x = ev.x; a.y = 0; a.facing = seg.fc!; a.view = seg.view ?? "side"; a.prop = seg.prop ?? "none"; a.visible = true;
    const key = scene.id + a.id;
    if (this.segIdx[key] !== idx) {
      const f = FACES[seg.face ?? "normal"];
      a.faceT = { ...f };
      if (seg.look) { a.faceT.lookX = seg.look[0]; a.faceT.lookY = seg.look[1]; }
      if (this.segIdx[key] !== undefined && seg.face) forceBlink(a);
      this.segIdx[key] = idx;
    }
    // lip sync from the real voice envelope
    let talk = false;
    for (const v of this.story.voices) {
      if (v.actor !== a.id) continue;
      const lt = t - v.t + v.offset;
      if (t >= v.t - 0.05 && t <= v.t + v.dur + 0.1) { const l = lipAt(this.lips[v.id], lt); a.talkOpen = l.open; a.talkShape = l.shape; talk = true; }
    }
    if (!talk) { a.talkOpen = 0; a.talkShape = "closed"; }
    // footsteps on every plant
    if (seg.a === "walk" && this.enableSfx) {
      const D = loopDist(seg.style ?? "normal");
      const si = Math.floor((ev.dist / D) * 2);
      const sk = key + "step";
      if (this.stepIdx[sk] !== undefined && this.stepIdx[sk] !== si && Math.abs(a.x - camX) < 520) {
        const run = seg.style === "run";
        this.sfx(run ? "run" : "step", clamp(1 - Math.abs(a.x - camX) / 600, 0.2, 1) * (seg.style === "tiptoe" ? 0.4 : 1));
      }
      this.stepIdx[sk] = si;
    } else this.stepIdx[key + "step"] = -999;
    // per-segment sfx
    if (seg.sfx) this.fire(seg.sfx, seg.t0, this.lastT, t);
    updateActor(a, ev.pose, dt);
  }

  /** returns true if a new frame was drawn */
  render(ctx: C, canvas: HTMLCanvasElement, t: number, force = false): boolean {
    const frame = Math.floor(t * 24 + 1e-6);
    if (frame === this.lastFrame && !force) return false;
    const dt = this.lastFrame < 0 ? 1 / 24 : clamp((frame - this.lastFrame) / 24, 1 / 24, 0.12);
    const ft = frame / 24;
    const st = this.story;
    const scene = st.scenes.find((s) => ft >= s.t0 && ft < s.t1) ?? st.scenes[st.scenes.length - 1];
    const cut = scene.id !== this.sceneId;
    const xOf = this.xOf(scene);
    const target = scene.cam(ft, xOf);
    if (cut) { this.cam = { ...target }; this.sceneId = scene.id; }
    else { const k = smoothCam; this.cam.x += (target.x - this.cam.x) * k; this.cam.y += (target.y - this.cam.y) * k; this.cam.zoom += (target.zoom - this.cam.zoom) * Math.min(0.5, k * 1.4); this.cam.shake = target.shake; }
    if (this.lastT >= 0) { this.fire(scene.sfx, 0, this.lastT, ft); }
    for (const tr of scene.tracks) this.drive(tr, scene, ft, dt, this.cam.x);
    if (st.host) this.drive(st.host, scene, ft, dt, this.cam.x);
    this.lastT = ft; this.lastFrame = frame;

    const sc = canvas.width / W;
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    drawSky(ctx, scene.bg, this.cam, ft);
    const shx = this.cam.shake ? (Math.sin(frame * 12.9) + Math.sin(frame * 7.3)) * this.cam.shake * 0.5 : 0;
    const shy = this.cam.shake ? (Math.cos(frame * 9.1) + Math.sin(frame * 5.7)) * this.cam.shake * 0.5 : 0;
    ctx.translate(W / 2 + shx, H / 2 + shy); ctx.scale(this.cam.zoom, this.cam.zoom); ctx.translate(-this.cam.x, -this.cam.y);
    drawBack(ctx, scene.bg, this.cam, ft, { grow: scene.grow ? scene.grow(ft) : 0, tint: 0 });
    for (const tr of scene.tracks) drawShadow(ctx, tr.actor);
    for (const tr of scene.tracks) drawActor(ctx, tr.actor, ft);
    drawFront(ctx, scene.bg, this.cam, ft);
    const rc: RCtx = { ctx, t: ft, lt: ft - scene.t0, canvas, r: this, scene, xOf };
    scene.world?.(rc);
    ctx.restore();
    ctx.save();
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    if (scene.cold) { ctx.fillStyle = "rgba(20,40,110,.30)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = `rgba(255,0,40,${0.05 + 0.05 * Math.sin(ft * 14)})`; ctx.fillRect(0, 0, W, H); }
    scene.overlay?.(rc);
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.72);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, scene.cold ? "rgba(10,0,20,.75)" : "rgba(10,0,20,.35)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    if (st.host) this.pip(ctx, st.host.actor, ft, !!scene.cold);
    const gl = scene.glitch ? scene.glitch(ft) : 0;
    if (gl > 0) this.glitch(ctx, canvas, frame, gl);
    this.subtitles(ctx, ft, sc);
    return true;
  }

  private pip(ctx: C, host: Actor, t: number, cold: boolean) {
    const cx = 100, cy = 106, R = 84;
    ctx.save(); ctx.setTransform(ctx.getTransform());
    ctx.beginPath(); ctx.arc(cx, cy, R + 5, 0, 7); ctx.fillStyle = cold ? "#e63946" : "#fff"; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    ctx.fillStyle = cold ? "#3a0818" : "#4a1230"; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.fillStyle = cold ? "#5a0f26" : "#6b1d45"; ctx.fillRect(cx - R, cy + 20, R * 2, R);
    ctx.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 4; i++) ctx.fillRect(cx - R + i * 44 + ((t * 8) % 44), cy - R, 10, R * 2);
    host.x = cx; host.y = cy + 234;
    drawActor(ctx, host, t);
    ctx.restore();
    // live tag
    ctx.save(); const on = Math.sin(t * 5) > -0.3;
    ctx.beginPath(); ctx.roundRect(cx - 40, cy + R + 8, 80, 24, 12); ctx.fillStyle = "#1a1420"; ctx.fill();
    if (on) { ctx.fillStyle = "#ff3b3b"; ctx.beginPath(); ctx.arc(cx - 24, cy + R + 20, 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#fff"; ctx.font = `800 15px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("হোস্ট", cx - 12, cy + R + 21);
    ctx.restore();
  }

  private glitch(ctx: C, canvas: HTMLCanvasElement, frame: number, k: number) {
    const sc = canvas.width / W; const f = Math.floor(frame / 2);
    const rnd = (i: number) => { const x = Math.sin((f * 31 + i) * 12.9898) * 43758.5453; return x - Math.floor(x); };
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const n = Math.floor(4 + 6 * Math.min(1.5, k));
    for (let i = 0; i < n; i++) {
      const y = Math.floor(rnd(i) * canvas.height * 0.95), h = Math.floor((8 + rnd(i + 50) * 70) * sc), dx = Math.floor((rnd(i + 90) - 0.5) * 90 * sc * Math.min(1.5, k));
      ctx.drawImage(canvas, 0, y, canvas.width, h, dx, y, canvas.width, h);
    }
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.28 * Math.min(1, k);
    ctx.drawImage(canvas, 8 * sc, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(255,0,50,${0.14 * Math.min(1.4, k)})`; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < canvas.height; y += 6 * sc) ctx.fillRect(0, y, canvas.width, 2 * sc);
    ctx.restore();
  }

  private subtitles(ctx: C, t: number, sc: number) {
    const s = this.story.subs.find((x) => t >= x.t0 && t <= x.t1);
    if (!s) return;
    ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
    const words: { w: string; y: boolean }[] = [];
    let yellow = false;
    const parts = s.text.split("*");
    for (let pi = 0; pi < parts.length; pi++) {
      const part = parts[pi];
      const toks = part.split(" ");
      toks.forEach((w, i) => {
        if (!w) return;
        if (i === 0 && words.length && !part.startsWith(" ") && pi > 0 && !/\s$/.test(parts[pi - 1])) words[words.length - 1].w += w; else words.push({ w, y: yellow });
      });
      yellow = !yellow;
    }
    ctx.font = `800 40px ${FONT}`; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    const maxW = W - 50, sp = ctx.measureText(" ").width;
    const lines: { w: string; y: boolean; x: number }[][] = [[]]; let cur = 0;
    for (const wd of words) {
      const m = ctx.measureText(wd.w).width;
      if (cur + m > maxW && lines[lines.length - 1].length) { lines.push([]); cur = 0; }
      lines[lines.length - 1].push({ ...wd, x: cur }); cur += m + sp;
    }
    const lh = 52, baseY = 872 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, i) => {
      const last = ln[ln.length - 1]; const total = last.x + ctx.measureText(last.w).width; const x0 = (W - total) / 2; const y = baseY + i * lh;
      for (const wd of ln) {
        ctx.textAlign = "left"; ctx.lineWidth = 10; ctx.strokeStyle = "#140c1c"; ctx.strokeText(wd.w, x0 + wd.x, y);
        ctx.fillStyle = wd.y ? "#ffe14d" : "#fff"; ctx.fillText(wd.w, x0 + wd.x, y);
      }
    });
    ctx.restore();
  }
}

export { WALK };
