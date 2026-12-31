// src/film.ts
import fs from "node:fs";
import { createCanvas, GlobalFonts, Path2D as Path2D2 } from "@napi-rs/canvas";

// src/voice-meta.json
var voice_meta_default = {
  v1: {
    dur: 6.368,
    tone: "sad"
  },
  v2a: {
    dur: 7.584,
    tone: "sad"
  },
  v2b: {
    dur: 3.904,
    tone: "sad"
  },
  v3a: {
    dur: 7.12,
    tone: "savage"
  },
  v3b: {
    dur: 1.328,
    tone: "savage"
  },
  v4a: {
    dur: 0.832,
    tone: "savage"
  },
  v4b: {
    dur: 0.944,
    tone: "savage"
  },
  v4c: {
    dur: 3.136,
    tone: "savage"
  }
};

// src/ep/plan.ts
var D = (k) => voice_meta_default[k].dur;
var T = {
  V1: 0.6,
  V2A: 7.5,
  V2B: 15.6,
  LIGHTNING: 19,
  TWIST: 20.5,
  SHADES: 21,
  PHONK: 21.25,
  V3A: 21.7,
  BEEP1: 28.9,
  V3B: 29.5,
  V4A: 31.95,
  BEEP2: 32.8,
  V4B: 33.35,
  V4C: 34.65,
  RUN: 37.95,
  SLAM: 39.3,
  END: 42,
  BEEP_LEN: 0.5,
  BPM: 140
};
var CLIPS = [
  { key: "v1", start: T.V1, dur: D("v1"), tone: "sad", text: "\u09A6\u09C7\u0996\u09A4\u09C7 \u09A6\u09C7\u0996\u09A4\u09C7 \u09A6\u09C1\u0987 \u09B9\u09BE\u099C\u09BE\u09B0 \u099B\u09BE\u09AC\u09CD\u09AC\u09BF\u09B6 \u09B8\u09BE\u09B2\u099F\u09BE\u0993 \u09B6\u09C7\u09B7\u09C7\u09B0 \u09AA\u09A5\u09C7 ... \u09AC\u099B\u09B0\u099F\u09BE \u09B9\u09AF\u09BC\u09A4\u09CB \u0985\u09A8\u09C7\u0995\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF\u0987 \u0996\u09C1\u09AC \u0995\u09A0\u09BF\u09A8 \u099B\u09BF\u09B2 ...", sub: "\u09A6\u09C7\u0996\u09A4\u09C7 \u09A6\u09C7\u0996\u09A4\u09C7 **\u09E8\u09E6\u09E8\u09EC** \u09B8\u09BE\u09B2\u099F\u09BE\u0993 \u09B6\u09C7\u09B7\u09C7\u09B0 \u09AA\u09A5\u09C7...\n\u09AC\u099B\u09B0\u099F\u09BE \u09B9\u09AF\u09BC\u09A4\u09CB \u0985\u09A8\u09C7\u0995\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF\u0987 **\u0996\u09C1\u09AC \u0995\u09A0\u09BF\u09A8** \u099B\u09BF\u09B2..." },
  { key: "v2a", start: T.V2A, dur: D("v2a"), tone: "sad", text: "\u098F\u0987 \u09AA\u09C1\u09B0\u09CB \u098F\u0995\u099F\u09BE \u09AC\u099B\u09B0\u09C7 ... \u0986\u09AE\u09BE\u09B0 \u0995\u09CB\u09A8\u09CB \u0986\u099A\u09B0\u09A3\u09C7 \u0995\u09CB\u09A8\u09CB \u0995\u09A5\u09BE\u09AF\u09BC \u09AF\u09A6\u09BF \u0986\u09AE\u09BF \u0986\u09AA\u09A8\u09BE\u0995\u09C7 \u09AC\u09BF\u09A8\u09CD\u09A6\u09C1\u09AE\u09BE\u09A4\u09CD\u09B0 \u0995\u09B7\u09CD\u099F \u09A6\u09BF\u09AF\u09BC\u09C7 \u09A5\u09BE\u0995\u09BF \u0995\u09BE\u09B0\u09CB \u09AE\u09A8 \u09AD\u09C7\u0999\u09C7 \u09A5\u09BE\u0995\u09BF ...", sub: "\u098F\u0987 \u09AA\u09C1\u09B0\u09CB \u098F\u0995\u099F\u09BE \u09AC\u099B\u09B0\u09C7... \u0986\u09AE\u09BE\u09B0 \u0995\u09CB\u09A8\u09CB \u0986\u099A\u09B0\u09A3\u09C7, \u0995\u09CB\u09A8\u09CB \u0995\u09A5\u09BE\u09AF\u09BC\n\u09AF\u09A6\u09BF \u0986\u09AA\u09A8\u09BE\u0995\u09C7 **\u0995\u09B7\u09CD\u099F** \u09A6\u09BF\u09AF\u09BC\u09C7 \u09A5\u09BE\u0995\u09BF, \u0995\u09BE\u09B0\u09CB **\u09AE\u09A8 \u09AD\u09C7\u0999\u09C7** \u09A5\u09BE\u0995\u09BF..." },
  { key: "v2b", start: T.V2B, dur: D("v2b"), tone: "sad", text: "\u09A4\u09AC\u09C7 \u09AC\u099B\u09B0 \u09B6\u09C7\u09B7\u09C7 \u09AE\u09A8 \u09A5\u09C7\u0995\u09C7 \u0986\u09AA\u09A8\u09BE\u09A6\u09C7\u09B0 \u098F\u0995\u099F\u09BE \u0995\u09A5\u09BE\u0987 \u09AC\u09B2\u09A4\u09C7 \u099A\u09BE\u0987 ...", sub: "\u09A4\u09AC\u09C7 \u09AC\u099B\u09B0 \u09B6\u09C7\u09B7\u09C7, \u09AE\u09A8 \u09A5\u09C7\u0995\u09C7 \u0986\u09AA\u09A8\u09BE\u09A6\u09C7\u09B0\n**\u098F\u0995\u099F\u09BE \u0995\u09A5\u09BE\u0987** \u09AC\u09B2\u09A4\u09C7 \u099A\u09BE\u0987..." },
  { key: "v3a", start: T.V3A, dur: D("v3a"), tone: "savage", text: "\u098F\u0995\u099F\u09BE \u0995\u09BE\u0997\u099C \u09A8\u09C7\u09A8 \u09B8\u09C7\u0996\u09BE\u09A8\u09C7 \u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09B7\u09CD\u099F\u09C7\u09B0 \u0995\u09A5\u09BE \u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0995\u09B0\u09C7 \u09B2\u09BF\u0996\u09C1\u09A8 \u09A4\u09BE\u09B0\u09AA\u09B0 \u0995\u09BE\u0997\u099C\u099F\u09BE \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u099A\u09BE\u09B0 \u09AD\u09BE\u0981\u099C \u0995\u09B0\u09C7 \u09A8\u09BF\u099C\u09C7\u09B0", sub: "**\u098F\u0995\u099F\u09BE \u0995\u09BE\u0997\u099C** \u09A8\u09C7\u09A8\u0964 \u09B8\u09C7\u0996\u09BE\u09A8\u09C7 \u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09B7\u09CD\u099F\u09C7\u09B0 \u0995\u09A5\u09BE\n\u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0995\u09B0\u09C7 **\u09B2\u09BF\u0996\u09C1\u09A8**... \u09A4\u09BE\u09B0\u09AA\u09B0 **\u099A\u09BE\u09B0 \u09AD\u09BE\u0981\u099C** \u0995\u09B0\u09C7 \u09A8\u09BF\u099C\u09C7\u09B0" },
  { key: "v3b", start: T.V3B, dur: D("v3b"), tone: "savage", text: "\u09AD\u09C7\u09A4\u09B0 \u09A2\u09CB\u0995\u09BE\u09AF\u09BC \u09A8\u09C7\u09A8", sub: "**\u09AD\u09C7\u09A4\u09B0** \u09A2\u09CB\u0995\u09BE\u09AF\u09BC \u09A8\u09C7\u09A8!" },
  { key: "v4a", start: T.V4A, dur: D("v4a"), tone: "savage", text: "\u0986\u09AE\u09BE\u09B0 \u09A4\u09BE\u09A4\u09C7", sub: "\u0986\u09AE\u09BE\u09B0 \u09A4\u09BE\u09A4\u09C7" },
  { key: "v4b", start: T.V4B, dur: D("v4b"), tone: "savage", text: "\u09AF\u09BE\u09AF\u09BC \u0986\u09B8\u09C7 \u09A8\u09BE", sub: "\u09AF\u09BE\u09AF\u09BC \u0986\u09B8\u09C7 \u09A8\u09BE!" },
  { key: "v4c", start: T.V4C, dur: D("v4c"), tone: "savage", text: "\u09AF\u09BE\u0995\u09C7 \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB \u09A6\u09B0\u0995\u09BE\u09B0 \u09A4\u09BE\u09B0\u09C7 \u099F\u09CD\u09AF\u09BE\u0997 \u09AE\u09BE\u0987\u09B0\u09BE \u09A6\u09CC\u09A1\u09BC \u09A6\u09C7\u09A8 \u09A4\u09CB", sub: "\u09AF\u09BE\u0995\u09C7 \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB \u09A6\u09B0\u0995\u09BE\u09B0\u2014\u09A4\u09BE\u09B0\u09C7\n**\u099F\u09CD\u09AF\u09BE\u0997** \u09AE\u09BE\u0987\u09B0\u09BE **\u09A6\u09CC\u09A1\u09BC** \u09A6\u09C7\u09A8 \u09A4\u09CB!" }
];
var BEEPS = [
  { t: T.BEEP1, dur: T.BEEP_LEN, sub: "\u09A8\u09BF\u099C\u09C7\u09B0 **\u09AA\u09C1\u099F\u0995\u09BF\u09B0**" },
  { t: T.BEEP2, dur: T.BEEP_LEN, sub: "\u0986\u09AE\u09BE\u09B0 \u09A4\u09BE\u09A4\u09C7 **\u09AC\u09BE\u09B2\u099F\u09BE\u0993**" }
];
var clipEnd = (c) => c.start + c.dur;
var BEAT = 60 / T.BPM;

// src/ep/math.ts
var DEG = Math.PI / 180;
var clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;
var smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
var smoother = (t) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
var easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
var easeIn = (t) => Math.pow(clamp(t), 3);
var easeBack = (t) => {
  t = clamp(t);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
var fract = (x) => x - Math.floor(x);
var hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
var vnoise = (x) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(hash(i), hash(i + 1), smooth(f)) * 2 - 1;
};
var pulse = (t, a, b, fadeIn = 0.1, fadeOut = 0.1) => smooth((t - a) / fadeIn) * (1 - smooth((t - b) / fadeOut));
var add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var len = (a) => Math.hypot(a[0], a[1], a[2]);
var norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
var rotX = (a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [1, 0, 0, 0, c, -s, 0, s, c];
};
var rotY = (a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};
var rotZ = (a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
};
var mmul = (a, b) => {
  const o = new Array(9).fill(0);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
var mapply = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
];
var chain = (...ms) => ms.reduce((acc, m) => mmul(acc, m));
function solveIK(root, target, l1, l2, hint) {
  const d = sub(target, root);
  const maxR = l1 + l2 - 0.5;
  const minR = Math.abs(l1 - l2) + 1;
  const dist = clamp(len(d), minR, maxR);
  const dir = norm(d.every((v) => Math.abs(v) < 1e-6) ? [0, -1, 0] : d);
  const end = add(root, scale(dir, dist));
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let hp = sub(hint, scale(dir, dot(hint, dir)));
  if (len(hp) < 1e-4) hp = sub([0, 0, 1], scale(dir, dir[2]));
  hp = norm(hp);
  return { mid: add(add(root, scale(dir, a)), scale(hp, h)), end };
}
var cache = /* @__PURE__ */ new Map();
function hex(c) {
  let r = cache.get(c);
  if (r) return r;
  if (c.startsWith("rgb")) {
    const m = c.match(/[\d.]+/g) || ["0", "0", "0"];
    r = [parseFloat(m[0]), parseFloat(m[1]), parseFloat(m[2])];
    cache.set(c, r);
    return r;
  }
  const h = c.replace("#", "");
  const f = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  r = [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  cache.set(c, r);
  return r;
}
var rgbStr = (c, a = 1) => a >= 1 ? `rgb(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))})` : `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
var mixC = (a, b, t, alpha = 1) => {
  const A = hex(a), B = hex(b);
  return rgbStr([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], alpha);
};

// src/ep/lipsync.ts
var IND = { "\u0985": "S", "\u0986": "A", "\u0987": "E", "\u0988": "E", "\u0989": "O", "\u098A": "O", "\u098B": "E", "\u098F": "E", "\u0990": "E", "\u0993": "O", "\u0994": "O" };
var SIGN = { "\u09BE": "A", "\u09BF": "E", "\u09C0": "E", "\u09C1": "O", "\u09C2": "O", "\u09C3": "E", "\u09C7": "E", "\u09C8": "E", "\u09CB": "O", "\u09CC": "O" };
var LABIAL = /* @__PURE__ */ new Set(["\u09AA", "\u09AB", "\u09AC", "\u09AD", "\u09AE"]);
var isCons = (c) => c >= "\u0995" && c <= "\u09B9" || c === "\u09A1\u09BC" || c === "\u09A2\u09BC" || c === "\u09AF\u09BC";
var VIRAMA = "\u09CD";
function textToSyllables(text) {
  const out = [];
  const cs = [...text];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (IND[c]) {
      out.push({ shape: IND[c], labial: false });
      continue;
    }
    if (isCons(c)) {
      let labial = LABIAL.has(c);
      let j = i;
      while (cs[j + 1] === VIRAMA && isCons(cs[j + 2] || "")) {
        j += 2;
        labial = labial || LABIAL.has(cs[j]);
      }
      const nx = cs[j + 1];
      if (nx === VIRAMA) {
        i = j + 1;
        continue;
      }
      if (nx && SIGN[nx]) {
        out.push({ shape: SIGN[nx], labial });
        i = j + 1;
        continue;
      }
      const wordEnd = !nx || nx === " " || nx === "," || nx === "." || nx === "\u0964";
      out.push({ shape: wordEnd ? "S" : "S", labial });
      i = j;
      continue;
    }
  }
  return out;
}
var HZ = 100;
function build(clip, env, fromAudio) {
  const cum = new Float32Array(env.length + 1);
  for (let i = 0; i < env.length; i++) cum[i + 1] = cum[i] + (env[i] > 0.12 ? 1 / HZ : 0);
  return { clip, syl: textToSyllables(clip.text), env, cum, total: cum[env.length] || 1, fromAudio };
}
function fallbackEnv(clip) {
  const n = Math.floor(clip.dur * HZ);
  const e = new Float32Array(n);
  const rate = 5.2;
  for (let i = 0; i < n; i++) {
    const t = i / HZ;
    const v = 0.5 + 0.5 * Math.sin(t * rate * Math.PI * 2);
    e[i] = 0.25 + 0.6 * v * (0.6 + 0.4 * Math.sin(t * 1.7));
  }
  return e;
}
function analyseBuffer(buf) {
  const ch = buf.getChannelData(0);
  const hop = Math.floor(buf.sampleRate / HZ);
  const n = Math.floor(ch.length / hop);
  const raw = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < hop; j++) s += ch[i * hop + j] ** 2;
    raw[i] = Math.sqrt(s / hop);
    peak = Math.max(peak, raw[i]);
  }
  const out = new Float32Array(n);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const x = raw[i] / (peak || 1);
    y += (x - y) * (x > y ? 0.55 : 0.22);
    out[i] = y;
  }
  return out;
}
var LipSync = class {
  clips;
  constructor() {
    this.clips = CLIPS.map((c) => build(c, fallbackEnv(c), false));
  }
  setAudio(key, buf) {
    const i = this.clips.findIndex((c) => c.clip.key === key);
    if (i >= 0) this.clips[i] = build(this.clips[i].clip, analyseBuffer(buf), true);
  }
  /** mouth state at global time t */
  at(t) {
    for (const cl of this.clips) {
      const lt = t - cl.clip.start;
      if (lt < -0.02 || lt > cl.clip.dur + 0.15) continue;
      const idx = clamp(Math.floor(lt * HZ), 0, cl.env.length - 1);
      const e = cl.env[idx] ?? 0;
      const e2 = cl.env[clamp(idx - 8, 0, cl.env.length - 1)] ?? 0;
      const emph = clamp((e - e2) * 3);
      if (lt < 0 || lt > cl.clip.dur || e < 0.1) return { speaking: lt >= 0 && lt <= cl.clip.dur, open: 0, wide: 0, emph: 0, tone: cl.clip.tone, progress: clamp(lt / cl.clip.dur), clip: cl.clip };
      const u = clamp(cl.cum[idx] / cl.total) * cl.syl.length;
      const si = Math.min(cl.syl.length - 1, Math.floor(u));
      const fr = u - si;
      const s = cl.syl[si] || { shape: "S", labial: false };
      let open = 0.4, wide = 0;
      if (s.shape === "A") {
        open = 0.95;
        wide = 0.12;
      } else if (s.shape === "O") {
        open = 0.55;
        wide = -0.9;
      } else if (s.shape === "E") {
        open = 0.34;
        wide = 0.85;
      } else {
        open = 0.42;
        wide = -0.1;
      }
      const loud = 0.45 + 0.55 * clamp(e * 1.5);
      open *= loud;
      if (s.labial) open *= clamp((fr - 0.28) / 0.3);
      return { speaking: true, open, wide, emph, tone: cl.clip.tone, progress: clamp(lt / cl.clip.dur), clip: cl.clip };
    }
    return { speaking: false, open: 0, wide: 0, emph: 0, tone: null, progress: 0, clip: null };
  }
  /** voice envelope at global time (for beats, gestures) */
  env(t) {
    for (const cl of this.clips) {
      const lt = t - cl.clip.start;
      if (lt < 0 || lt > cl.clip.dur) continue;
      return cl.env[clamp(Math.floor(lt * HZ), 0, cl.env.length - 1)] ?? 0;
    }
    return 0;
  }
};

// src/ep/pose.ts
var BODY_DEF = {
  drop: 0,
  // crouch (px down)
  shiftX: 0,
  // pelvis lateral shift
  lean: 0,
  // torso pitch (+ forward)
  bend: 0,
  // torso side-bend
  twist: 0,
  // spine twist (yaw)
  hipTw: 0,
  // pelvis twist
  shrug: 0,
  chest: 0,
  hPitch: 0,
  // + = look down
  hYaw: 0,
  hRoll: 0,
  aAbd: 9,
  aSw: 4,
  aFl: 14,
  aTw: 0,
  aWr: 0,
  bAbd: 9,
  bSw: 4,
  bFl: 14,
  bTw: 0,
  bWr: 0,
  lift: 0,
  // root height above ground (jumps)
  tuck: 0,
  // knees tucked in flight
  gA: 1,
  gB: 1,
  gW: 1,
  // weights of gait arm swing (A,B) and gait torso motion
  grv: 0,
  // beat-groove weight
  ikAw: 0,
  ikAx: 0,
  ikAy: 900,
  ikAz: 60,
  // IK reach targets (world x, height above floor, depth)
  ikBw: 0,
  ikBx: 0,
  ikBy: 900,
  ikBz: 60
};
var FACE_DEF = {
  browAy: 0,
  browAa: 0,
  browAi: 0,
  browBy: 0,
  browBa: 0,
  browBi: 0,
  eyeA: 1,
  eyeB: 1,
  squint: 0,
  slantA: 0,
  slantB: 0,
  lookX: 0,
  lookY: 0,
  pupil: 1,
  shine: 1,
  wet: 0,
  happy: 0,
  mOpen: 0,
  mWide: 0,
  smA: 0.05,
  smB: 0.05,
  teeth: 0,
  tongue: 0,
  press: 0,
  bite: 0,
  blush: 0,
  pale: 0,
  red: 0,
  sweat: 0,
  vein: 0,
  nose: 0,
  nostril: 0,
  worry: 0,
  shades: 0,
  shadesY: 0,
  flare: 0,
  tearA: 0,
  tearB: 0,
  dropA: 0,
  dropB: 0,
  streak: 0,
  trem: 0
};
function blend(a, b, t) {
  const o = {};
  for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t);
  return o;
}
function applyEase(e, u) {
  switch (e) {
    case "lin":
      return clamp(u);
    case "out":
      return easeOut(u);
    case "in":
      return easeIn(u);
    case "back":
      return easeBack(u);
    case "snap":
      return smooth((u - 0.82) / 0.18);
    case "smoother":
      return smoother(u);
    default:
      return smooth(u);
  }
}
var Track = class {
  keys = [];
  constructor(def, keys) {
    let cur = { ...def };
    let hands = ["relaxed", "relaxed"];
    const sorted = [...keys].sort((a, b) => a.t - b.t);
    for (const k of sorted) {
      cur = { ...cur, ...k.v || {} };
      if (k.hands) hands = [k.hands[0] ?? hands[0], k.hands[1] ?? hands[1]];
      this.keys.push({ t: k.t, v: cur, ease: k.ease ?? "smooth", hands });
    }
  }
  sample(t) {
    const ks = this.keys;
    if (t <= ks[0].t) return { v: ks[0].v, hands: ks[0].hands };
    const last = ks[ks.length - 1];
    if (t >= last.t) return { v: last.v, hands: last.hands };
    let i = 0;
    while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
    const a = ks[i], b = ks[i + 1];
    const u = (t - a.t) / (b.t - a.t);
    const e = applyEase(b.ease, u);
    return { v: blend(a.v, b.v, e), hands: u > 0.55 ? b.hands : a.hands };
  }
};

// src/ep/rig.ts
var DIM = {
  hipH: 384,
  hipW: 44,
  torso: 232,
  shW: 98,
  upperArm: 118,
  foreArm: 108,
  thigh: 186,
  shin: 178,
  ankleH: 32,
  headR: 92
};
function computeSkeleton(inp) {
  const b = inp.body;
  const Rb = rotY(inp.yaw * DEG);
  const Rhip = mmul(Rb, rotY(b.hipTw * DEG));
  const Rs = chain(Rb, rotY(b.twist * DEG), rotZ(b.bend * DEG), rotX(b.lean * DEG));
  const hips = add(mapply(Rb, [b.shiftX, 0, 0]), [0, DIM.hipH - b.drop + b.lift, 0]);
  const spineTop = add(hips, mapply(Rs, [0, DIM.torso, 0]));
  const neckBase = add(spineTop, mapply(Rs, [0, 14, 0]));
  const pivot = add(neckBase, mapply(Rs, [0, 16, 4]));
  const Rh = chain(Rs, rotY(b.hYaw * DEG), rotX(b.hPitch * DEG), rotZ(b.hRoll * DEG));
  const headC = add(pivot, mapply(Rh, [0, 76, 10]));
  const shoulder = [], elbow = [], wrist = [], handDir = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const k = i === 0 ? "a" : "b";
    const abd = b[k + "Abd"], sw = b[k + "Sw"], fl = b[k + "Fl"], tw = b[k + "Tw"], wr = b[k + "Wr"];
    const sh = add(spineTop, mapply(Rs, [s * DIM.shW, -10 + b.shrug, 0]));
    const Rarm = chain(Rs, rotZ(s * abd * DEG), rotX(-sw * DEG));
    const T2 = rotY(-s * tw * DEG);
    const RT = mmul(Rarm, T2);
    const dU = mapply(Rarm, [0, -1, 0]);
    const dF = mapply(RT, [0, -Math.cos(fl * DEG), Math.sin(fl * DEG)]);
    const dH = mapply(RT, [0, -Math.cos((fl + wr) * DEG), Math.sin((fl + wr) * DEG)]);
    const elbowFK = add(sh, scale(dU, DIM.upperArm));
    const wristFK = add(elbowFK, scale(dF, DIM.foreArm));
    let el = elbowFK, wr3 = wristFK, hd = dH;
    const ik = inp.ik[i];
    if (ik && ik.w > 1e-3) {
      const tgt = [lerp(wristFK[0], ik.target[0], ik.w), lerp(wristFK[1], ik.target[1], ik.w), lerp(wristFK[2], ik.target[2], ik.w)];
      const sol = solveIK(sh, tgt, DIM.upperArm, DIM.foreArm, sub(elbowFK, sh));
      el = sol.mid;
      wr3 = sol.end;
      const fd = norm(sub(sol.end, sol.mid));
      hd = norm([lerp(dH[0], fd[0], ik.w), lerp(dH[1], fd[1], ik.w), lerp(dH[2], fd[2], ik.w)]);
    }
    shoulder.push(sh);
    elbow.push(el);
    wrist.push(wr3);
    handDir.push(hd);
  }
  const hipJ = [], knee = [], ankle = [], footU = [], footN = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const hj = add(hips, mapply(Rhip, [s * DIM.hipW, -6, 0]));
    const f = inp.feet[i];
    const Rf = rotY(f.yaw * DEG);
    const hint = mapply(Rf, [s * 0.12, 0, 1]);
    const sol = solveIK(hj, f.p, DIM.thigh, DIM.shin, hint);
    const p = f.pitch * DEG;
    hipJ.push(hj);
    knee.push(sol.mid);
    ankle.push(sol.end);
    footU.push(mapply(Rf, [0, Math.sin(p), Math.cos(p)]));
    footN.push(mapply(Rf, [0, Math.cos(p), -Math.sin(p)]));
  }
  return {
    yaw: inp.yaw,
    Rb,
    Rs,
    Rh,
    hips,
    spineTop,
    neckBase,
    pivot,
    headC,
    hipJ,
    knee,
    ankle,
    footU,
    footN,
    shoulder,
    elbow,
    wrist,
    handDir
  };
}
var STYLES = {
  sad: { D: 320, s: 0.68, lift: 30, bob: 8, flight: false, sway: 9, armAmp: 5, lean: 8, baseDrop: 8, hipTw: 3, twist: 3, elbow: 18, lat: 38, headNod: 3, shrug: -6 },
  walk: { D: 470, s: 0.62, lift: 46, bob: 13, flight: false, sway: 14, armAmp: 24, lean: 3, baseDrop: 7, hipTw: 7, twist: 8, elbow: 26, lat: 32, headNod: 2, shrug: 0 },
  strut: { D: 480, s: 0.62, lift: 52, bob: 15, flight: false, sway: 24, armAmp: 22, lean: -4, baseDrop: 8, hipTw: 11, twist: 12, elbow: 40, lat: 36, headNod: 4, shrug: 4 },
  run: { D: 800, s: 0.36, lift: 130, bob: 42, flight: true, sway: 7, armAmp: 62, lean: 20, baseDrop: 44, hipTw: 8, twist: 14, elbow: 88, lat: 24, headNod: 3, shrug: 0 }
};
var STAND_LAT = 40;
var ease2 = (v) => v * 0.45 + smooth(v) * 0.55;
function footCycle(st, ph) {
  const f = (ph % 1 + 1) % 1;
  const S = st.D * st.s;
  if (f < st.s) {
    const u = f / st.s;
    const pitch = u < 0.14 ? lerp(16, 0, u / 0.14) : u > 0.62 ? lerp(0, -32, (u - 0.62) / 0.38) : 0;
    return { x: S / 2 - S * u, y: 0, pitch, stance: true };
  }
  const v = (f - st.s) / (1 - st.s);
  return { x: -S / 2 + S * ease2(v), y: st.lift * Math.pow(Math.sin(Math.PI * v), 0.85), pitch: lerp(-32, 16, smooth(v)), stance: false };
}
function ankleHeight(pitchDeg) {
  const p = pitchDeg * DEG;
  return p >= 0 ? DIM.ankleH * Math.cos(p) + 30 * Math.sin(p) : DIM.ankleH * Math.cos(p) + 66 * Math.sin(-p);
}
function footTarget(yaw, side, lat, fx, fy, pitch, lift) {
  const Rf = rotY(yaw * DEG);
  return { p: mapply(Rf, [side * lat, ankleHeight(pitch) + fy + lift, fx]), pitch, yaw };
}
function standFeet(yaw, lift = 0, tuck = 0) {
  const mk = (s) => {
    const t = footTarget(yaw, s, STAND_LAT, 0, 0, 0, lift);
    t.p = [t.p[0], t.p[1] + tuck * 150, t.p[2]];
    t.pitch = -tuck * 30;
    return t;
  };
  return [mk(1), mk(-1)];
}
function gaitPose(styleName, phase, yaw, liftRamp, amp) {
  const st = STYLES[styleName];
  const A = footCycle(st, phase);
  const B = footCycle(st, phase + 0.5);
  const lat = lerp(STAND_LAT, st.lat, amp);
  const fa = footTarget(yaw, 1, lat, A.x, A.y * liftRamp, lerp(0, A.pitch, amp), 0);
  const fb = footTarget(yaw, -1, lat, B.x, B.y * liftRamp, lerp(0, B.pitch, amp), 0);
  const S2 = st.D * st.s / 2;
  const xnA = A.x / S2;
  const xnB = B.x / S2;
  const c = Math.cos(4 * Math.PI * (phase - st.s / 2));
  const bob = st.flight ? st.bob * (0.5 + 0.5 * c) : st.bob * (0.5 - 0.5 * c);
  const body = {
    drop: (st.baseDrop + bob) * amp,
    shiftX: st.sway * Math.sin(2 * Math.PI * phase) * amp,
    lean: st.lean * amp,
    hipTw: -st.hipTw * xnA * amp,
    twist: st.twist * xnA * amp,
    shrug: st.shrug * amp,
    aSw: -st.armAmp * xnA * amp,
    bSw: -st.armAmp * xnB * amp,
    aFl: st.elbow * amp + 10 * Math.max(0, xnA) * amp,
    bFl: st.elbow * amp + 10 * Math.max(0, xnB) * amp,
    aAbd: 4 * amp,
    bAbd: 4 * amp
  };
  return { feet: [fa, fb], body };
}
var startPhase = (styleName) => (1 + STYLES[styleName].s) / 2;

// src/ep/face.ts
var R = DIM.headR;
var TAU = Math.PI * 2;
function drawHead(ctx2, env, sk, vis, hx, hy) {
  const M = sk.Rh;
  const f = vis.face;
  const HK = 1.17;
  ctx2.save();
  ctx2.translate(hx, hy);
  ctx2.scale(HK, HK);
  ctx2.translate(-hx, -hy);
  const pr = (p) => {
    const q = mapply(M, p);
    return { x: hx + q[0] * R, y: hy - q[1] * R, z: q[2] };
  };
  const rollA = Math.atan2(M[1], M[4]);
  const facing = M[8];
  const front = facing > -0.08;
  const ell = (c, rad) => {
    const q = [[], []];
    for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 3; c2++) q[r][c2] = M[r * 3 + c2] * rad[c2];
    const A00 = q[0][0] ** 2 + q[0][1] ** 2 + q[0][2] ** 2;
    const A11 = q[1][0] ** 2 + q[1][1] ** 2 + q[1][2] ** 2;
    const A01 = q[0][0] * q[1][0] + q[0][1] * q[1][1] + q[0][2] * q[1][2];
    const tr = A00 + A11, det = A00 * A11 - A01 * A01;
    const disc = Math.sqrt(Math.max(0, (tr / 2) ** 2 - det));
    const l1 = Math.sqrt(Math.max(1e-4, tr / 2 + disc)), l2 = Math.sqrt(Math.max(1e-4, tr / 2 - disc));
    const th = 0.5 * Math.atan2(2 * A01, A00 - A11);
    const p = pr(c);
    return ellipseB(p.x, p.y, l1 * R, l2 * R, -th);
  };
  const FC = [0, -0.04, 0.1];
  const FR = [0.86, 0.97, 0.9];
  const surf = (lon, lat) => {
    const a = lon * Math.PI / 180, b = lat * Math.PI / 180;
    const ux = Math.sin(a) * Math.cos(b), uy = Math.sin(b), uz = Math.cos(a) * Math.cos(b);
    const p = pr([FC[0] + FR[0] * ux, FC[1] + FR[1] * uy, FC[2] + FR[2] * uz]);
    const n = mapply(M, [ux / FR[0], uy / FR[1], uz / FR[2]]);
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    return { x: p.x, y: p.y, nx: n[0] / l, ny: n[1] / l, nz: n[2] / l };
  };
  const place = (s, fn) => {
    ctx2.save();
    ctx2.translate(s.x, s.y);
    const d = Math.atan2(-s.ny, s.nx);
    const k = clamp(s.nz, 0.22, 1);
    ctx2.rotate(d);
    ctx2.scale(k, 1);
    ctx2.rotate(-d);
    ctx2.rotate(rollA);
    fn();
    ctx2.restore();
  };
  const jawDrop = f.mOpen * 0.16;
  const faceB = unionB(
    ell(FC, FR),
    ell([0, -0.5 - jawDrop, 0.14], [0.6, 0.52 + jawDrop * 0.6, 0.64]),
    ell([0, -0.1 - jawDrop * 0.2, 0.2], [0.8, 0.9, 0.9])
  );
  const nb = pr([0, -0.04, 0.9]), nt = pr([0, -0.2, 1.13]);
  const noseB = capsuleB(nb.x, nb.y, 0.115 * R, nt.x, nt.y, 0.1 * R);
  const faceAll = unionB(faceB, noseB);
  const hairMassB = ell([0, 0.1, -0.1], [1.05, 1.06, 1]);
  const ears = [1, -1].map((s) => {
    const p = pr([s * 0.94, -0.1, -0.02]);
    const n = mapply(M, [s, 0, 0]);
    return { s, p, nz: n[2] };
  });
  const drawEar = (e) => {
    const wv = 11 + 17 * Math.abs(e.nz);
    paint(ctx2, env, ellipseB(e.p.x, e.p.y, wv, 25, rollA), COL.skin, { sd: 5, ow: 4 });
    if (Math.abs(e.nz) > 0.45) {
      ctx2.fillStyle = env.sh(COL.skin);
      ctx2.beginPath();
      ctx2.ellipse(e.p.x + e.s * 2, e.p.y + 2, wv * 0.45, 13, rollA, 0, TAU);
      ctx2.fill();
    }
  };
  const lagX = vis.hair[0], lagY = vis.hair[1];
  const strands = [
    { b: [-0.66, 0.6, 0.35], t: [-0.9, 0.1, 0.6], r0: 0.15, r1: 0.05, lag: 0.5 },
    { b: [-0.45, 0.8, 0.5], t: [-0.55, 0.36, 0.92], r0: 0.17, r1: 0.05, lag: 0.7 },
    { b: [-0.12, 0.9, 0.42], t: [-0.2, 0.4, 0.98], r0: 0.18, r1: 0.05, lag: 0.8 },
    { b: [0.2, 0.92, 0.4], t: [0.22, 0.44, 0.98], r0: 0.18, r1: 0.05, lag: 0.85 },
    { b: [0.48, 0.82, 0.46], t: [0.55, 0.32, 0.92], r0: 0.17, r1: 0.05, lag: 0.7 },
    { b: [0.7, 0.58, 0.36], t: [0.92, 0.12, 0.6], r0: 0.15, r1: 0.05, lag: 0.5 }
  ];
  const tufts = [
    { b: [-0.32, 0.95, 0.12], t: [-0.46, 1.3, 0.2], r0: 0.2, r1: 0.04, lag: 1 },
    { b: [0.02, 1, 0.16], t: [0.08, 1.42, 0.3], r0: 0.22, r1: 0.04, lag: 1.25 },
    { b: [0.34, 0.95, 0.1], t: [0.5, 1.28, 0.2], r0: 0.2, r1: 0.04, lag: 1 },
    { b: [0.62, 0.8, -0.1], t: [0.88, 1.06, -0.05], r0: 0.17, r1: 0.04, lag: 0.8 },
    { b: [-0.62, 0.8, -0.1], t: [-0.88, 1.04, -0.05], r0: 0.17, r1: 0.04, lag: 0.8 }
  ];
  const drawStrand = (s) => {
    const b = pr(s.b), t = pr(s.t);
    const lx = lagX * s.lag, ly = lagY * s.lag;
    paint(ctx2, env, capsuleB(b.x, b.y, s.r0 * R, t.x + lx, t.y + ly, s.r1 * R), COL.hair, { sd: 5, ow: 3.5 });
  };
  const eyeCenter = [hx, hy];
  const faceDraw = () => {
    paint(ctx2, env, faceAll, COL.skin, { sd: 13 });
    const S = new Path2D();
    faceAll(S, 0, 0, 0);
    ctx2.save();
    ctx2.clip(S);
    if (f.red > 0.01) {
      ctx2.fillStyle = `rgba(255,50,30,${0.42 * f.red})`;
      ctx2.fill(S);
    }
    if (f.pale > 0.01) {
      ctx2.fillStyle = `rgba(225,235,255,${0.34 * f.pale})`;
      ctx2.fill(S);
    }
    ctx2.restore();
    features();
  };
  const features = () => {
    if (f.blush > 0.01) {
      for (const s of [1, -1]) {
        const c = surf(s * 47, -22);
        if (c.nz > 0.1) place(c, () => {
          ctx2.fillStyle = `rgba(232,70,86,${0.5 * f.blush})`;
          ctx2.beginPath();
          ctx2.ellipse(0, 0, 25, 14, 0, 0, TAU);
          ctx2.fill();
          ctx2.strokeStyle = `rgba(150,30,50,${0.55 * f.blush})`;
          ctx2.lineWidth = 2.4;
          ctx2.lineCap = "round";
          for (let i = -1; i <= 1; i++) {
            ctx2.beginPath();
            ctx2.moveTo(i * 9 - 3, 5);
            ctx2.lineTo(i * 9 + 3, -5);
            ctx2.stroke();
          }
        });
      }
    }
    if (f.worry > 0.05) {
      const c = surf(0, 40);
      if (c.nz > 0.1) place(c, () => {
        ctx2.strokeStyle = env.sh(COL.skin);
        ctx2.lineWidth = 3.2;
        ctx2.lineCap = "round";
        ctx2.globalAlpha = clamp(f.worry);
        for (let i = 0; i < 3; i++) {
          ctx2.beginPath();
          ctx2.moveTo(-26 + i * 2, -6 + i * 9);
          ctx2.quadraticCurveTo(0, -11 + i * 9, 26 - i * 2, -6 + i * 9);
          ctx2.stroke();
        }
      });
    }
    if (f.shades < 0.98 || f.shadesY > 2) {
      for (const s of [1, -1]) {
        const c = surf(s * 31, 2);
        if (c.nz > 0.1) {
          if (s === 1) eyeCenter[0] = c.x, eyeCenter[1] = c.y;
          place(c, () => drawEye(ctx2, env, s, f, s === 1 ? f.eyeA : f.eyeB, s === 1 ? f.slantA : f.slantB, vis.time));
        }
      }
    }
    for (const s of [1, -1]) {
      const c = surf(s * 31, 26);
      if (c.nz > 0.1) place(c, () => drawBrow(ctx2, s, f, s === 1 ? "A" : "B"));
    }
    {
      const c = surf(0, -15);
      if (c.nz > 0.12) place(c, () => {
        ctx2.fillStyle = env.sh(COL.skin);
        ctx2.beginPath();
        ctx2.ellipse(-env.L[0] * -4, 9, 14 + f.nostril * 3, 7, 0, 0, TAU);
        ctx2.fill();
        ctx2.strokeStyle = env.outline;
        ctx2.lineWidth = 3.4;
        ctx2.lineCap = "round";
        ctx2.beginPath();
        ctx2.moveTo(-9, 11 - f.nose * 4);
        ctx2.quadraticCurveTo(0, 17 - f.nose * 5, 9, 11 - f.nose * 4);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.moveTo(-3, -16);
        ctx2.quadraticCurveTo(-7, -2, -8, 8);
        ctx2.stroke();
        if (f.nose > 0.1) {
          ctx2.lineWidth = 3;
          ctx2.globalAlpha = clamp(f.nose);
          ctx2.beginPath();
          ctx2.moveTo(-12, -9);
          ctx2.quadraticCurveTo(0, -14, 12, -9);
          ctx2.stroke();
        }
      });
    }
    const mc = surf(0, -47);
    mouthPos[0] = mc.x;
    mouthPos[1] = mc.y;
    if (mc.nz > 0.05) place(mc, () => drawMouth(ctx2, env, f));
    if (f.vein > 0.05) {
      const c = surf(64, 30);
      if (c.nz > 0.1) place(c, () => {
        ctx2.strokeStyle = "#d9242f";
        ctx2.lineWidth = 4.2;
        ctx2.lineCap = "round";
        ctx2.globalAlpha = clamp(f.vein);
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2 + 0.4;
          ctx2.beginPath();
          ctx2.arc(Math.cos(a) * 11, Math.sin(a) * 11, 9, a + 2.2, a + 4.2);
          ctx2.stroke();
        }
      });
    }
    if (f.sweat > 0.05) {
      const c = surf(-66, 26);
      if (c.nz > 0.1) place(c, () => {
        for (let i = 0; i < 2; i++) {
          const k = (vis.time * (0.9 + i * 0.4) + i * 0.5) % 1;
          ctx2.globalAlpha = clamp(f.sweat) * (1 - k * k);
          tearDrop(ctx2, -4 + i * 15, -16 + k * 66 + i * 12, 0.9);
        }
      });
    }
    for (const s of [1, -1]) {
      const tv = s === 1 ? f.tearA : f.tearB;
      if (tv > 0.01 || f.streak > 0.02) {
        const c = surf(s * 31, 2);
        if (c.nz > 0.1) place(c, () => {
          const yEnd = 108;
          const e = clamp(tv);
          if (f.streak > 0.02) {
            ctx2.strokeStyle = `rgba(190,228,255,${0.6 * f.streak})`;
            ctx2.lineWidth = 3.4;
            ctx2.lineCap = "round";
            ctx2.beginPath();
            ctx2.moveTo(s * 2, 24);
            ctx2.quadraticCurveTo(s * 8, 60, s * 4, yEnd - 4);
            ctx2.stroke();
          }
          if (tv > 0.01 && tv < 1.02) {
            const y = 24 + (yEnd - 24) * (e * e * (3 - 2 * e) * 0.6 + e * 0.4);
            const x = s * (2 + 6 * Math.sin(e * 3));
            ctx2.strokeStyle = "rgba(190,228,255,0.55)";
            ctx2.lineWidth = 3.2;
            ctx2.lineCap = "round";
            ctx2.beginPath();
            ctx2.moveTo(s * 2, 24);
            ctx2.quadraticCurveTo(s * 8, (24 + y) / 2, x, y);
            ctx2.stroke();
            tearDrop(ctx2, x, y, 1.15 - 0.25 * e);
          }
        });
      }
    }
  };
  const mouthPos = [hx, hy];
  const chinP = pr([0, -1.04 - jawDrop * 0.4, 0.45]);
  const chin = [chinP.x, chinP.y];
  if (front) {
    paint(ctx2, env, hairMassB, COL.hair, { sd: 14 });
    for (const e of ears) if (e.p.z < 0.05) drawEar(e);
    faceDraw();
    if (f.shades > 0.01) drawShades(ctx2, env, f, surf, pr, ears, M);
    for (const e of ears) if (e.p.z >= 0.05) drawEar(e);
    const all = [...strands, ...tufts].map((s) => ({ s, z: pr(s.b)["z"] }));
    all.sort((a, b) => a.z - b.z);
    for (const a of all) if (a.z > -0.35) drawStrand(a.s);
  } else {
    faceDraw();
    for (const e of ears) drawEar(e);
    paint(ctx2, env, hairMassB, COL.hair, { sd: 14 });
    for (const s of tufts) drawStrand(s);
    const sw = pr([0.15, 0.2, -0.98]);
    ctx2.strokeStyle = env.sh(COL.hair);
    ctx2.lineWidth = 4;
    ctx2.lineCap = "round";
    ctx2.beginPath();
    ctx2.arc(sw.x, sw.y, 26, 0.4, 4.3);
    ctx2.stroke();
  }
  for (const [i, dv] of [f.dropA, f.dropB].entries()) {
    if (dv > 0.5) {
      const s = i === 0 ? 1 : -1;
      ctx2.save();
      ctx2.globalAlpha = clamp(1 - dv / 420);
      ctx2.translate(chin[0] + s * 9, chin[1] + dv);
      tearDrop(ctx2, 0, 0, 1.2);
      ctx2.restore();
    }
  }
  ctx2.restore();
  const tf = (p) => [hx + (p[0] - hx) * HK, hy + (p[1] - hy) * HK];
  return { mouth: tf(mouthPos), chin: tf(chin), eye: tf(eyeCenter) };
}
function tearDrop(ctx2, x, y, k) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.scale(k, k);
  ctx2.beginPath();
  ctx2.moveTo(0, -12);
  ctx2.bezierCurveTo(8, -2, 10, 4, 10, 7);
  ctx2.arc(0, 7, 10, 0, Math.PI, false);
  ctx2.bezierCurveTo(-10, 4, -8, -2, 0, -12);
  ctx2.closePath();
  ctx2.fillStyle = "rgba(168,214,255,0.95)";
  ctx2.fill();
  ctx2.strokeStyle = "#2b4a78";
  ctx2.lineWidth = 2.6;
  ctx2.stroke();
  ctx2.fillStyle = "rgba(255,255,255,0.95)";
  ctx2.beginPath();
  ctx2.ellipse(-3.5, 4, 2.6, 4, 0.3, 0, TAU);
  ctx2.fill();
  ctx2.restore();
}
function drawEye(ctx2, env, s, f, open, slant, time) {
  const EW = 22, EH = 27;
  const o = clamp(open, 0, 1.25);
  const sq = f.squint;
  const happy = f.happy;
  ctx2.lineCap = "round";
  ctx2.lineJoin = "round";
  if (o < 0.1 || happy > 0.75) {
    ctx2.strokeStyle = env.outline;
    ctx2.lineWidth = 6;
    ctx2.beginPath();
    const arch = happy > 0.5 ? -15 * happy : 9;
    ctx2.moveTo(-EW, 2 + slant * 0.3 * s * -1);
    ctx2.quadraticCurveTo(0, 2 + arch, EW, 2 + slant * 0.3 * s);
    ctx2.stroke();
    if (f.wet > 0.3) {
      ctx2.strokeStyle = `rgba(190,228,255,${0.8 * f.wet})`;
      ctx2.lineWidth = 3;
      ctx2.beginPath();
      ctx2.moveTo(-EW * 0.7, 10);
      ctx2.quadraticCurveTo(0, 10 + arch, EW * 0.7, 10);
      ctx2.stroke();
    }
    return;
  }
  const open1 = Math.min(o, 1);
  const lidTop = (x) => -EH + (1 - open1) * 2 * EH * 0.92 + slant * (-s * x / EW) + (1 - happy) * 0 - Math.max(0, o - 1) * 8;
  const lidBot = (x) => EH - sq * EH * 0.62 + happy * 0 - Math.abs(x) * 0;
  const ellTop = (x) => -EH * Math.sqrt(Math.max(0, 1 - (x / EW) ** 2));
  const ellBot = (x) => EH * Math.sqrt(Math.max(0, 1 - (x / EW) ** 2));
  const E = new Path2D();
  E.ellipse(0, 0, EW, EH, 0, 0, TAU);
  ctx2.save();
  ctx2.clip(E);
  ctx2.fillStyle = "#fbfaf6";
  ctx2.fillRect(-EW - 2, -EH - 2, EW * 2 + 4, EH * 2 + 4);
  const ix = clamp(f.lookX, -1, 1) * 8.5, iy = clamp(f.lookY, -1, 1) * 8;
  ctx2.fillStyle = "#4a2a17";
  ctx2.beginPath();
  ctx2.arc(ix, iy, 15, 0, TAU);
  ctx2.fill();
  ctx2.fillStyle = "#7a4a26";
  ctx2.beginPath();
  ctx2.arc(ix, iy + 4, 11.5, 0.15, Math.PI - 0.15);
  ctx2.fill();
  ctx2.fillStyle = "#0a0608";
  ctx2.beginPath();
  ctx2.arc(ix, iy, 7.2 * clamp(f.pupil, 0.35, 1.6), 0, TAU);
  ctx2.fill();
  const sh = clamp(f.shine, 0, 1.3);
  if (sh > 0.02) {
    ctx2.fillStyle = `rgba(255,255,255,${clamp(sh)})`;
    ctx2.beginPath();
    ctx2.arc(ix + env.L[0] * 6.2, iy + env.L[1] * 6.2, 4.8 * sh, 0, TAU);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(ix - env.L[0] * 5, iy - env.L[1] * 5 + 2, 2.4 * sh, 0, TAU);
    ctx2.fill();
    if (sh > 1.05) {
      ctx2.beginPath();
      ctx2.arc(ix - 2, iy + 4, 3.2, 0, TAU);
      ctx2.fill();
    }
  }
  if (f.wet > 0.02) {
    ctx2.fillStyle = `rgba(170,214,255,${0.62 * f.wet})`;
    ctx2.beginPath();
    ctx2.ellipse(0, lidBot(0) - 2, EW, 8 + 6 * f.wet, 0, 0, TAU);
    ctx2.fill();
    ctx2.fillStyle = `rgba(255,255,255,${0.9 * f.wet})`;
    ctx2.beginPath();
    ctx2.ellipse(-8, lidBot(0) - 8, 6, 2.2, -0.1, 0, TAU);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(ix + 5, iy + 8, 2.2 + 2 * f.wet, 0, TAU);
    ctx2.fill();
  }
  const skin = env.c(COL.skin);
  ctx2.fillStyle = skin;
  ctx2.beginPath();
  ctx2.moveTo(-EW - 3, -EH - 6);
  for (let i = 0; i <= 12; i++) {
    const x = -EW - 3 + (EW * 2 + 6) * i / 12;
    ctx2.lineTo(x, lidTop(x));
  }
  ctx2.lineTo(EW + 3, -EH - 6);
  ctx2.closePath();
  ctx2.fill();
  if (sq > 0.02) {
    ctx2.beginPath();
    ctx2.moveTo(-EW - 3, EH + 6);
    for (let i = 0; i <= 12; i++) {
      const x = -EW - 3 + (EW * 2 + 6) * i / 12;
      ctx2.lineTo(x, lidBot(x));
    }
    ctx2.lineTo(EW + 3, EH + 6);
    ctx2.closePath();
    ctx2.fill();
  }
  ctx2.restore();
  ctx2.strokeStyle = env.outline;
  ctx2.lineWidth = 6.2;
  ctx2.beginPath();
  for (let i = 0; i <= 14; i++) {
    const x = -EW + EW * 2 * i / 14;
    const y = Math.max(lidTop(x), ellTop(x));
    if (i === 0) ctx2.moveTo(x, y);
    else ctx2.lineTo(x, y);
  }
  ctx2.stroke();
  ctx2.lineWidth = 5;
  ctx2.beginPath();
  ctx2.moveTo(s * EW, Math.max(lidTop(s * EW), ellTop(s * EW)) + 1);
  ctx2.lineTo(s * (EW + 6), lidTop(s * EW) - 4 - (1 - open1) * 2);
  ctx2.stroke();
  ctx2.lineWidth = 3.4;
  ctx2.beginPath();
  for (let i = 0; i <= 14; i++) {
    const x = -EW * 0.92 + EW * 1.84 * i / 14;
    const y = Math.min(lidBot(x), ellBot(x));
    if (i === 0) ctx2.moveTo(x, y);
    else ctx2.lineTo(x, y);
  }
  ctx2.stroke();
  void time;
}
function drawBrow(ctx2, s, f, side) {
  const y = side === "A" ? f.browAy : f.browBy;
  const a = side === "A" ? f.browAa : f.browBa;
  const inn = side === "A" ? f.browAi : f.browBi;
  ctx2.save();
  ctx2.translate(0, -y);
  ctx2.rotate(-s * a * (Math.PI / 180));
  const xi = -s * 27, xo = s * 27;
  const yi = -inn, yo = 0;
  ctx2.fillStyle = COL.hair;
  ctx2.beginPath();
  ctx2.moveTo(xi, yi - 5);
  ctx2.quadraticCurveTo(0, -13 + (yi + yo) / 2, xo, yo - 3);
  ctx2.lineTo(xo, yo + 2);
  ctx2.quadraticCurveTo(0, -1 + (yi + yo) / 2, xi, yi + 6);
  ctx2.closePath();
  ctx2.fill();
  ctx2.restore();
}
function drawMouth(ctx2, env, f) {
  const open = clamp(f.mOpen, 0, 1.2);
  const wide = f.mWide;
  const hw = wide >= 0 ? 24 * (1 + 0.38 * wide) : 24 * (1 + 0.58 * wide);
  const yA = -f.smA * 12 + f.press * 1, yB = -f.smB * 12 + f.press * 1;
  const mean = (yA + yB) / 2;
  const avgSm = (f.smA + f.smB) / 2;
  ctx2.lineCap = "round";
  ctx2.lineJoin = "round";
  if (open < 0.06) {
    const ym = mean + 10 * clamp(avgSm, -1, 1) * (1 - f.press * 0.85);
    ctx2.strokeStyle = env.outline;
    ctx2.lineWidth = 5.2 + f.press * 1.4;
    ctx2.beginPath();
    ctx2.moveTo(-hw, yB);
    ctx2.quadraticCurveTo(0, ym + (yA + yB) * 0, hw, yA);
    ctx2.stroke();
    if (f.bite > 0.1) {
      ctx2.fillStyle = "#fbfaf6";
      ctx2.strokeStyle = env.outline;
      ctx2.lineWidth = 3;
      ctx2.beginPath();
      ctx2.roundRect(-11, ym - 6, 22, 11, 3);
      ctx2.fill();
      ctx2.stroke();
    }
    if (avgSm > 0.35) {
      ctx2.lineWidth = 3.4;
      ctx2.strokeStyle = env.sh(COL.skin);
      for (const s of [1, -1]) {
        ctx2.beginPath();
        ctx2.arc(s * (hw + 8), (s === 1 ? yA : yB) - 2, 11, s === 1 ? -0.9 : Math.PI - 2.2, s === 1 ? 0.9 : Math.PI + 0.9, s !== 1);
        ctx2.stroke();
      }
    }
    return;
  }
  const openH = 34 * open;
  const yU = mean - 3 - 3 * (1 - open) + (avgSm < 0 ? 3 : 0);
  const yL = mean + openH * 1.8;
  const P = new Path2D();
  P.moveTo(-hw, yB);
  P.quadraticCurveTo(0, yU * 1.2, hw, yA);
  P.quadraticCurveTo(0, yL, -hw, yB);
  P.closePath();
  ctx2.save();
  ctx2.clip(P);
  ctx2.fillStyle = env.c(COL.mouth);
  ctx2.fillRect(-hw - 5, -60, hw * 2 + 10, 150);
  if (f.teeth > 0.02 || open > 0.25) {
    const th = 8 + 12 * clamp(f.teeth);
    ctx2.fillStyle = "#fbfaf6";
    ctx2.beginPath();
    ctx2.moveTo(-hw, yB - 6);
    ctx2.lineTo(hw, yA - 6);
    ctx2.lineTo(hw, yA + th * 0.6);
    ctx2.quadraticCurveTo(0, yU * 1.2 + th * 1.3, -hw, yB + th * 0.6);
    ctx2.closePath();
    ctx2.fill();
    ctx2.strokeStyle = "rgba(40,20,30,0.35)";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.moveTo(0, yU * 1.2 - 2);
    ctx2.lineTo(0, yU * 1.2 + th * 1.2);
    ctx2.stroke();
  }
  ctx2.fillStyle = env.c(COL.tongue);
  ctx2.beginPath();
  ctx2.ellipse(0, mean + openH * 1.25, hw * 0.55, 8 + openH * 0.32 + f.tongue * 8, 0, 0, TAU);
  ctx2.fill();
  ctx2.restore();
  ctx2.strokeStyle = env.outline;
  ctx2.lineWidth = 5;
  ctx2.stroke(P);
}
function drawShades(ctx2, env, f, surf, pr, ears, M) {
  const mid = surf(0, 0);
  const rollA = Math.atan2(M[1], M[4]);
  const lift = f.shadesY;
  const a = clamp(f.shades);
  ctx2.save();
  ctx2.globalAlpha = a;
  for (const e of ears) {
    const s = surf(e.s * 31, 0);
    if (s.nz > -0.4) {
      ctx2.strokeStyle = env.outline;
      ctx2.lineWidth = 7;
      ctx2.lineCap = "round";
      const lx = s.x + e.s * 31 * 0, ly = s.y - lift;
      ctx2.beginPath();
      ctx2.moveTo(lx + e.s * 6, ly - 2);
      ctx2.lineTo(e.p.x, e.p.y - 8 - lift);
      ctx2.stroke();
    }
  }
  for (const s of [1, -1]) {
    const c = surf(s * 31, -1);
    if (c.nz < 0.08) continue;
    ctx2.save();
    ctx2.translate(c.x, c.y - lift);
    const d = Math.atan2(-c.ny, c.nx);
    const k = clamp(c.nz, 0.22, 1);
    ctx2.rotate(d);
    ctx2.scale(k, 1);
    ctx2.rotate(-d);
    ctx2.rotate(rollA + (lift > 1 ? Math.sin(lift * 0.02) * 0.3 : 0));
    const lens = polyB([[-35, -22], [35, -24], [34, 6], [18, 24], [-18, 24], [-35, 8]], true);
    paint(ctx2, env, lens, COL.lens, { sd: 4, ow: 5, shadowHex: "#1d1a30", rim: false });
    ctx2.fillStyle = "rgba(255,255,255,0.88)";
    ctx2.beginPath();
    ctx2.moveTo(-24, -14);
    ctx2.lineTo(-10, -14);
    ctx2.lineTo(-22, 8);
    ctx2.lineTo(-30, 8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = "rgba(255,255,255,0.55)";
    ctx2.beginPath();
    ctx2.moveTo(-4, -14);
    ctx2.lineTo(1, -14);
    ctx2.lineTo(-11, 8);
    ctx2.lineTo(-16, 8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
  }
  const b1 = surf(-6, -1), b2 = surf(6, -1);
  if (b1.nz > 0.3) {
    ctx2.strokeStyle = env.outline;
    ctx2.lineWidth = 7;
    ctx2.lineCap = "round";
    ctx2.beginPath();
    ctx2.moveTo(b1.x, b1.y - lift - 8);
    ctx2.lineTo(b2.x, b2.y - lift - 8);
    ctx2.stroke();
  }
  if (f.flare > 0.02) {
    const c = surf(-31, -10);
    ctx2.translate(c.x - 6, c.y - 8 - lift);
    ctx2.fillStyle = `rgba(255,255,255,${clamp(f.flare)})`;
    const L = 46 * f.flare;
    ctx2.beginPath();
    ctx2.moveTo(0, -L);
    ctx2.quadraticCurveTo(4, -4, L, 0);
    ctx2.quadraticCurveTo(4, 4, 0, L);
    ctx2.quadraticCurveTo(-4, 4, -L, 0);
    ctx2.quadraticCurveTo(-4, -4, 0, -L);
    ctx2.fill();
  }
  ctx2.restore();
  void mid;
  void lerp;
}

// src/ep/draw.ts
function makeEnv(o = {}) {
  const L = o.L ?? [-0.86, -0.5];
  const n = Math.hypot(L[0], L[1]);
  const mul = o.mul ?? [1, 1, 1];
  const addc = o.add ?? [0, 0, 0];
  return {
    L: [L[0] / n, L[1] / n],
    mul,
    add: addc,
    rim: o.rim ?? null,
    rimW: o.rimW ?? 5,
    outline: "#120d16",
    ow: o.ow ?? 5,
    c(h) {
      const b = hex(h);
      return rgbStr([b[0] * mul[0] + addc[0], b[1] * mul[1] + addc[1], b[2] * mul[2] + addc[2]]);
    },
    sh(h) {
      const b = hex(h);
      return rgbStr([b[0] * 0.66 * mul[0] + addc[0] * 0.6, b[1] * 0.62 * mul[1] + addc[1] * 0.6, b[2] * 0.78 * mul[2] + addc[2] * 0.7]);
    }
  };
}
var COL = {
  skin: "#c98558",
  hair: "#1c1826",
  hoodie: "#f6ab2c",
  pants: "#34498f",
  shoe: "#f5f2ea",
  sole: "#d8392f",
  gold: "#ffd23f",
  lens: "#0c0b14",
  mouth: "#4a0f1a",
  tongue: "#e0607a",
  cream: "#f3eee2",
  white: "#ffffff"
};
var TAU2 = Math.PI * 2;
function ellipseB(x, y, rx, ry, rot = 0) {
  return (p, ox, oy, g2) => {
    p.moveTo(x + ox + (rx + g2) * Math.cos(rot), y + oy + (rx + g2) * Math.sin(rot));
    p.ellipse(x + ox, y + oy, rx + g2, ry + g2, rot, 0, TAU2, true);
  };
}
function capsuleB(x1, y1, r1, x2, y2, r2) {
  return (p, ox, oy, g2) => {
    const ax = x1 + ox, ay = y1 + oy, bx = x2 + ox, by = y2 + oy;
    const R1 = r1 + g2, R2 = r2 + g2;
    p.moveTo(ax + R1, ay);
    p.arc(ax, ay, R1, 0, TAU2, true);
    p.moveTo(bx + R2, by);
    p.arc(bx, by, R2, 0, TAU2, true);
    const dx = bx - ax, dy = by - ay;
    const L = Math.hypot(dx, dy);
    if (L < 0.5) return;
    const th = Math.atan2(dy, dx);
    const a = Math.acos(clamp((R1 - R2) / L, -1, 1));
    const p1 = [ax + R1 * Math.cos(th + a), ay + R1 * Math.sin(th + a)];
    const p2 = [bx + R2 * Math.cos(th + a), by + R2 * Math.sin(th + a)];
    const p3 = [bx + R2 * Math.cos(th - a), by + R2 * Math.sin(th - a)];
    const p4 = [ax + R1 * Math.cos(th - a), ay + R1 * Math.sin(th - a)];
    polyPath(p, [p1, p2, p3, p4]);
  };
}
function polyPath(p, pts) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  const q = A > 0 ? [...pts].reverse() : pts;
  p.moveTo(q[0][0], q[0][1]);
  for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]);
  p.closePath();
}
function smoothClosed(p, pts) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  const q = A > 0 ? [...pts].reverse() : pts;
  const n = q.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(q[n - 1], q[0]);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(q[i], q[(i + 1) % n]);
    p.quadraticCurveTo(q[i][0], q[i][1], m[0], m[1]);
  }
  p.closePath();
}
function polyB(pts, smoothed = false) {
  return (p, ox, oy, g2) => {
    let cx = 0, cy = 0;
    for (const q of pts) {
      cx += q[0];
      cy += q[1];
    }
    cx /= pts.length;
    cy /= pts.length;
    const out = pts.map((q) => {
      const dx = q[0] - cx, dy = q[1] - cy;
      const l = Math.hypot(dx, dy) || 1;
      return [q[0] + ox + dx / l * g2, q[1] + oy + dy / l * g2];
    });
    if (smoothed) smoothClosed(p, out);
    else polyPath(p, out);
  };
}
function unionB(...bs) {
  return (p, ox, oy, g2) => {
    for (const b of bs) b(p, ox, oy, g2);
  };
}
function paint(ctx2, env, build2, base2, o = {}) {
  const ow = o.ow ?? env.ow;
  if (!o.noOutline) {
    const po = new Path2D();
    build2(po, 0, 0, ow);
    ctx2.fillStyle = env.outline;
    ctx2.fill(po);
  }
  const S = new Path2D();
  build2(S, 0, 0, 0);
  if (o.flat) {
    ctx2.fillStyle = env.c(base2);
    ctx2.fill(S);
    return;
  }
  ctx2.save();
  ctx2.clip(S);
  if (env.rim && o.rim !== false) {
    ctx2.fillStyle = env.rim;
    ctx2.fill(S);
    ctx2.translate(-env.L[0] * env.rimW, -env.L[1] * env.rimW);
  }
  ctx2.fillStyle = o.shadowHex ? env.c(o.shadowHex) : env.sh(base2);
  ctx2.fill(S);
  const sd = o.sd ?? 8;
  const T2 = new Path2D();
  build2(T2, env.L[0] * sd, env.L[1] * sd, 0);
  ctx2.fillStyle = env.c(base2);
  ctx2.fill(T2);
  ctx2.restore();
}
function drawHand(ctx2, env, x, y, ang, flip, type, sc = 1) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.rotate(ang);
  ctx2.scale(sc, flip * sc);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const lx = env.L[0] * ca + env.L[1] * sa;
  const ly = (-env.L[0] * sa + env.L[1] * ca) * flip;
  const e2 = { ...env, L: [lx, ly], ow: env.ow * 0.8, rimW: env.rimW * 0.8 };
  const k = COL.skin;
  const fingers = (list, r) => {
    for (const f of list) paint(ctx2, e2, capsuleB(f[0], f[1], r, f[2], f[3], r * 0.92), k, { sd: 3, ow: 3.5 });
  };
  switch (type) {
    case "fist":
    case "grip": {
      paint(ctx2, e2, ellipseB(20, 0, 22, 19), k, { sd: 5 });
      ctx2.strokeStyle = env.outline;
      ctx2.lineWidth = 3;
      ctx2.lineCap = "round";
      for (const yy of [-9, 0, 9]) {
        ctx2.beginPath();
        ctx2.moveTo(26, yy);
        ctx2.lineTo(37, yy + 1);
        ctx2.stroke();
      }
      paint(ctx2, e2, capsuleB(10, -12, 7.5, 28, -14, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    case "point": {
      paint(ctx2, e2, ellipseB(14, 2, 18, 16), k, { sd: 5 });
      fingers([[24, 10, 33, 12], [20, 16, 29, 18]], 6.5);
      paint(ctx2, e2, capsuleB(10, -12, 7, 26, -12, 6), k, { sd: 3, ow: 3.5 });
      paint(ctx2, e2, capsuleB(22, -4, 7.5, 68, -4, 5.6), k, { sd: 3, ow: 3.5 });
      break;
    }
    case "open": {
      paint(ctx2, e2, ellipseB(18, 0, 20, 18), k, { sd: 5 });
      fingers([[30, -12, 56, -20], [34, -4, 62, -6], [34, 5, 60, 8], [30, 13, 52, 22]], 6.4);
      paint(ctx2, e2, capsuleB(10, -14, 7.5, 28, -34, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    case "flat": {
      paint(ctx2, e2, ellipseB(18, 0, 20, 18), k, { sd: 5 });
      fingers([[30, -12, 62, -12], [34, -4, 66, -4], [34, 4, 64, 4], [30, 12, 56, 12]], 6.2);
      paint(ctx2, e2, capsuleB(10, -14, 7.5, 34, -18, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    default: {
      paint(ctx2, e2, ellipseB(20, 0, 21, 16), k, { sd: 5 });
      fingers([[32, -7, 46, -2], [34, 0, 49, 7], [31, 7, 43, 14]], 6.4);
      paint(ctx2, e2, capsuleB(10, -12, 7, 28, -16, 6.2), k, { sd: 3, ow: 3.5 });
    }
  }
  ctx2.restore();
}
var P2 = (rx, ry, v) => [rx + v[0], ry - v[1]];
function drawGroundShadow(ctx2, env, sk, rx, ry, strength = 1) {
  const proj = (v) => [rx + v[0] - env.L[0] * v[1] * 0.62, ry + v[2] * 0.3 + v[1] * 0.1];
  const body = new Path2D();
  const cap = (a, b, r) => {
    const A = proj(a), B = proj(b);
    capsuleB(A[0], A[1], r * 0.55, B[0], B[1], r * 0.55)(body, 0, 0, 0);
  };
  const padd = (a, dy) => [a[0], Math.max(0, a[1] + dy), a[2]];
  for (let i = 0; i < 2; i++) {
    cap(sk.hipJ[i], sk.knee[i], 32);
    cap(sk.knee[i], sk.ankle[i], 26);
    cap(sk.ankle[i], padd(sk.ankle[i], 0), 30);
    cap(sk.shoulder[i], sk.elbow[i], 26);
    cap(sk.elbow[i], sk.wrist[i], 22);
  }
  cap(sk.hips, sk.spineTop, 88);
  cap(sk.headC, sk.headC, 90);
  ctx2.save();
  ctx2.fillStyle = `rgba(6,8,24,${0.3 * strength})`;
  ctx2.fill(body);
  for (let i = 0; i < 2; i++) {
    const a = sk.ankle[i];
    const h = Math.max(0, a[1] - DIM.ankleH);
    const k = clamp(1 - h / 110);
    const u = sk.footU[i];
    const cx = rx + a[0] + u[0] * 22, cy = ry + a[2] * 0.3 + 2;
    ctx2.fillStyle = `rgba(4,4,16,${0.55 * k * strength})`;
    ctx2.beginPath();
    ctx2.ellipse(cx, cy, 50 * (0.6 + 0.4 * k), 12 * (0.6 + 0.4 * k), 0, 0, TAU2);
    ctx2.fill();
  }
  ctx2.restore();
}
function drawCharacter(ctx2, env, sk, vis) {
  const { rx, ry } = vis;
  const Rs = sk.Rs;
  const out = { hand: [[0, 0], [0, 0]], handAng: [0, 0], head: [0, 0], mouth: [0, 0], chin: [0, 0], eyeL: [0, 0] };
  const items = [];
  const fz = Rs[8];
  for (let i = 0; i < 2; i++) {
    const hj = P2(rx, ry, sk.hipJ[i]), kn = P2(rx, ry, sk.knee[i]), an = P2(rx, ry, sk.ankle[i]);
    const z = (sk.hipJ[i][2] + sk.knee[i][2] + sk.ankle[i][2]) / 3;
    items.push({
      z: z - 4,
      draw: () => {
        paint(ctx2, env, unionB(capsuleB(hj[0], hj[1], 38, kn[0], kn[1], 31), capsuleB(kn[0], kn[1], 31, an[0], an[1], 23)), COL.pants, { sd: 13 });
        const bend = Math.hypot((hj[0] - kn[0]) * 0 + (kn[0] - an[0]) - (hj[0] - kn[0]), kn[1] - an[1] - (hj[1] - kn[1]));
        if (bend > 40) {
          ctx2.strokeStyle = env.sh(COL.pants);
          ctx2.lineWidth = 4;
          ctx2.lineCap = "round";
          ctx2.beginPath();
          ctx2.arc(kn[0], kn[1], 24, 0.2, 1.1 + Math.min(bend / 200, 1));
          ctx2.stroke();
        }
        const u = sk.footU[i], n = sk.footN[i], A = sk.ankle[i];
        const at = (du, dn) => P2(rx, ry, add(A, add(scale(u, du), scale(n, dn))));
        const h1 = at(-14, -8), t1 = at(50, -9);
        const s1 = at(-12, -25), s2 = at(52, -25);
        paint(ctx2, env, capsuleB(s1[0], s1[1], 8, s2[0], s2[1], 8), COL.sole, { sd: 3, ow: 4 });
        paint(ctx2, env, capsuleB(h1[0], h1[1], 21, t1[0], t1[1], 18.5), COL.shoe, { sd: 8 });
        const l1 = at(8, 10), l2 = at(34, 6);
        ctx2.strokeStyle = env.sh(COL.shoe);
        ctx2.lineWidth = 3.2;
        ctx2.lineCap = "round";
        for (let q = 0; q < 2; q++) {
          ctx2.beginPath();
          ctx2.moveTo(l1[0] + q * (l2[0] - l1[0]) * 0.5, l1[1] + q * (l2[1] - l1[1]) * 0.5 - 4);
          ctx2.lineTo(l1[0] + q * (l2[0] - l1[0]) * 0.5 + 9, l1[1] + q * (l2[1] - l1[1]) * 0.5 + 3);
          ctx2.stroke();
        }
      }
    });
  }
  const lv = [
    [1.03, 60, 48],
    [0.94, 106, 58],
    [0.74, 104, 64],
    [0.46, 93 + vis.breath * 3, 60],
    [0.14, 93, 60],
    [-0.1, 99, 62]
  ];
  const cen = (k) => P2(rx, ry, add(sk.hips, mapply(Rs, [0, k * DIM.torso, 0])));
  const hw = lv.map((q) => Math.hypot(q[1] * Rs[0], q[2] * Rs[2]));
  const ctr = lv.map((q) => cen(q[0]));
  const rightPts = lv.map((_, i) => [ctr[i][0] + hw[i], ctr[i][1]]);
  const leftPts = lv.map((_, i) => [ctr[i][0] - hw[i], ctr[i][1]]);
  const botC = [ctr[5][0], ctr[5][1] + 12];
  const topC = [ctr[0][0], ctr[0][1] - 10];
  const torsoPts = [...rightPts, botC, ...[...leftPts].reverse(), topC];
  const torsoB = polyB(torsoPts, true);
  items.push({
    z: 0,
    draw: () => {
      paint(ctx2, env, torsoB, COL.hoodie, { sd: 22 });
      const S = new Path2D();
      torsoB(S, 0, 0, 0);
      ctx2.save();
      ctx2.clip(S);
      const hemY0 = ctr[4][1] + 6, hemY1 = ctr[5][1] + 30;
      ctx2.fillStyle = env.sh(COL.hoodie);
      ctx2.fillRect(Math.min(...leftPts.map((q) => q[0])) - 5, hemY0 + 6, 400, hemY1 - hemY0);
      ctx2.restore();
      const fa = clamp((fz - 0.12) / 0.4);
      const lp = (v) => P2(rx, ry, add(sk.hips, mapply(Rs, v)));
      if (fa > 0.01) {
        ctx2.save();
        ctx2.globalAlpha = fa;
        const pk = [lp([-66, 74, 62]), lp([66, 74, 62]), lp([82, 22, 60]), lp([-82, 22, 60])];
        ctx2.strokeStyle = env.sh(COL.hoodie);
        ctx2.lineWidth = 5;
        ctx2.lineJoin = "round";
        ctx2.beginPath();
        ctx2.moveTo(pk[0][0], pk[0][1]);
        for (let i = 1; i < 4; i++) ctx2.lineTo(pk[i][0], pk[i][1]);
        ctx2.stroke();
        const z0 = lp([0, 212, 62]), z1 = lp([0, 80, 66]);
        ctx2.beginPath();
        ctx2.moveTo(z0[0], z0[1]);
        ctx2.lineTo(z1[0], z1[1]);
        ctx2.stroke();
        for (const sx of [-1, 1]) {
          const a = lp([sx * 24, 212, 64]);
          const b = lp([sx * 26, 148, 72]);
          const bx = b[0] + vis.swing[0] * 0.6 * (sx > 0 ? 1 : 0.8), by = b[1] + Math.abs(vis.swing[1]) * 0.3;
          ctx2.strokeStyle = env.outline;
          ctx2.lineWidth = 8;
          ctx2.beginPath();
          ctx2.moveTo(a[0], a[1]);
          ctx2.quadraticCurveTo((a[0] + bx) / 2 + sx * 3, (a[1] + by) / 2, bx, by);
          ctx2.stroke();
          ctx2.strokeStyle = env.c(COL.cream);
          ctx2.lineWidth = 4;
          ctx2.beginPath();
          ctx2.moveTo(a[0], a[1]);
          ctx2.quadraticCurveTo((a[0] + bx) / 2 + sx * 3, (a[1] + by) / 2, bx, by);
          ctx2.stroke();
          ctx2.fillStyle = env.outline;
          ctx2.beginPath();
          ctx2.arc(bx, by + 4, 6.5, 0, TAU2);
          ctx2.fill();
          ctx2.fillStyle = env.c(COL.gold);
          ctx2.beginPath();
          ctx2.arc(bx, by + 4, 3.6, 0, TAU2);
          ctx2.fill();
        }
        const c0 = lp([-40, 222, 50]), c1 = lp([40, 222, 50]);
        const cm = lp([0, 146, 74]);
        const mx = cm[0] + vis.swing[0] * 0.9, my = cm[1] + Math.abs(vis.swing[1]) * 0.4;
        ctx2.strokeStyle = env.outline;
        ctx2.lineWidth = 9;
        ctx2.lineCap = "round";
        ctx2.beginPath();
        ctx2.moveTo(c0[0], c0[1]);
        ctx2.quadraticCurveTo(c0[0] * 0.8 + mx * 0.2, my - 4, mx, my);
        ctx2.quadraticCurveTo(c1[0] * 0.8 + mx * 0.2, my - 4, c1[0], c1[1]);
        ctx2.stroke();
        ctx2.strokeStyle = env.c(COL.gold);
        ctx2.lineWidth = 4.6;
        ctx2.beginPath();
        ctx2.moveTo(c0[0], c0[1]);
        ctx2.quadraticCurveTo(c0[0] * 0.8 + mx * 0.2, my - 4, mx, my);
        ctx2.quadraticCurveTo(c1[0] * 0.8 + mx * 0.2, my - 4, c1[0], c1[1]);
        ctx2.stroke();
        paint(ctx2, env, polyB([[mx, my - 4], [mx + 15, my + 14], [mx, my + 32], [mx - 15, my + 14]]), COL.gold, { sd: 5, ow: 3.5 });
        ctx2.restore();
      } else if (fz < -0.15) {
        const hp = lp([0, 198, -56]);
        ctx2.save();
        ctx2.globalAlpha = clamp((-fz - 0.15) / 0.4);
        paint(ctx2, env, ellipseB(hp[0], hp[1], 66, 54), COL.hoodie, { sd: 12 });
        ctx2.restore();
      }
    }
  });
  for (let i = 0; i < 2; i++) {
    const sh = P2(rx, ry, sk.shoulder[i]), el = P2(rx, ry, sk.elbow[i]), wr = P2(rx, ry, sk.wrist[i]);
    const hd = sk.handDir[i];
    const z = (sk.shoulder[i][2] + sk.elbow[i][2] + sk.wrist[i][2]) / 3;
    const ang = Math.atan2(-hd[1], hd[0]);
    out.hand[i] = [wr[0] + Math.cos(ang) * 26, wr[1] + Math.sin(ang) * 26];
    out.handAng[i] = ang;
    items.push({
      z: z + 2,
      draw: () => {
        paint(ctx2, env, unionB(capsuleB(sh[0], sh[1], 33, el[0], el[1], 26), capsuleB(el[0], el[1], 26, wr[0], wr[1], 22)), COL.hoodie, { sd: 11 });
        const cx = wr[0] - Math.cos(ang) * 14, cy = wr[1] - Math.sin(ang) * 14;
        paint(ctx2, env, capsuleB(cx, cy, 24, wr[0] + Math.cos(ang) * 2, wr[1] + Math.sin(ang) * 2, 22.5), COL.hoodie, { sd: 6, shadowHex: "#b9741c", ow: 4 });
        const flip = (i === 0 ? 1 : -1) * (Rs[8] >= 0 ? 1 : -1);
        drawHand(ctx2, env, wr[0] + Math.cos(ang) * 3, wr[1] + Math.sin(ang) * 3, ang, flip < 0 ? 1 : -1, vis.hands[i]);
      }
    });
  }
  const headScr = P2(rx, ry, sk.headC);
  items.push({
    z: Math.max(sk.headC[2] + 45, 30),
    draw: () => {
      const nb = P2(rx, ry, sk.neckBase), pv = P2(rx, ry, sk.pivot);
      const col = P2(rx, ry, add(sk.hips, mapply(Rs, [0, 232, -4])));
      const cw = Math.hypot(74 * Rs[0], 46 * Rs[2]);
      const front = fz > 0;
      if (front) {
        paint(ctx2, env, ellipseB(col[0], col[1] - 8, cw, 30), COL.hoodie, { sd: 7, shadowHex: "#b9741c" });
        paint(ctx2, env, capsuleB(nb[0], nb[1] + 4, 30, pv[0], pv[1], 27), COL.skin, { sd: 10 });
        ctx2.save();
        ctx2.beginPath();
        ctx2.ellipse(col[0], col[1] + 2, cw * 0.98, 24, 0, 0.12, Math.PI - 0.12);
        ctx2.strokeStyle = env.outline;
        ctx2.lineWidth = 24;
        ctx2.lineCap = "round";
        ctx2.stroke();
        ctx2.strokeStyle = env.c(COL.hoodie);
        ctx2.lineWidth = 15;
        ctx2.stroke();
        ctx2.restore();
      } else {
        paint(ctx2, env, capsuleB(nb[0], nb[1] + 4, 30, pv[0], pv[1], 27), COL.skin, { sd: 10 });
        paint(ctx2, env, ellipseB(col[0], col[1] - 4, cw * 1.05, 36), COL.hoodie, { sd: 8 });
      }
      const info = drawHead(ctx2, env, sk, vis, headScr[0], headScr[1]);
      out.head = headScr;
      out.mouth = info.mouth;
      out.chin = info.chin;
      out.eyeL = info.eye;
    }
  });
  items.sort((a, b) => a.z - b.z);
  for (const it of items) it.draw();
  return out;
}

// src/ep/world.ts
var REF_X = 600;
var FLOOR_Y = 1480;
var GROUND_Y = 1560;
var WIN = { x: 330, y: 300, w: 540, h: 850 };
var DESK = { x: 1360, top: 1190, w: 540 };
var DOOR = { x: 2080, w: 220, top: 480, hinge: 2300 };
var CHAIR = { x: 1150 };
function pal(m) {
  const P = (a, b) => mixC(a, b, m);
  return {
    wall: P("#4c5d8f", "#4b2d80"),
    wallB: P("#475789", "#442872"),
    wallDk: P("#33426e", "#2d1957"),
    ceil: P("#2b3558", "#25134a"),
    floor: P("#5e4c68", "#3c2459"),
    floorLine: P("#4a3b57", "#2c1a47"),
    base: P("#d8d2e8", "#a98ae0"),
    wood: P("#8c6b58", "#7a4d86"),
    woodDk: P("#6b4f44", "#573a6a"),
    curtain: P("#b4546a", "#d63fa4"),
    curtainDk: P("#8f3f56", "#a22a80"),
    chair: P("#2f7d8c", "#2aa8c4"),
    rug: P("#8d4a62", "#c2318f"),
    rugB: P("#e0c9a3", "#5be3ff"),
    sky1: P("#0e1433", "#1a0d3f"),
    sky2: P("#1a2150", "#40166b"),
    sky3: P("#2a3470", "#7a2a8a"),
    bldF: P("#161d40", "#25104d"),
    bldN: P("#1f284f", "#331465"),
    bldN2: P("#252f5c", "#3e1a78"),
    road: P("#1b2038", "#1c0f3a"),
    walk: P("#2d3558", "#3a1e63"),
    frame: P("#d6d2e6", "#c9b4f0"),
    win: P("#ffe9a8", "#ff9bd9"),
    lamp: P("#ffd98a", "#ffd98a"),
    hall: P("#ffcf8a", "#ffb3e0")
  };
}
function layerCam(ctx2, ws, pf, yf = 1) {
  const c = ws.cam;
  const cx = REF_X + (c.cx - REF_X) * pf;
  const cy = 960 + (c.cy - 960) * yf;
  ctx2.setTransform(1, 0, 0, 1, 0, 0);
  ctx2.translate(ws.S * (540 + c.sx), ws.S * (960 + c.sy));
  ctx2.rotate(c.roll);
  ctx2.scale(ws.S * c.zoom, ws.S * c.zoom);
  ctx2.translate(-cx, -cy);
}
var rect = (x, y, w, h) => polyB([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
var TAU3 = Math.PI * 2;
function drawBack(ctx2, ws) {
  const P = pal(ws.m);
  const env = makeEnv({ ow: 4, rimW: 4 });
  const t = ws.t;
  layerCam(ctx2, ws, 1);
  ctx2.fillStyle = P.wall;
  ctx2.fillRect(-600, -400, 3800, 1900);
  ctx2.fillStyle = P.wallB;
  for (let x = -600; x < 3200; x += 120) ctx2.fillRect(x, -400, 60, 1900);
  ctx2.fillStyle = P.ceil;
  ctx2.fillRect(-600, -400, 3800, 400);
  ctx2.fillStyle = P.wallDk;
  ctx2.fillRect(-600, 0, 3800, 26);
  ctx2.fillStyle = P.wallDk;
  ctx2.fillRect(-600, 1290, 3800, 190);
  ctx2.fillStyle = P.base;
  ctx2.fillRect(-600, 1440, 3800, 40);
  ctx2.fillStyle = "rgba(0,0,0,0.25)";
  ctx2.fillRect(-600, 1474, 3800, 6);
  drawOutside(ctx2, ws, P);
  drawWindowFrame(ctx2, ws, P, env);
  drawCurtains(ctx2, ws, P, env);
  drawClock(ctx2, ws, P, env);
  drawFrames(ctx2, ws, P, env);
  drawShelf(ctx2, ws, P, env);
  drawFan(ctx2, ws, P, env);
  drawDoor(ctx2, ws, P, env);
  drawFloor(ctx2, ws, P);
  drawChair(ctx2, P, env);
  if (ws.cat.pose !== "peek" && ws.cat.pose !== "hidden") drawCat(ctx2, ws, env);
  drawDesk(ctx2, ws, P, env);
}
function drawOutside(ctx2, ws, P) {
  const t = ws.t, { x, y, w, h } = WIN;
  ctx2.save();
  ctx2.beginPath();
  ctx2.rect(x, y, w, h);
  ctx2.clip();
  const par = (ws.cam.cx - REF_X) * 0.1;
  ctx2.fillStyle = P.sky1;
  ctx2.fillRect(x, y, w, h);
  ctx2.fillStyle = P.sky2;
  ctx2.fillRect(x, y + 230, w, h);
  ctx2.fillStyle = P.sky3;
  ctx2.fillRect(x, y + 400, w, h);
  ctx2.fillStyle = "rgba(230,236,255,0.14)";
  ctx2.beginPath();
  ctx2.arc(x + 400 - par * 0.2, y + 120, 78, 0, TAU3);
  ctx2.fill();
  ctx2.fillStyle = ws.m > 0.5 ? "#ffd1f0" : "#e9edff";
  ctx2.beginPath();
  ctx2.arc(x + 400 - par * 0.2, y + 120, 48, 0, TAU3);
  ctx2.fill();
  ctx2.fillStyle = "rgba(120,130,170,0.35)";
  for (const [cx, cy, r] of [[-12, -8, 9], [10, 12, 7], [14, -14, 5]]) {
    ctx2.beginPath();
    ctx2.arc(x + 400 - par * 0.2 + cx, y + 120 + cy, r, 0, TAU3);
    ctx2.fill();
  }
  for (let i = 0; i < 4; i++) {
    const cx = x + ((i * 260 - t * (12 + i * 5)) % 900 + 900) % 900 - 160 - par * 0.3;
    const cy = y + 70 + i * 46;
    ctx2.fillStyle = i % 2 ? "rgba(40,50,95,0.85)" : "rgba(54,66,120,0.8)";
    ctx2.beginPath();
    ctx2.ellipse(cx, cy, 120, 26, 0, 0, TAU3);
    ctx2.ellipse(cx + 60, cy - 18, 70, 28, 0, 0, TAU3);
    ctx2.ellipse(cx - 56, cy - 10, 60, 22, 0, 0, TAU3);
    ctx2.fill();
  }
  {
    const px = x + t * 22 % 800 - 100;
    ctx2.fillStyle = Math.floor(t * 2) % 2 ? "#ff5a5a" : "#fff";
    ctx2.fillRect(px, y + 200, 5, 4);
  }
  for (let i = 0; i < 9; i++) {
    const bx = x - 40 + i * 74 - par * 0.5, bh = 190 + hash(i * 3.1) * 170;
    ctx2.fillStyle = P.bldF;
    ctx2.fillRect(bx, y + 560 - bh + 130, 66, bh + 200);
    for (let wy = 0; wy < 7; wy++) for (let wx = 0; wx < 3; wx++) {
      const on = hash(i * 17 + wy * 3 + wx + Math.floor(t * 0.12 + i)) > 0.58;
      if (on) {
        ctx2.fillStyle = hash(i + wy) > 0.5 ? P.win : "#9fd2ff";
        ctx2.fillRect(bx + 8 + wx * 19, y + 560 - bh + 150 + wy * 26, 9, 12);
      }
    }
  }
  {
    const nx = x + 120 - par * 0.9, ny = y + 360;
    const flick = ws.m > 0.5 ? 0.55 + 0.45 * ws.beatPulse : hash(Math.floor(t * 12)) > 0.15 ? 1 : 0.25;
    ctx2.fillStyle = "#10142e";
    ctx2.fillRect(nx - 8, ny - 8, 120, 74);
    ctx2.save();
    ctx2.shadowBlur = 0;
    ctx2.globalAlpha = flick;
    ctx2.fillStyle = ws.m > 0.5 ? "#41f0ff" : "#ff6aa8";
    ctx2.font = '700 54px "Hind Siliguri", sans-serif';
    ctx2.textBaseline = "middle";
    ctx2.fillText("\u099A\u09BE", nx + 26, ny + 28);
    ctx2.fillStyle = (ws.m > 0.5 ? "#41f0ff" : "#ff6aa8").replace("#", "#") + "33";
    ctx2.fillRect(nx - 30, ny - 30, 170, 120);
    ctx2.restore();
  }
  for (let i = 0; i < 4; i++) {
    const bx = x - 30 + i * 150 - par * 1.4, bh = 250 + hash(i * 7.7) * 90;
    ctx2.fillStyle = i % 2 ? P.bldN : P.bldN2;
    ctx2.fillRect(bx, y + 700 - bh, 140, bh + 140);
    for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 2; wx++) {
      const on = hash(i * 9 + wy * 5 + wx + Math.floor(t * 0.2)) > 0.4;
      ctx2.fillStyle = on ? P.win : "rgba(10,14,36,0.7)";
      ctx2.fillRect(bx + 22 + wx * 56, y + 700 - bh + 28 + wy * 56, 34, 36);
    }
    ctx2.fillStyle = ["#d24c58", "#3fb09d", "#e0a53a", "#6f6fe0"][i];
    ctx2.beginPath();
    ctx2.moveTo(bx + 6, y + 690);
    ctx2.lineTo(bx + 134, y + 690);
    ctx2.lineTo(bx + 144, y + 722);
    ctx2.lineTo(bx - 4, y + 722);
    ctx2.fill();
    ctx2.fillStyle = P.win;
    ctx2.fillRect(bx + 20, y + 726, 100, 44);
  }
  {
    const lx = x + 470 - par * 1.6;
    const fl = ws.power > 0.5 ? 1 : hash(Math.floor(t * 20)) > 0.5 ? 1 : 0.3;
    ctx2.fillStyle = "#0f1330";
    ctx2.fillRect(lx, y + 520, 8, 330);
    ctx2.fillRect(lx - 30, y + 520, 38, 7);
    ctx2.fillStyle = `rgba(255,222,150,${0.28 * fl})`;
    ctx2.beginPath();
    ctx2.moveTo(lx - 28, y + 528);
    ctx2.lineTo(lx - 120, y + 860);
    ctx2.lineTo(lx + 60, y + 860);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = `rgba(255,236,190,${fl})`;
    ctx2.beginPath();
    ctx2.ellipse(lx - 28, y + 530, 14, 7, 0, 0, TAU3);
    ctx2.fill();
  }
  ctx2.fillStyle = P.walk;
  ctx2.fillRect(x, y + 770, w, 40);
  ctx2.fillStyle = P.road;
  ctx2.fillRect(x, y + 810, w, h);
  ctx2.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 8; i++) ctx2.fillRect(x + (i * 90 + t * 60) % 720 - 100, y + 835, 46, 5);
  ctx2.fillStyle = "rgba(255,224,160,0.12)";
  for (let i = 0; i < 4; i++) ctx2.fillRect(x + 20 + i * 140 - par * 1.4, y + 812, 90, 38);
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? -1 : 1;
    const sp = (28 + i * 10) * (1 - ws.react);
    const px = x + ((i * 190 + dir * t * sp) % 760 + 760) % 760 - 110 - par;
    walker(ctx2, px, y + 790, dir, t * (1 - ws.react * 0.9) * (2.4 + i * 0.3) + i, ws.react, ["#e5586b", "#58b59c", "#e8b13e"][i], ["#3b3f70", "#2c2a4a", "#4a3a66"][i]);
  }
  {
    const rx = x + ((t * 70 + 200) % 1e3 + 1e3) % 1e3 - 250;
    rickshaw(ctx2, rx, y + 828, t, P);
  }
  for (let i = 0; i < 2; i++) {
    const dir = i ? -1 : 1, sp = 150 + i * 60;
    const period = 1500 + i * 400;
    const cx = x + (dir > 0 ? (t * sp + i * 700) % period - 250 : w + 250 - (t * sp + i * 600) % period);
    car(ctx2, cx, y + 880 + i * 20, dir, t * sp, ["#d83a4a", "#3a6fd8"][i], ws.m);
  }
  ctx2.strokeStyle = "rgba(190,215,255,0.5)";
  ctx2.lineWidth = 2.2;
  ctx2.lineCap = "round";
  const wind = ws.windX;
  ctx2.beginPath();
  for (let i = 0; i < 120; i++) {
    const sp = 760 + hash(i) * 380;
    const yy = ((hash(i * 1.7) * h + t * sp) % (h + 80) + h + 80) % (h + 80) - 40;
    const xx = x + ((hash(i * 3.3) * (w + 200) + t * wind * 0.5 * (sp / 900)) % (w + 200) + (w + 200)) % (w + 200) - 100;
    ctx2.moveTo(xx, y + yy);
    ctx2.lineTo(xx + wind * 0.05, y + yy + 30);
  }
  ctx2.stroke();
  ctx2.strokeStyle = "rgba(200,225,255,0.55)";
  ctx2.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const ph = (t * 1.6 + hash(i) * 3) % 1;
    const sx = x + 20 + hash(i * 5.5) * (w - 40), sy = y + 830 + hash(i * 2.2) * 120;
    ctx2.globalAlpha = 1 - ph;
    ctx2.beginPath();
    ctx2.ellipse(sx, sy, 4 + ph * 16, (4 + ph * 16) * 0.32, 0, 0, TAU3);
    ctx2.stroke();
  }
  ctx2.globalAlpha = 1;
  if (ws.flash > 0.01) {
    ctx2.fillStyle = `rgba(235,240,255,${0.85 * ws.flash})`;
    ctx2.fillRect(x, y, w, h);
  }
  ctx2.restore();
}
function walker(ctx2, x, y, dir, ph, react, coat, pants) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.scale(dir, 1);
  const s = Math.sin(ph * 4);
  ctx2.strokeStyle = pants;
  ctx2.lineWidth = 7;
  ctx2.lineCap = "round";
  ctx2.beginPath();
  ctx2.moveTo(0, -34);
  ctx2.lineTo(s * 10, -2);
  ctx2.moveTo(0, -34);
  ctx2.lineTo(-s * 10, -2);
  ctx2.stroke();
  ctx2.fillStyle = coat;
  ctx2.beginPath();
  ctx2.roundRect(-9, -72, 18, 42, 6);
  ctx2.fill();
  ctx2.fillStyle = "#c98558";
  ctx2.beginPath();
  ctx2.arc(0, -82 - react * 2, 9, 0, TAU3);
  ctx2.fill();
  ctx2.save();
  ctx2.translate(0, -92);
  ctx2.rotate(-react * 0.7);
  ctx2.fillStyle = ["#2b2f66", "#7a2a4f", "#2a5a4f"][Math.floor(Math.abs(x) % 3)];
  ctx2.beginPath();
  ctx2.arc(0, 0, 32, Math.PI, 0);
  ctx2.closePath();
  ctx2.fill();
  ctx2.strokeStyle = "#111";
  ctx2.lineWidth = 2.5;
  ctx2.beginPath();
  ctx2.moveTo(0, 0);
  ctx2.lineTo(0, 26);
  ctx2.stroke();
  ctx2.restore();
  ctx2.restore();
}
function car(ctx2, x, y, dir, dist, col, m) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.scale(dir, 1);
  for (let k = 0; k < 3; k++) {
    ctx2.fillStyle = `rgba(255,240,190,${0.1 - k * 0.025})`;
    ctx2.beginPath();
    ctx2.moveTo(68, -22);
    ctx2.lineTo(220 - k * 40, -48 + k * 6);
    ctx2.lineTo(220 - k * 40, 4 - k * 4);
    ctx2.closePath();
    ctx2.fill();
  }
  ctx2.fillStyle = col;
  ctx2.beginPath();
  ctx2.roundRect(-70, -52, 140, 36, 12);
  ctx2.fill();
  ctx2.beginPath();
  ctx2.roundRect(-40, -78, 84, 34, 14);
  ctx2.fill();
  ctx2.fillStyle = m > 0.5 ? "#f3a8ff" : "#aac8ff";
  ctx2.fillRect(-32, -72, 32, 24);
  ctx2.fillRect(4, -72, 32, 24);
  ctx2.fillStyle = "#fff6c8";
  ctx2.fillRect(62, -44, 10, 10);
  ctx2.fillStyle = "#ff3a3a";
  ctx2.fillRect(-72, -44, 6, 10);
  for (const wx of [-40, 40]) {
    ctx2.save();
    ctx2.translate(wx, -14);
    ctx2.fillStyle = "#0c0e1c";
    ctx2.beginPath();
    ctx2.arc(0, 0, 17, 0, TAU3);
    ctx2.fill();
    ctx2.rotate(dist / 17);
    ctx2.strokeStyle = "#a0a6c0";
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(-10, 0);
    ctx2.lineTo(10, 0);
    ctx2.moveTo(0, -10);
    ctx2.lineTo(0, 10);
    ctx2.stroke();
    ctx2.restore();
  }
  ctx2.restore();
}
function rickshaw(ctx2, x, y, t, P) {
  void P;
  ctx2.save();
  ctx2.translate(x, y);
  const spin = t * 70 / 22;
  ctx2.fillStyle = "#ffcf33";
  ctx2.beginPath();
  ctx2.roundRect(-60, -66, 70, 34, 10);
  ctx2.fill();
  ctx2.fillStyle = "#e04a4a";
  ctx2.beginPath();
  ctx2.arc(-25, -66, 38, Math.PI, 0);
  ctx2.fill();
  ctx2.strokeStyle = "#111";
  ctx2.lineWidth = 3;
  ctx2.beginPath();
  ctx2.moveTo(10, -32);
  ctx2.lineTo(44, -32);
  ctx2.lineTo(60, -12);
  ctx2.stroke();
  ctx2.fillStyle = "#6a8f4a";
  ctx2.beginPath();
  ctx2.roundRect(36, -68, 14, 32, 5);
  ctx2.fill();
  ctx2.fillStyle = "#b87a52";
  ctx2.beginPath();
  ctx2.arc(43, -76, 8, 0, TAU3);
  ctx2.fill();
  ctx2.strokeStyle = "#333";
  ctx2.lineWidth = 5;
  const pa = t * 6;
  ctx2.beginPath();
  ctx2.moveTo(43, -38);
  ctx2.lineTo(54 + Math.cos(pa) * 8, -14 + Math.sin(pa) * 8);
  ctx2.moveTo(43, -38);
  ctx2.lineTo(54 - Math.cos(pa) * 8, -14 - Math.sin(pa) * 8);
  ctx2.stroke();
  for (const wx of [-36, 56]) {
    ctx2.save();
    ctx2.translate(wx, -20);
    ctx2.fillStyle = "#0c0e1c";
    ctx2.beginPath();
    ctx2.arc(0, 0, 20, 0, TAU3);
    ctx2.fill();
    ctx2.rotate(spin);
    ctx2.strokeStyle = "#c9ccd8";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    for (let k = 0; k < 4; k++) {
      ctx2.moveTo(0, 0);
      ctx2.lineTo(Math.cos(k * 0.785) * 17, Math.sin(k * 0.785) * 17);
      ctx2.moveTo(0, 0);
      ctx2.lineTo(-Math.cos(k * 0.785) * 17, -Math.sin(k * 0.785) * 17);
    }
    ctx2.stroke();
    ctx2.restore();
  }
  ctx2.restore();
}
function drawWindowFrame(ctx2, ws, P, env) {
  const { x, y, w, h } = WIN, t = ws.t;
  ctx2.save();
  ctx2.beginPath();
  ctx2.rect(x, y, w, h);
  ctx2.clip();
  ctx2.fillStyle = "rgba(255,255,255,0.06)";
  ctx2.beginPath();
  ctx2.moveTo(x + 60, y);
  ctx2.lineTo(x + 160, y);
  ctx2.lineTo(x + 20, y + h);
  ctx2.lineTo(x - 80, y + h);
  ctx2.fill();
  ctx2.beginPath();
  ctx2.moveTo(x + 200, y);
  ctx2.lineTo(x + 240, y);
  ctx2.lineTo(x + 100, y + h);
  ctx2.lineTo(x + 60, y + h);
  ctx2.fill();
  for (let i = 0; i < 16; i++) {
    const sp = 22 + hash(i) * 50;
    const yy = (hash(i * 4.4) * (h + 200) + t * sp) % (h + 200) - 100;
    const xx = x + 24 + hash(i * 7.1) * (w - 48) + Math.sin(yy * 0.03 + i) * 3;
    ctx2.strokeStyle = "rgba(205,228,255,0.35)";
    ctx2.lineWidth = 2.6;
    ctx2.lineCap = "round";
    ctx2.beginPath();
    ctx2.moveTo(xx, y + yy - 38 - hash(i) * 40);
    ctx2.lineTo(xx, y + yy);
    ctx2.stroke();
    ctx2.fillStyle = "rgba(225,240,255,0.7)";
    ctx2.beginPath();
    ctx2.ellipse(xx, y + yy + 3, 4.5, 6.5, 0, 0, TAU3);
    ctx2.fill();
  }
  ctx2.restore();
  paint(ctx2, env, unionB(rect(x - 26, y - 26, w + 52, 26), rect(x - 26, y + h, w + 52, 26), rect(x - 26, y, 26, h), rect(x + w, y, 26, h)), P.frame, { sd: 8, ow: 5 });
  ctx2.fillStyle = P.frame;
  ctx2.strokeStyle = env.outline;
  ctx2.lineWidth = 4;
  ctx2.fillRect(x + w / 2 - 8, y, 16, h);
  ctx2.strokeRect(x + w / 2 - 8, y, 16, h);
  ctx2.fillRect(x, y + 340, w, 14);
  ctx2.strokeRect(x, y + 340, w, 14);
  paint(ctx2, env, rect(x - 56, y + h + 20, w + 112, 30), P.frame, { sd: 8, ow: 5 });
  const sw = Math.sin(t * 1.4) * 4 * (0.5 + ws.gust) + ws.gust * 6;
  paint(ctx2, env, polyB([[x + 30, y + h + 20], [x + 90, y + h + 20], [x + 80, y + h - 36], [x + 40, y + h - 36]]), "#c9694a", { sd: 8, ow: 4 });
  for (let i = 0; i < 5; i++) {
    const a = -1.2 + i * 0.6;
    paint(ctx2, env, capsuleB(x + 60, y + h - 36, 8, x + 60 + Math.sin(a) * 70 + sw * (0.5 + i * 0.2), y + h - 36 - Math.cos(a) * 70, 3), "#3fa56a", { sd: 4, ow: 3.5 });
  }
}
function drawCurtains(ctx2, ws, P, env) {
  const t = ws.t;
  ctx2.fillStyle = P.woodDk;
  ctx2.fillRect(WIN.x - 90, 262, WIN.w + 180, 12);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? WIN.x - 70 : WIN.x + WIN.w + 70;
    const flow = Math.sin(t * 1.1 + side) * 10 * (0.45 + ws.gust * 1.2) + vnoise(t * 0.8 + side * 9) * 6 * ws.gust;
    const bill = ws.gust * 40 * -side;
    const wdt = 120;
    const top = 274, bot = 1260;
    const dir = side < 0 ? 1 : -1;
    const pts = [[x0 - dir * wdt / 2 + dir * 0, top], [x0 + dir * wdt / 2, top]];
    pts.push([x0 + dir * wdt / 2 + flow * 0.4 + bill * 0.6, 760], [x0 + dir * (wdt / 2 + 10) + flow + bill, bot], [x0 - dir * wdt / 2 + flow * 1.2 + bill, bot - 16 + Math.sin(t * 2 + side) * 6], [x0 - dir * wdt / 2 + flow * 0.4 + bill * 0.6, 760]);
    paint(ctx2, env, polyB(pts, true), P.curtain, { sd: 16, ow: 4.5 });
    ctx2.strokeStyle = P.curtainDk;
    ctx2.lineWidth = 5;
    for (let k = 1; k < 4; k++) {
      const f = k / 4;
      ctx2.beginPath();
      ctx2.moveTo(x0 - wdt / 2 + dir * wdt * f, top + 10);
      ctx2.quadraticCurveTo(x0 - wdt / 2 + dir * wdt * f + flow * 0.4, 760, x0 - wdt / 2 + dir * wdt * f + flow + bill, bot - 12);
      ctx2.stroke();
    }
  }
}
function drawClock(ctx2, ws, P, env) {
  const cx = 1030, cy = 430, t = ws.t;
  paint(ctx2, env, ellipseB(cx, cy, 74, 74), P.wood, { sd: 8, ow: 5 });
  ctx2.fillStyle = "#f2eee4";
  ctx2.beginPath();
  ctx2.arc(cx, cy, 60, 0, TAU3);
  ctx2.fill();
  ctx2.fillStyle = "#1b1830";
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx2.fillRect(cx + Math.sin(a) * 50 - 2, cy - Math.cos(a) * 50 - 2, 4, 4);
  }
  const hand = (a, l, wd, col) => {
    ctx2.strokeStyle = col;
    ctx2.lineWidth = wd;
    ctx2.lineCap = "round";
    ctx2.beginPath();
    ctx2.moveTo(cx, cy);
    ctx2.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l);
    ctx2.stroke();
  };
  hand(t / 3600 * TAU3 + 1, 30, 6, "#1b1830");
  hand(t / 60 * TAU3 + 2.2, 44, 4.5, "#1b1830");
  const fr = t - Math.floor(t);
  hand((Math.floor(t) + easeBack(fr / 0.18)) / 60 * TAU3, 52, 2.5, "#d8392f");
  ctx2.fillStyle = "#d8392f";
  ctx2.beginPath();
  ctx2.arc(cx, cy, 5, 0, TAU3);
  ctx2.fill();
}
function drawFrames(ctx2, ws, P, env) {
  const defs = [{ x: 1180, y: 600, w: 110, h: 140, k: 1 }, { x: 1330, y: 680, w: 150, h: 110, k: 0.8 }, { x: 120, y: 640, w: 120, h: 170, k: 0.9 }];
  defs.forEach((d, i) => {
    ctx2.save();
    ctx2.translate(d.x + d.w / 2, d.y - 20);
    ctx2.rotate(ws.frameSwing * d.k * (i % 2 ? -1 : 1) * Math.PI / 180);
    ctx2.strokeStyle = "#222";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.moveTo(-d.w / 2 + 12, 20);
    ctx2.lineTo(0, -4);
    ctx2.lineTo(d.w / 2 - 12, 20);
    ctx2.stroke();
    ctx2.translate(-d.w / 2, 20);
    paint(ctx2, env, rect(0, 0, d.w, d.h), P.wood, { sd: 6, ow: 4.5 });
    ctx2.fillStyle = ["#e9d6a6", "#bcd5e8", "#e8b9c9"][i];
    ctx2.fillRect(10, 10, d.w - 20, d.h - 20);
    ctx2.fillStyle = ["#7aa25c", "#5c7fa2", "#a2525c"][i];
    ctx2.beginPath();
    ctx2.moveTo(10, d.h - 10);
    ctx2.lineTo(d.w * 0.4, d.h * 0.45);
    ctx2.lineTo(d.w * 0.7, d.h - 10);
    ctx2.fill();
    ctx2.fillStyle = "#ffd34d";
    ctx2.beginPath();
    ctx2.arc(d.w * 0.72, d.h * 0.3, 10, 0, TAU3);
    ctx2.fill();
    ctx2.restore();
  });
}
function drawShelf(ctx2, ws, P, env) {
  paint(ctx2, env, rect(30, 900, 250, 22), P.wood, { sd: 6, ow: 4.5 });
  const cols = ["#d24c58", "#e0a53a", "#4aa3c7", "#7a58c9", "#58b59c", "#c95a8e"];
  let bx = 46;
  for (let i = 0; i < 6; i++) {
    const bh = 90 + hash(i * 2) * 40;
    const lean = i === 5 ? 0.18 : 0;
    ctx2.save();
    ctx2.translate(bx + 14, 900);
    ctx2.rotate(lean);
    paint(ctx2, env, rect(-14, -bh, 28, bh), cols[i], { sd: 6, ow: 3.5 });
    ctx2.restore();
    bx += 32;
  }
  const sw = Math.sin(ws.t * 1.2) * 6 + ws.gust * 8;
  ctx2.strokeStyle = "#222";
  ctx2.lineWidth = 2;
  ctx2.beginPath();
  ctx2.moveTo(250, 40);
  ctx2.lineTo(250 + sw * 0.2, 250);
  ctx2.stroke();
  paint(ctx2, env, polyB([[222 + sw * 0.2, 250], [278 + sw * 0.2, 250], [268 + sw * 0.2, 300], [232 + sw * 0.2, 300]]), "#c9694a", { sd: 6, ow: 3.5 });
  for (let i = 0; i < 5; i++) paint(ctx2, env, capsuleB(250 + sw * 0.2, 250, 6, 250 + sw + (i - 2) * 28, 340 + Math.abs(i - 2) * -10 + Math.sin(ws.t * 2 + i) * 4, 3), "#3fa56a", { sd: 3, ow: 3 });
}
function drawFan(ctx2, ws, P, env) {
  const cx = 600, cy = 168, a = ws.fanAngle;
  const wob = Math.sin(ws.t * 3.1) * 1.4 * clamp(ws.fanSpeed / 9);
  ctx2.save();
  ctx2.translate(cx + wob, 0);
  ctx2.fillStyle = "#222";
  ctx2.fillRect(-5, 0, 10, cy - 20);
  ctx2.translate(0, cy);
  const fast = clamp((ws.fanSpeed - 4) / 8);
  if (fast > 0.05) {
    ctx2.fillStyle = `rgba(190,200,230,${0.16 * fast})`;
    ctx2.beginPath();
    ctx2.ellipse(0, 6, 250, 20, 0, 0, TAU3);
    ctx2.fill();
  }
  for (let i = 0; i < 4; i++) {
    const ang = a + i * TAU3 / 4;
    const dx = Math.cos(ang), depth = Math.sin(ang);
    const L = 250 * dx;
    ctx2.save();
    ctx2.translate(0, 6 + depth * 6);
    ctx2.fillStyle = depth > 0 ? P.wood : P.woodDk;
    ctx2.strokeStyle = env.outline;
    ctx2.lineWidth = 4;
    ctx2.globalAlpha = 1 - fast * 0.55;
    ctx2.beginPath();
    ctx2.roundRect(Math.min(0, L), -7 - Math.abs(depth) * 3, Math.abs(L), 14 + Math.abs(depth) * 6, 7);
    ctx2.fill();
    ctx2.stroke();
    ctx2.restore();
  }
  paint(ctx2, env, ellipseB(0, 0, 46, 26), "#3a3f58", { sd: 6, ow: 4.5 });
  ctx2.fillStyle = ws.power > 0.5 ? "#fff2c0" : "#6a6a50";
  ctx2.beginPath();
  ctx2.ellipse(0, 26, 24, 9, 0, 0, TAU3);
  ctx2.fill();
  ctx2.restore();
}
function drawDoor(ctx2, ws, P, env) {
  const { x, w, top, hinge } = DOOR;
  const h = FLOOR_Y - top;
  paint(ctx2, env, unionB(rect(x - 22, top - 22, w + 44, 22), rect(x - 22, top, 22, h), rect(x + w, top, 22, h)), P.base, { sd: 8, ow: 5 });
  const ang = clamp(ws.doorAngle, 0, 80) * (Math.PI / 180);
  const open = ang > 0.01;
  ctx2.fillStyle = open ? P.hall : P.wallDk;
  ctx2.fillRect(x, top, w, h);
  if (open) {
    ctx2.fillStyle = "rgba(255,255,255,0.18)";
    ctx2.fillRect(x + 20, top + 140, 80, h - 140);
  }
  const fe = hinge - (w - 0) * Math.cos(ang) - 0;
  const sc = 1 + 0.07 * Math.sin(ang);
  const leaf = polyB([[hinge - w, top - 0], [fe, top - h * 0 * sc + (1 - sc) * h * 0], [fe, FLOOR_Y], [hinge - w + w, FLOOR_Y]]);
  void leaf;
  const lx = Math.max(x, hinge - w * Math.cos(ang) - 0);
  const pts = [[hinge - 0, top], [lx, top - h * (sc - 1) * 0.5], [lx, FLOOR_Y + h * (sc - 1) * 0.5], [hinge - 0, FLOOR_Y]];
  const lf = polyB(pts.map((p) => [p[0] - (hinge - (x + w)), p[1]]));
  paint(ctx2, env, lf, "#8b5a3c", { sd: 16, ow: 5 });
  const lw = x + w - (lx - (hinge - (x + w)));
  ctx2.strokeStyle = "#5a3a28";
  ctx2.lineWidth = 5;
  const ox = lx - (hinge - (x + w));
  ctx2.strokeRect(ox + lw * 0.12, top + 50, lw * 0.76, 250);
  ctx2.strokeRect(ox + lw * 0.12, top + 340, lw * 0.76, 360);
  ctx2.fillStyle = "#e0c060";
  ctx2.beginPath();
  ctx2.arc(ox + lw * 0.14, top + h * 0.55, 9, 0, TAU3);
  ctx2.fill();
  if (open) {
    ctx2.fillStyle = `rgba(255,205,140,${0.28 * Math.min(1, ang * 5)})`;
    ctx2.beginPath();
    ctx2.moveTo(x + 10, FLOOR_Y);
    ctx2.lineTo(ox + 8, FLOOR_Y);
    ctx2.lineTo(ox - 260, FLOOR_Y + 440);
    ctx2.lineTo(x - 330, FLOOR_Y + 440);
    ctx2.closePath();
    ctx2.fill();
  }
}
function drawFloor(ctx2, ws, P) {
  ctx2.fillStyle = P.floor;
  ctx2.fillRect(-600, FLOOR_Y, 3800, 700);
  ctx2.strokeStyle = P.floorLine;
  ctx2.lineWidth = 4;
  const ys = [1480, 1520, 1570, 1632, 1706, 1796, 1906, 2040];
  for (let i = 0; i < ys.length; i++) {
    ctx2.beginPath();
    ctx2.moveTo(-600, ys[i]);
    ctx2.lineTo(3200, ys[i]);
    ctx2.stroke();
    if (i < ys.length - 1) for (let x = -600; x < 3200; x += 260 + i * 30) {
      const off = i % 2 * 130 + i * 20;
      ctx2.beginPath();
      ctx2.moveTo(x + off, ys[i]);
      ctx2.lineTo(x + off, ys[i + 1]);
      ctx2.stroke();
    }
  }
  const rug = (cx, cy, w, h) => {
    ctx2.fillStyle = "rgba(0,0,0,0.22)";
    ctx2.beginPath();
    ctx2.ellipse(cx + 6, cy + 10, w / 2, h / 2, 0, 0, TAU3);
    ctx2.fill();
    ctx2.fillStyle = P.rug;
    ctx2.beginPath();
    ctx2.ellipse(cx, cy, w / 2, h / 2, 0, 0, TAU3);
    ctx2.fill();
    ctx2.fillStyle = P.rugB;
    ctx2.beginPath();
    ctx2.ellipse(cx, cy, w / 2 - 22, h / 2 - 9, 0, 0, TAU3);
    ctx2.fill();
    ctx2.fillStyle = P.rug;
    ctx2.beginPath();
    ctx2.ellipse(cx, cy, w / 2 - 54, h / 2 - 22, 0, 0, TAU3);
    ctx2.fill();
  };
  rug(600, 1590, 760, 150);
  rug(1500, 1585, 560, 120);
  const k = 0.16 * (1 - ws.m * 0.3);
  ctx2.fillStyle = ws.m > 0.5 ? `rgba(255,120,220,${0.13 + 0.1 * ws.beatPulse})` : `rgba(170,200,255,${k})`;
  for (const [a, b] of [[360, 560], [610, 840]]) {
    ctx2.beginPath();
    ctx2.moveTo(a, FLOOR_Y);
    ctx2.lineTo(b, FLOOR_Y);
    ctx2.lineTo(b + 520 + (ws.cam.cx - 600) * 0, 1900);
    ctx2.lineTo(a + 520, 1900);
    ctx2.closePath();
    ctx2.fill();
  }
}
function drawChair(ctx2, P, env) {
  const x = CHAIR.x;
  paint(ctx2, env, unionB(rect(x - 130, 1330, 260, 22), capsuleB(x - 100, 1352, 10, x - 112, 1478, 7), capsuleB(x + 100, 1352, 10, x + 112, 1478, 7)), P.woodDk, { sd: 6, ow: 4.5 });
  paint(ctx2, env, polyB([[x - 125, 1130], [x + 125, 1130], [x + 140, 1330], [x - 140, 1330]], true), P.chair, { sd: 24, ow: 5 });
  paint(ctx2, env, polyB([[x - 150, 1290], [x + 150, 1290], [x + 160, 1352], [x - 160, 1352]], true), P.chair, { sd: 16, ow: 5 });
  ctx2.strokeStyle = mixC(P.chair, "#000000", 0.3);
  ctx2.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx2.beginPath();
    ctx2.moveTo(x + i * 60, 1160);
    ctx2.lineTo(x + i * 66, 1290);
    ctx2.stroke();
  }
}
function drawDesk(ctx2, ws, P, env) {
  const { x, top, w } = DESK;
  const t = ws.t;
  ctx2.fillStyle = "#0b0a18";
  ctx2.fillRect(x + 30, top + 32, w - 60, FLOOR_Y - top - 34);
  if (ws.cat.pose === "peek") drawCat(ctx2, ws, env);
  paint(ctx2, env, rect(x + 6, top + 32, 30, FLOOR_Y - top - 32), P.wood, { sd: 6, ow: 4.5 });
  paint(ctx2, env, rect(x + w - 190, top + 32, 190, FLOOR_Y - top - 32), P.wood, { sd: 6, ow: 4.5 });
  for (let i = 0; i < 3; i++) {
    paint(ctx2, env, rect(x + w - 178, top + 48 + i * 82, 166, 70), P.woodDk, { sd: 5, ow: 3.5 });
    ctx2.fillStyle = "#e0c060";
    ctx2.fillRect(x + w - 108, top + 76 + i * 82, 26, 7);
  }
  paint(ctx2, env, rect(x - 20, top, w + 40, 34), P.wood, { sd: 8, ow: 5 });
  const lx = x + 330, ly = top;
  paint(ctx2, env, polyB([[lx, ly - 4], [lx + 150, ly - 4], [lx + 156, ly], [lx - 6, ly]]), "#8a90a8", { sd: 3, ow: 4 });
  paint(ctx2, env, polyB([[lx + 10, ly - 4], [lx + 140, ly - 4], [lx + 150, ly - 122], [lx + 4, ly - 122]]), "#262b40", { sd: 6, ow: 4.5 });
  ctx2.save();
  ctx2.beginPath();
  ctx2.moveTo(lx + 18, ly - 12);
  ctx2.lineTo(lx + 134, ly - 12);
  ctx2.lineTo(lx + 142, ly - 112);
  ctx2.lineTo(lx + 14, ly - 112);
  ctx2.closePath();
  ctx2.clip();
  ctx2.fillStyle = ws.m > 0.5 ? "#5a2a9a" : "#2a4a7a";
  ctx2.fillRect(lx, ly - 120, 160, 120);
  for (let i = 0; i < 6; i++) {
    ctx2.fillStyle = `rgba(200,230,255,${0.35 + 0.3 * hash(i + Math.floor(t * 3 + i))})`;
    ctx2.fillRect(lx + 22, ly - 104 + i * 15 - t * 20 % 15, 30 + hash(i * 3 + Math.floor(t)) * 70, 7);
  }
  ctx2.restore();
  const lampX = x + w - 60;
  ctx2.save();
  ctx2.translate(lampX, top);
  paint(ctx2, env, rect(-26, -10, 52, 12), "#2a2f46", { sd: 4, ow: 4 });
  ctx2.rotate(ws.lampSwing * Math.PI / 180);
  ctx2.strokeStyle = env.outline;
  ctx2.lineWidth = 12;
  ctx2.lineCap = "round";
  ctx2.beginPath();
  ctx2.moveTo(0, -8);
  ctx2.lineTo(-10, -150);
  ctx2.lineTo(-70, -230);
  ctx2.stroke();
  ctx2.strokeStyle = "#8a90a8";
  ctx2.lineWidth = 6;
  ctx2.beginPath();
  ctx2.moveTo(0, -8);
  ctx2.lineTo(-10, -150);
  ctx2.lineTo(-70, -230);
  ctx2.stroke();
  ctx2.translate(-70, -230);
  ctx2.rotate(0.5);
  paint(ctx2, env, polyB([[-26, 0], [26, 0], [44, 46], [-44, 46]]), "#e0a53a", { sd: 8, ow: 4.5 });
  const lf = ws.power > 0.5 ? 1 : 0.4 + 0.6 * hash(Math.floor(t * 18));
  ctx2.fillStyle = `rgba(255,224,150,${0.95 * lf})`;
  ctx2.beginPath();
  ctx2.ellipse(0, 48, 34, 8, 0, 0, TAU3);
  ctx2.fill();
  for (let k = 0; k < 3; k++) {
    ctx2.fillStyle = `rgba(255,214,130,${(0.1 - k * 0.025) * lf})`;
    ctx2.beginPath();
    ctx2.moveTo(-34 + k * 4, 50);
    ctx2.lineTo(34 - k * 4, 50);
    ctx2.lineTo(180 - k * 30, 330 + k * 20);
    ctx2.lineTo(-170 + k * 30, 330 + k * 20);
    ctx2.closePath();
    ctx2.fill();
  }
  ctx2.restore();
  paint(ctx2, env, polyB([[x + 540 - 160, top], [x + 540 - 124, top], [x + 540 - 128, top - 44], [x + 540 - 156, top - 44]]), "#4aa3c7", { sd: 5, ow: 3.5 });
  ctx2.strokeStyle = "#d24c58";
  ctx2.lineWidth = 5;
  ctx2.beginPath();
  ctx2.moveTo(x + 392, top - 40);
  ctx2.lineTo(x + 386, top - 80);
  ctx2.stroke();
  if (ws.paperOnDesk) {
    paint(ctx2, env, polyB([[x + 40, top], [x + 150, top], [x + 150, top - 8], [x + 44, top - 10]]), "#f4f1ea", { sd: 4, ow: 3.5 });
  }
  if (ws.cupOnDesk) cup(ctx2, env, x + 220, top, 1, ws.cupWobble, t);
}
function cup(ctx2, env, x, y, s, wob, t, steam = true) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.rotate(wob * Math.PI / 180);
  ctx2.scale(s, s);
  paint(ctx2, env, polyB([[-26, 0], [26, 0], [30, -64], [-30, -64]], true), "#f2eee4", { sd: 9, ow: 4.5 });
  ctx2.fillStyle = "#6a3d24";
  ctx2.fillRect(-26, -62, 54, 8);
  ctx2.strokeStyle = env.outline;
  ctx2.lineWidth = 9;
  ctx2.beginPath();
  ctx2.arc(34, -34, 15, -1.2, 1.2);
  ctx2.stroke();
  ctx2.strokeStyle = "#f2eee4";
  ctx2.lineWidth = 4.5;
  ctx2.beginPath();
  ctx2.arc(34, -34, 15, -1.2, 1.2);
  ctx2.stroke();
  if (steam) for (let i = 0; i < 3; i++) {
    const ph = (t * 0.55 + i / 3) % 1;
    ctx2.strokeStyle = `rgba(235,240,255,${0.55 * (1 - ph)})`;
    ctx2.lineWidth = 5;
    ctx2.lineCap = "round";
    ctx2.beginPath();
    ctx2.moveTo(-12 + i * 12, -70);
    ctx2.bezierCurveTo(-12 + i * 12 + Math.sin(ph * 6 + i) * 10 - ph * 8, -70 - ph * 40, -12 + i * 12 - Math.sin(ph * 5) * 10 - ph * 14, -70 - ph * 70, -12 + i * 12 + Math.sin(ph * 4) * 8 - ph * 22, -70 - ph * 100);
    ctx2.stroke();
  }
  ctx2.restore();
}
function drawCat(ctx2, ws, wenv) {
  const c = ws.cat, t = ws.t;
  const env = { ...wenv, ow: 4 };
  const body = "#8a90a6", stripe = "#5b6178", white = "#e8e6ee";
  ctx2.save();
  ctx2.translate(c.x, c.y);
  ctx2.scale(c.dir, 1);
  const blink = t % 3.4 > 3.28 ? 0.1 : 1;
  const tailW = (k) => Math.sin(t * 2.4 - k * 1.1) * (10 + k * 5);
  if (c.pose === "peek") {
    const a = clamp(c.vis);
    const bl = t % 2.6 > 2.5 ? 0.1 : 1;
    ctx2.fillStyle = `rgba(255,255,255,0)`;
    for (const ex of [-16, 16]) {
      ctx2.fillStyle = `rgba(190,255,120,${0.95 * a})`;
      ctx2.beginPath();
      ctx2.ellipse(ex, -4, 9, 11 * bl, 0, 0, TAU3);
      ctx2.fill();
      ctx2.fillStyle = `rgba(10,10,20,${a})`;
      ctx2.beginPath();
      ctx2.ellipse(ex + c.alert * 2, -4, 2.6, 9 * bl, 0, 0, TAU3);
      ctx2.fill();
    }
    ctx2.restore();
    return;
  }
  const arch = c.pose === "arch", air = c.pose === "air", run = c.pose === "run";
  const tail = [];
  for (let k = 0; k < 6; k++) tail.push([-44 - k * 9 + (run || air ? -k * 6 : 0), -22 - (arch ? k * 14 : run ? k * 5 : k * 7) + tailW(k) * (arch ? 0.3 : 1)]);
  ctx2.strokeStyle = env.outline;
  ctx2.lineWidth = arch ? 25 : 17;
  ctx2.lineCap = "round";
  ctx2.lineJoin = "round";
  ctx2.beginPath();
  ctx2.moveTo(tail[0][0], tail[0][1]);
  for (let k = 1; k < 6; k++) ctx2.lineTo(tail[k][0], tail[k][1]);
  ctx2.stroke();
  ctx2.strokeStyle = body;
  ctx2.lineWidth = arch ? 18 : 11;
  ctx2.beginPath();
  ctx2.moveTo(tail[0][0], tail[0][1]);
  for (let k = 1; k < 6; k++) ctx2.lineTo(tail[k][0], tail[k][1]);
  ctx2.stroke();
  ctx2.strokeStyle = stripe;
  ctx2.lineWidth = arch ? 18 : 11;
  ctx2.setLineDash([6, 16]);
  ctx2.beginPath();
  ctx2.moveTo(tail[0][0], tail[0][1]);
  for (let k = 1; k < 6; k++) ctx2.lineTo(tail[k][0], tail[k][1]);
  ctx2.stroke();
  ctx2.setLineDash([]);
  const g2 = c.run * 9;
  const leg = (x0, y0, x1, y1) => paint(ctx2, env, capsuleB(x0, y0, 9, x1, y1, 7), body, { sd: 4, ow: 3.5 });
  if (run) {
    leg(-26, -30, -26 + Math.sin(g2) * 30, -4 - Math.max(0, Math.cos(g2)) * 22);
    leg(-12, -28, -12 - Math.sin(g2) * 26, -4 - Math.max(0, -Math.cos(g2)) * 22);
    leg(26, -30, 28 + Math.sin(g2 + 2) * 34, -4 - Math.max(0, Math.cos(g2 + 2)) * 24);
    leg(36, -28, 38 - Math.sin(g2 + 2) * 30, -4 - Math.max(0, -Math.cos(g2 + 2)) * 24);
  } else if (air) {
    leg(-26, -40, -58, -34);
    leg(-14, -40, -46, -22);
    leg(30, -44, 66, -46);
    leg(40, -42, 72, -34);
  } else {
    leg(24, arch ? -52 : -46, arch ? 18 : 26, -4);
    leg(10, arch ? -52 : -44, 8, -4);
  }
  const hy = arch ? -70 : -40;
  paint(ctx2, env, run || air ? ellipseB(0, -42, 56, 26) : unionB(ellipseB(-8, hy, arch ? 46 : 44, arch ? 36 : 40), ellipseB(-26, hy + 10, 32, 30)), body, { sd: 10, ow: 4 });
  if (!(run || air)) {
    ctx2.fillStyle = white;
    ctx2.beginPath();
    ctx2.ellipse(22, hy + 4, 14, 26, 0.1, 0, TAU3);
    ctx2.fill();
  }
  ctx2.strokeStyle = stripe;
  ctx2.lineWidth = 5;
  ctx2.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx2.beginPath();
    ctx2.moveTo(-26 + i * 12, hy - 28);
    ctx2.lineTo(-22 + i * 12, hy - 12);
    ctx2.stroke();
  }
  if (arch) {
    ctx2.strokeStyle = env.outline;
    ctx2.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = -2.9 + i * 0.4;
      ctx2.beginPath();
      ctx2.moveTo(-6 + Math.cos(a) * 44, hy + Math.sin(a) * 38);
      ctx2.lineTo(-6 + Math.cos(a) * 58, hy + Math.sin(a) * 52);
      ctx2.stroke();
    }
  }
  const hx = run || air ? 60 : 34 + Math.sin(t * 0.8) * 3 * (1 - c.alert), hyy = run || air ? -54 : arch ? -96 : -88;
  const earT = Math.sin(t * 7) > 0.96 ? 5 : 0;
  const flat = c.alert > 0.5 || air;
  for (const [ex, tilt] of [[-14, -0.15], [14, 0.15]]) {
    paint(ctx2, env, polyB([[hx + ex - 12, hyy - 14], [hx + ex + 12, hyy - 14], [hx + ex + (flat ? tilt * 140 : tilt * 40 + earT), hyy - (flat ? 28 : 46)]]), body, { sd: 4, ow: 3.5 });
  }
  paint(ctx2, env, ellipseB(hx, hyy, 29, 25), body, { sd: 8, ow: 4 });
  ctx2.fillStyle = white;
  ctx2.beginPath();
  ctx2.ellipse(hx + 6, hyy + 11, 14, 9, 0, 0, TAU3);
  ctx2.fill();
  const ew = 1 + c.alert * 0.5;
  for (const ex of [-10, 12]) {
    ctx2.fillStyle = "#c8f06a";
    ctx2.beginPath();
    ctx2.ellipse(hx + ex, hyy - 3, 8 * ew, 9.5 * ew * blink, 0, 0, TAU3);
    ctx2.fill();
    ctx2.fillStyle = "#10101a";
    ctx2.beginPath();
    ctx2.ellipse(hx + ex + 1, hyy - 3, 2.8 - c.alert * 1.6, 8 * ew * blink, 0, 0, TAU3);
    ctx2.fill();
    ctx2.strokeStyle = env.outline;
    ctx2.lineWidth = 2.5;
    ctx2.beginPath();
    ctx2.ellipse(hx + ex, hyy - 3, 8 * ew, 9.5 * ew * blink, 0, 0, TAU3);
    ctx2.stroke();
  }
  ctx2.fillStyle = "#e88aa0";
  ctx2.beginPath();
  ctx2.moveTo(hx + 1, hyy + 6);
  ctx2.lineTo(hx + 9, hyy + 6);
  ctx2.lineTo(hx + 5, hyy + 11);
  ctx2.fill();
  ctx2.strokeStyle = env.outline;
  ctx2.lineWidth = 1.8;
  for (const s of [-1, 1]) for (const d of [-3, 4]) {
    ctx2.beginPath();
    ctx2.moveTo(hx + 5 + s * 8, hyy + 9);
    ctx2.lineTo(hx + 5 + s * 30, hyy + 9 + d + (air ? -5 : 0));
    ctx2.stroke();
  }
  ctx2.restore();
}
function drawForeground(ctx2, ws) {
  const t = ws.t;
  layerCam(ctx2, ws, 1.38);
  const sw = Math.sin(t * 1.3) * 10 + ws.gust * 20;
  const env = makeEnv({ ow: 4.5 });
  ctx2.strokeStyle = "#111";
  ctx2.lineWidth = 5;
  ctx2.beginPath();
  ctx2.moveTo(850, -400);
  ctx2.quadraticCurveTo(850 + sw, 400, 870 + sw * 1.6, 900);
  ctx2.stroke();
  const leaf = (bx, by, sx) => {
    for (let i = 0; i < 4; i++) {
      const a = -0.9 + i * 0.5 + Math.sin(t * 1.5 + i) * 0.05 + ws.gust * 0.1;
      paint(ctx2, env, capsuleB(bx, by, 14, bx + Math.sin(a) * 260 * sx, by - Math.cos(a) * 260, 5), mixC("#2e7f55", "#1f4f7a", ws.m * 0.3), { sd: 8, ow: 4.5 });
    }
  };
  leaf(2060, 2150, 1);
  leaf(190, 2160, -1);
  layerCam(ctx2, ws, 1.12);
  ctx2.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 28; i++) {
    const x = ((hash(i) * 2600 + t * (6 + hash(i + 3) * 8) * (ws.windX > 0 ? 1 : -1)) % 2600 + 2600) % 2600 - 300;
    const y = 300 + hash(i * 2.2) * 1200 + Math.sin(t * 0.7 + i) * 18;
    ctx2.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 0.9 + i));
    ctx2.beginPath();
    ctx2.arc(x, y, 2 + hash(i) * 2.2, 0, TAU3);
    ctx2.fill();
  }
  ctx2.globalAlpha = 1;
}

// src/ep/story.ts
var RX_DESK = 1320;
var TAU4 = Math.PI * 2;
var CUES = {
  WRITE0: 23.95,
  WRITE1: 25.7,
  FOLD1: 26.15,
  FOLD2: 26.8,
  FOLD3: 27.45,
  FOLD4: 28.1,
  PICK_PAPER: 23.55,
  TOSS: 29.95,
  CUP_PICK: 30.7,
  SIP: 31,
  CUP_DOWN: 37.05,
  SHRUG: 33.4,
  POINT: 35.55,
  TEXT: 36.95
};
var MOVES = [
  { t0: 8, t1: 10.4, dir: -1, steps: 2, style: "sad" },
  { t0: 11.4, t1: 13.8, dir: 1, steps: 2, style: "sad" },
  { t0: 21.5, t1: 23.35, dir: 1, steps: 3, style: "strut" },
  { t0: T.RUN, t1: T.RUN + 1.3, dir: 1, steps: 3, style: "run" }
];
var RAMP = { sad: [0.45, 0.4], strut: [0.35, 0.3], run: [0.5, 0.25] };
var START_X = 600;
var moveStartX = [];
{
  let x = START_X;
  for (const m of MOVES) {
    moveStartX.push(x);
    x += m.dir * m.steps * STYLES[m.style].D / 2;
  }
}
function moveDist(m, tt) {
  const st = STYLES[m.style];
  const dist = m.steps * st.D / 2;
  const [r1, r2] = RAMP[m.style];
  const Tm = m.t1 - m.t0;
  const vmax = dist / (Tm - (r1 + r2) / 2);
  if (tt <= 0) return 0;
  if (tt >= Tm) return dist;
  if (tt < r1) return vmax * tt * tt / (2 * r1);
  if (tt > Tm - r2) {
    const q = Tm - tt;
    return dist - vmax * q * q / (2 * r2);
  }
  return vmax * r1 / 2 + vmax * (tt - r1);
}
function locoAt(t) {
  let x = START_X;
  for (let i = 0; i < MOVES.length; i++) {
    const m = MOVES[i];
    const dist = m.steps * STYLES[m.style].D / 2;
    if (t >= m.t0 && t < m.t1) {
      const s = moveDist(m, t - m.t0);
      return { moving: true, x: moveStartX[i] + m.dir * s, s, e: dist - s, phase: startPhase(m.style) + s / STYLES[m.style].D, style: m.style, dir: m.dir, idx: i };
    }
    if (t >= m.t1) x = moveStartX[i] + m.dir * dist;
  }
  return { moving: false, x, s: 0, e: 0, phase: 0, style: "sad", dir: 1, idx: -1 };
}
function bakeSteps() {
  const out = [];
  MOVES.forEach((m) => {
    const st = STYLES[m.style];
    let prev = startPhase(m.style);
    for (let t = m.t0; t <= m.t1 + 1e-3; t += 1 / 240) {
      const ph = startPhase(m.style) + moveDist(m, t - m.t0) / st.D;
      if (Math.floor(ph * 2) > Math.floor(prev * 2)) out.push({ t, kind: m.style === "run" ? "run" : m.style === "strut" ? "hard" : "soft" });
      prev = ph;
    }
    out.push({ t: m.t1, kind: m.style === "run" ? "hard" : "soft" });
  });
  return out;
}
var rest = { aAbd: 9, aSw: 4, aFl: 14, aTw: 0, aWr: 0, bAbd: 9, bSw: 4, bFl: 14, bTw: 0, bWr: 0 };
var clasp = { aAbd: 14, aSw: 26, aFl: 62, aTw: 60, aWr: 0, bAbd: 14, bSw: 26, bFl: 62, bTw: 60, bWr: 0 };
var chestB = { bAbd: 12, bSw: 36, bFl: 128, bTw: 74, bWr: 8 };
var hangA = { aAbd: 8, aSw: 6, aFl: 18, aTw: 0, aWr: 0 };
var openA = { aAbd: 24, aSw: 50, aFl: 76, aTw: 16, aWr: 0 };
var pointA = { aAbd: 8, aSw: 86, aFl: 14, aTw: 0, aWr: 0 };
var fistsHip = { aAbd: 34, aSw: -6, aFl: 94, aTw: -36, aWr: 0, bAbd: 34, bSw: -6, bFl: 94, bTw: -36, bWr: 0 };
var shrugArms = { aAbd: 40, aSw: 22, aFl: 86, aTw: -6, aWr: 0, bAbd: 40, bSw: 22, bFl: 86, bTw: -6, bWr: 0 };
var K = (t, v = {}, hands, ease) => ({ t, v, hands, ease });
var bodyKeys = [
  K(0, { ...clasp, lean: 7, hPitch: 20, hRoll: 3, shrug: -6, drop: 6 }, ["grip", "grip"]),
  K(2.4, {}),
  K(3, { lean: 3, hPitch: 4, hRoll: -2, drop: 2 }),
  K(4.8, { lean: 6, hPitch: 12, hRoll: 3, shrug: -4 }),
  K(5.5, { shrug: -9, hPitch: 17, lean: 8 }),
  K(6, { shrug: 10, lean: 3, hPitch: 6 }, void 0, "out"),
  K(6.8, { shrug: -4, lean: 6, hPitch: 10 }),
  K(7.5, { lean: 4, hPitch: 8, ...rest, ...chestB, drop: 0, shrug: -2 }, ["relaxed", "flat"]),
  K(8, { ...hangA, gB: 0, gA: 1, hPitch: 13, lean: 5 }),
  K(10.4, { hPitch: 11 }),
  K(10.9, { hPitch: 2, lean: 2, hRoll: -4 }),
  K(11.4, { hPitch: 12, lean: 4, hRoll: 0 }),
  K(13.8, { hPitch: 12 }),
  K(14.4, { hPitch: 15, lean: 7, shrug: -7, hRoll: 4, gA: 0 }),
  K(15.2, { hPitch: 12 }),
  K(15.75, { lean: 1, hPitch: 2, shrug: 4, hRoll: -2, ...openA }, [void 0, "flat"]),
  K(16.4, { hPitch: 4, hRoll: 2, aAbd: 20, aSw: 44, aFl: 70 }, ["open"]),
  K(17.5, { ...hangA, hPitch: 5 }, ["relaxed"]),
  K(18.3, { lean: 2, hPitch: 3, shrug: 2 }),
  K(19, { lean: 1, shrug: 3 }),
  K(19.07, { lean: -3, shrug: 11, hPitch: 0 }, void 0, "out"),
  K(19.4, { lean: 1, shrug: 2, hPitch: 3 }),
  K(19.9, { lean: 3, shrug: 6, hPitch: 2 }),
  // deep inhale
  K(20.5, { lean: 3, shrug: 6, hPitch: 2 }),
  K(20.62, { lean: 2, shrug: 5, hPitch: 2 }),
  K(20.76, { lean: -6, hPitch: -10, shrug: 7, hRoll: 5, bAbd: 9, bSw: 4, bFl: 14, bTw: 0, bWr: 0 }, ["relaxed", "relaxed"], "snap"),
  K(20.88, { aAbd: 20, aSw: 58, aFl: 148, aTw: 12, drop: 4 }, ["flat"], "out"),
  K(21, { aTw: -16, aSw: 62, hPitch: -8 }, void 0, "smooth"),
  K(21.2, { ...fistsHip, drop: 12, lean: -3, hPitch: -6, hRoll: 3, shrug: 2 }, ["fist", "fist"]),
  K(21.4, { drop: 8, hRoll: 0 }),
  K(21.5, { ...rest, aFl: 30, bFl: 30, gA: 0, gB: 0, drop: 0, hPitch: -4, lean: -2, shrug: 0, grv: 0 }, ["relaxed", "relaxed"]),
  K(21.75, { ...pointA, gA: 0, gB: 1, hPitch: -3 }, ["point"]),
  K(22.55, { ...pointA, gA: 0 }),
  K(22.8, { ...rest, aFl: 30, gA: 1 }, ["relaxed"]),
  K(23.35, { gA: 0, gB: 0, drop: 6, lean: 2, hPitch: 6, grv: 0.35 }),
  K(23.5, {}, [void 0, "grip"]),
  K(24.1, {}, ["grip"]),
  K(28.3, {}, ["grip", "relaxed"]),
  K(24.4, { hPitch: 22, lean: 6 }),
  K(25.7, { hPitch: 20, lean: 6 }),
  K(26.4, { hPitch: 24, lean: 7 }),
  K(28.1, { hPitch: 18, lean: 6 }),
  K(28.6, { hPitch: -4, lean: 5, drop: 10 }, void 0, "out"),
  K(28.95, { hPitch: -6, lean: 11, drop: 16 }, void 0, "out"),
  K(29.5, { lean: 2, hPitch: -8, drop: 8, grv: 0.5 }, void 0, "out"),
  K(29.65, { ...pointA, hRoll: -3, lean: 6, hPitch: -4 }, ["point", "fist"], "out"),
  K(30.25, { lean: 1, hRoll: 2 }),
  K(30.7, { ...rest, aFl: 30, gA: 0, hPitch: 0, grv: 0.3 }, ["relaxed", "grip"]),
  K(31.55, { hPitch: -10, lean: -3 }),
  // head back for the sip
  K(31.85, { hPitch: -2, lean: 2 }),
  K(32.4, { ...shrugArms, shrug: 20, hRoll: -6, lean: 0, aWr: 14 }, ["open", "grip"]),
  K(33.2, { shrug: 4, hRoll: 0 }),
  K(33.45, { shrug: 22, hRoll: 7, hPitch: 2 }, ["open", "grip"], "out"),
  K(34.2, { shrug: 6, hRoll: 2 }),
  K(34.65, { aAbd: 8, aSw: 6, aFl: 20, aTw: 0, hRoll: -2, hPitch: -4, shrug: 3, lean: 1 }, ["relaxed"]),
  K(35.4, { ...pointA, lean: 4, hPitch: -4, hRoll: -4 }, ["point"], "out"),
  K(36.3, { aFl: 20 }),
  K(36.75, { ...rest, aFl: 30, hRoll: 0, hPitch: 0, lean: 2 }, ["relaxed"]),
  K(37.5, { drop: 56, lean: 24, hPitch: 8, aSw: -34, aFl: 60, aAbd: 4, bSw: 30, bFl: 70, gA: 1, gB: 1 }, ["fist", "fist"], "smooth"),
  // anticipation crouch
  K(37.93, { drop: 0, lean: 0, hPitch: 0, aSw: 4, aFl: 14, aAbd: 9, bSw: 4, bFl: 14, bAbd: 9, gA: 1, gB: 1, grv: 0 }, void 0, "out"),
  K(41, { drop: 0, lean: 0 })
];
var bodyTrack = new Track({ ...BODY_DEF }, bodyKeys);
var pxA = RX_DESK;
var deskUp = GROUND_Y - DESK.top;
var ikKeys = [
  K(0, { ikAw: 0, ikBw: 0 }),
  K(23.25, { ikBw: 0, ikBx: RX_DESK + 20, ikBy: 330, ikBz: 60 }),
  K(23.55, { ikBw: 1, ikBx: DESK.x + 62, ikBy: deskUp + 14, ikBz: 70 }, void 0, "smooth"),
  K(23.95, { ikBx: pxA + 112, ikBy: 548, ikBz: 92 }),
  K(23.7, { ikAw: 0, ikAx: RX_DESK + 40, ikAy: 420, ikAz: 40 }),
  K(24.15, { ikAw: 1, ikAx: pxA + 118, ikAy: 560, ikAz: 98 }),
  K(25.7, { ikAx: pxA + 118, ikAy: 560 }),
  K(25.95, { ikAx: pxA + 100, ikAy: 536, ikBx: pxA + 100, ikBy: 512, ikAz: 100, ikBz: 100 }),
  K(26.15, { ikAy: 500, ikBy: 470 }, void 0, "out"),
  K(26.32, { ikAy: 536, ikBy: 512 }),
  K(26.8, { ikAy: 500, ikBy: 470 }, void 0, "out"),
  K(26.97, { ikAy: 538, ikBy: 514 }),
  K(27.45, { ikAy: 504, ikBy: 476 }, void 0, "out"),
  K(27.62, { ikAy: 540, ikBy: 516 }),
  K(28.1, { ikAy: 508, ikBy: 480 }, void 0, "out"),
  K(28.25, { ikAx: pxA + 150, ikAy: 585, ikAz: 150, ikBw: 0 }, void 0, "out"),
  K(28.9, { ikAx: pxA + 150, ikAy: 592, ikAz: 150 }),
  K(29.1, { ikAx: pxA - 40, ikAy: 430, ikAz: -90 }, void 0, "out"),
  K(29.5, { ikAx: pxA - 40, ikAy: 430, ikAz: -90 }),
  K(29.62, { ikAx: pxA + 40, ikAy: 520, ikAz: 60, ikAw: 0 }, void 0, "out"),
  K(30.3, { ikBw: 0, ikBx: RX_DESK + 40, ikBy: 360, ikBz: 70 }),
  K(30.7, { ikBw: 1, ikBx: DESK.x + 148, ikBy: deskUp + 22, ikBz: 70 }, void 0, "smooth"),
  K(31, { ikBx: pxA + 56, ikBy: 676, ikBz: 70 }, void 0, "smooth"),
  K(31.7, { ikBx: pxA + 56, ikBy: 686 }),
  K(32, { ikBx: pxA + 78, ikBy: 520, ikBz: 92 }),
  K(36.6, { ikBx: pxA + 78, ikBy: 520 }),
  K(37.05, { ikBx: DESK.x + 148, ikBy: deskUp + 24, ikBz: 70 }, void 0, "smooth"),
  K(37.4, { ikBw: 0 })
];
var ikTrack = new Track({ ...BODY_DEF }, ikKeys);
var yawKeys = [
  K(0, { yaw: 0 }),
  K(7.55, { yaw: 0 }),
  K(8, { yaw: -90 }),
  K(10.4, { yaw: -90 }),
  K(11.3, { yaw: 90 }),
  K(13.8, { yaw: 90 }),
  K(14.5, { yaw: 0 }),
  K(21.25, { yaw: 0 }),
  K(21.5, { yaw: 90 }),
  K(23.35, { yaw: 90 }),
  K(23.85, { yaw: 52 }),
  K(24.4, { yaw: 34 }),
  K(28.1, { yaw: 22 }),
  K(29.4, { yaw: 0 }),
  K(30.35, { yaw: 54 }),
  K(31.6, { yaw: 24 }),
  K(32.2, { yaw: 8 }),
  K(34.5, { yaw: 0 }),
  K(36.6, { yaw: 0 }),
  K(36.95, { yaw: 50 }),
  K(37.5, { yaw: 40 }),
  K(37.9, { yaw: 90 }),
  K(42, { yaw: 90 })
];
var yawTrack = new Track({ yaw: 0 }, yawKeys);
var base = { ...FACE_DEF };
var F = (o) => ({ ...base, ...o });
var guilt = F({ browAi: 9, browBi: 9, browAa: -10, browBa: -10, browAy: -3, browBy: -3, eyeA: 0.72, eyeB: 0.76, slantA: -8, slantB: -7, lookY: 0.6, lookX: -0.25, shine: 0.7, wet: 0.4, smA: -0.4, smB: -0.28, press: 0.25, worry: 0.5, pale: 0.08, blush: 0.12, trem: 0.15 });
var hopeful = F({ browAi: 13, browBi: 12, browAa: -13, browBa: -11, browAy: 3, browBy: 1, eyeA: 0.97, eyeB: 1, lookY: -0.05, lookX: 0.05, shine: 0.95, wet: 0.55, smA: -0.2, smB: -0.12, worry: 0.6, pale: 0.06, trem: 0.25 });
var sigh = F({ browAi: 6, browBi: 6, browAa: -6, browBa: -6, eyeA: 0.3, eyeB: 0.32, lookY: 0.9, shine: 0.6, wet: 0.5, mOpen: 0.28, mWide: -0.6, smA: -0.3, smB: -0.2, worry: 0.3 });
var sincere = F({ browAi: 11, browBi: 12, browAa: -12, browBa: -9, browAy: 2, browBy: 0, eyeA: 0.9, eyeB: 0.93, lookY: 0, shine: 0.9, wet: 0.55, smA: -0.22, smB: -0.34, worry: 0.45, pale: 0.1, trem: 0.25 });
var bite = F({ ...sincere, bite: 1, press: 0.5, eyeA: 0.78, eyeB: 0.8, lookY: 0.45, lookX: 0.45, smA: -0.1, smB: -0.1 });
var weepy = F({ browAi: 15, browBi: 15, browAa: -17, browBa: -16, browAy: 1, browBy: 1, eyeA: 0.66, eyeB: 0.64, squint: 0.28, slantA: -6, slantB: -6, lookY: 0.3, shine: 1.1, wet: 1, smA: -0.62, smB: -0.55, trem: 0.9, worry: 0.8, blush: 0.32, pale: 0.05, press: 0.15 });
var brave = F({ browAi: 9, browBi: 9, browAa: -9, browBa: -9, browAy: 3, browBy: 3, eyeA: 0.86, eyeB: 0.86, shine: 1, wet: 0.85, press: 0.55, smA: -0.08, smB: -0.15, trem: 0.55, worry: 0.4, blush: 0.2 });
var planFlash = F({ ...sincere, smA: 0.5, smB: -0.1, browAy: 6, browAa: 6, browAi: 0, eyeA: 0.8, squint: 0.2 });
var startle = F({ ...sincere, eyeA: 1.18, eyeB: 1.2, browAy: 10, browBy: 10, browAi: 6, browBi: 6, browAa: -6, browBa: -6, pupil: 0.6, mOpen: 0.22, mWide: -0.2, smA: 0, smB: 0, wet: 0.7, pale: 0.25 });
var hold = F({ ...hopeful, eyeA: 1.02, eyeB: 1, wet: 0.88, trem: 0.5, press: 0.2, browAy: 4, streak: 1 });
var cold = F({ eyeA: 0.58, eyeB: 0.55, slantA: 12, slantB: 14, browAa: 18, browBa: 20, browAy: -6, browBy: -7, squint: 0.25, pupil: 0.8, press: 0.7, smA: 0, smB: 0, nose: 0.3, red: 0.1, nostril: 0.5 });
var smirk = F({ eyeA: 0.62, eyeB: 0.6, slantA: 6, slantB: 8, browAy: 10, browAa: -3, browBy: -4, browBa: 14, smA: 0.95, smB: 0.1, squint: 0.35, teeth: 0.2, nostril: 0.2, tongue: 0.2 });
var talkS = F({ ...smirk, smA: 0.7, smB: 0.25, browAy: 8, teeth: 0.25 });
var focus = F({ ...smirk, eyeA: 0.55, eyeB: 0.5, lookY: 0.7, browAy: 2, browBy: -2, browAa: 8, browBa: 12, smA: 0.5, smB: 0.2, tongue: 0.6 });
var sly = F({ ...smirk, browAy: 14, browBy: 0, smA: 1, smB: 0.4, teeth: 0.5, blush: 0 });
var shout = F({ ...smirk, browAy: 6, browBy: 6, browAa: 10, browBa: 12, smA: 0.4, smB: 0.4, teeth: 1, red: 0.18, vein: 0.7, nostril: 1, squint: 0.2, sweat: 0 });
var smug = F({ ...smirk, smA: 0.8, smB: 0.5, browAy: 8, browBy: 4, browBa: 4, blush: 0, squint: 0.45, teeth: 0.4 });
var shrugF = F({ ...smirk, browAy: 12, browBy: 12, browAa: -8, browBa: -8, smA: -0.45, smB: -0.45, press: 0.4, squint: 0, teeth: 0, tongue: 0 });
var grin = F({ ...smirk, browAy: 8, browBy: 8, browAa: 0, browBa: 0, smA: 1, smB: 1, teeth: 1, squint: 0.55, mOpen: 0.2, mWide: 0.9, nostril: 0.3 });
var faceKeys = [
  { t: 0, f: guilt },
  { t: 2.5, f: guilt },
  { t: 3, f: hopeful },
  { t: 4.5, f: hopeful },
  { t: 5, f: guilt },
  { t: 5.6, f: sigh },
  { t: 6.2, f: sigh },
  { t: 6.9, f: sincere },
  { t: 9.1, f: sincere },
  { t: 9.4, f: bite },
  { t: 10.2, f: bite },
  { t: 10.7, f: sincere },
  { t: 11.9, f: sincere },
  { t: 12.6, f: weepy },
  { t: 14.6, f: weepy },
  { t: 15.2, f: brave },
  { t: 15.75, f: hopeful },
  { t: 17.2, f: sincere },
  { t: 18.4, f: sincere },
  { t: 18.5, f: planFlash, ease: "out" },
  { t: 18.66, f: sincere },
  { t: 18.95, f: sincere },
  { t: 19.03, f: startle, ease: "out" },
  { t: 19.4, f: hold },
  { t: 20.5, f: hold },
  { t: 20.7, f: hold },
  { t: 20.78, f: cold, ease: "snap" },
  { t: 21, f: cold },
  { t: 21.25, f: smirk },
  { t: 21.55, f: talkS },
  { t: 23.4, f: talkS },
  { t: 23.7, f: focus },
  { t: 25.7, f: focus },
  { t: 26, f: smug },
  { t: 28.1, f: smug },
  { t: 28.4, f: sly },
  { t: 29, f: sly },
  { t: 29.5, f: shout },
  { t: 30.3, f: smug },
  { t: 30.9, f: smug },
  { t: 31.9, f: shrugF },
  { t: 33.2, f: shrugF },
  { t: 33.4, f: F({ ...shrugF, browAy: 16, browBy: 16 }) },
  { t: 34.4, f: shrugF },
  { t: 34.65, f: talkS },
  { t: 35.4, f: shout },
  { t: 36.4, f: talkS },
  { t: 36.9, f: grin },
  { t: 42, f: grin }
];
function faceAt(t) {
  const ks = faceKeys;
  if (t <= ks[0].t) return ks[0].f;
  if (t >= ks[ks.length - 1].t) return ks[ks.length - 1].f;
  let i = 0;
  while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
  const a = ks[i], b = ks[i + 1];
  const u = (t - a.t) / (b.t - a.t);
  const e = b.ease === "snap" ? smooth((u - 0.7) / 0.3) : b.ease === "out" ? 1 - Math.pow(1 - clamp(u), 3) : smooth(u);
  const o = {};
  for (const k in a.f) o[k] = lerp(a.f[k], b.f[k], e);
  return o;
}
var blinkTimes = [];
{
  let tt = 1.2, k = 0;
  while (tt < T.END) {
    blinkTimes.push(tt);
    tt += 2 + hash(k++ * 3.7) * 2;
  }
  blinkTimes.push(6.9, 14.95, 20.38, 18.72, 21.62, 30.35, 38);
  blinkTimes.sort((a, b) => a - b);
}
function blinkAt(t, slow) {
  const d = 0.17 * (1 + slow * 0.6);
  for (const b of blinkTimes) {
    const u = (t - b) / d;
    if (u < 0 || u > 1) continue;
    return u < 0.32 ? u / 0.32 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
  }
  return 0;
}
var TEARS = [[12.9, 0], [14.1, 1], [16.6, 0], [17.7, 1], [19.5, 0]];
var WIPE = T.TWIST + 0.5;
var camTrack = new Track({ follow: 0, ax: 600, fx: 0, cy: 1010, zoom: 1, roll: 0 }, [
  K(0, { follow: 0, ax: 600, cy: 1010, zoom: 0.98 }),
  K(6.8, { cy: 990, zoom: 1.18 }),
  K(7.9, { follow: 1, fx: 0, cy: 990, zoom: 1.28 }),
  K(14.6, { cy: 960, zoom: 1.4 }),
  K(16, { cy: 905, zoom: 1.9 }),
  K(19.4, { cy: 852, zoom: 3 }),
  K(20.55, { cy: 846, zoom: 3.2 }),
  K(20.8, { cy: 850, zoom: 4 }, void 0, "out"),
  K(21.4, { cy: 1010, zoom: 1.55, roll: -0.045 }),
  K(21.55, { fx: 130 }),
  K(23.3, { fx: 90, zoom: 1.5, roll: -0.03 }),
  K(24.5, { cy: 935, zoom: 1.95, roll: 0, fx: 45 }),
  K(28, { zoom: 2.3, cy: 885, fx: 25 }),
  K(28.9, { zoom: 2.95, cy: 850, fx: 6 }, void 0, "out"),
  K(29.45, { zoom: 2.3 }),
  K(29.62, { zoom: 2.9, roll: 0.03 }, void 0, "out"),
  K(30.4, { zoom: 1.75, cy: 960, roll: 0, fx: 55 }),
  K(33.3, { zoom: 1.95, cy: 930, fx: 30 }),
  K(35.4, { zoom: 2.35, cy: 880, fx: 12 }, void 0, "out"),
  K(36.8, { zoom: 1.7, cy: 960, fx: 60 }),
  K(37.7, { follow: 1, zoom: 1.35, fx: 140, cy: 1e3 }),
  K(38.1, { follow: 0, ax: 1700, zoom: 1.12, cy: 1030, fx: 0 }),
  K(39.5, { ax: 1760, zoom: 1.08 }),
  K(42, { ax: 1760 })
]);
var SHAKES = [[19.02, 7, 4], [T.TWIST + 0.26, 24, 7], [T.PHONK, 14, 5], [28.95, 14, 6], [29.62, 18, 6], [35.55, 10, 6], [T.SLAM, 30, 4.5], [CUES.PICK_PAPER, 2, 8]];
var Story = class {
  lip = new LipSync();
  duration = T.END;
  fanTab;
  constructor() {
    const n = Math.ceil(T.END * 120) + 2;
    this.fanTab = new Float32Array(n);
    let a = 0;
    for (let i = 0; i < n; i++) {
      this.fanTab[i] = a;
      a += this.fanSpeed(i / 120) / 120;
    }
  }
  fanSpeed(t) {
    let w = 9;
    if (t > 19 && t < 20.2) w = lerp(9, 2.5, smooth((t - 19) / 0.25));
    if (t >= 20.2 && t < 21.5) w = lerp(2.5, 9, smooth((t - 20.2) / 1.3));
    if (t >= 21.5) w = 12;
    return w;
  }
  audioPlan() {
    return { steps: bakeSteps(), cues: CUES };
  }
  // ------------- character kinematics
  core(t, withFace = true) {
    const tr = bodyTrack.sample(t);
    const ik = ikTrack.sample(t).v;
    const body = { ...tr.v };
    for (const k of ["ikAw", "ikAx", "ikAy", "ikAz", "ikBw", "ikBx", "ikBy", "ikBz"]) body[k] = ik[k];
    const lo = locoAt(t);
    const yaw = lo.moving ? lo.dir * 90 : yawTrack.sample(t).v.yaw;
    const mv = lo.moving ? 1 : 0;
    const br = Math.sin(t * TAU4 / 3.3);
    body.chest = 0.5 + 0.5 * br;
    body.shrug += br * 2.2;
    body.lean += br * 0.5;
    body.shiftX += vnoise(t * 0.45) * 7 * (1 - mv);
    body.bend += vnoise(t * 0.3 + 7) * 1.8 * (1 - mv);
    body.hYaw += vnoise(t * 0.5) * 2.2;
    body.hPitch += vnoise(t * 0.37 + 3) * 1.6;
    body.hRoll += vnoise(t * 0.29 + 9) * 1.3;
    body.aFl += br * 1.5;
    body.bFl += br * 1.5;
    const L = this.lip.at(t);
    if (L.speaking) {
      body.hPitch += L.emph * (L.tone === "savage" ? 6 : 3.5) - L.open * 1.2;
      body.hRoll += Math.sin(t * 2.3) * 1.2;
      if (body.ikAw < 0.5) body.aFl += L.emph * 7;
      if (body.ikBw < 0.5) body.bFl += L.emph * 5;
      body.shrug += L.emph * 2.5;
    }
    if (body.grv > 0.01 && t >= T.PHONK) {
      const b = (t - T.PHONK) / BEAT;
      const fr = b - Math.floor(b);
      const hit = Math.exp(-fr * 4.2);
      body.drop += body.grv * 20 * hit * (1 - mv);
      body.hPitch += body.grv * 7 * hit;
      body.shrug += body.grv * 5 * hit;
      body.shiftX += body.grv * 10 * Math.sin(b * Math.PI) * (1 - mv);
      body.hRoll += body.grv * 3 * Math.sin(b * Math.PI);
    }
    let feet;
    if (lo.moving) {
      const st = STYLES[lo.style];
      const edge = Math.min(lo.s, lo.e);
      const liftRamp = smooth(edge / 45);
      const amp = smooth(edge / 90);
      const g2 = gaitPose(lo.style, lo.phase, yaw, liftRamp, amp);
      feet = g2.feet;
      const gw = body.gW;
      body.drop += g2.body.drop * gw;
      body.shiftX += g2.body.shiftX * gw;
      body.lean += g2.body.lean * gw;
      body.hipTw += g2.body.hipTw * gw;
      body.twist += g2.body.twist * gw;
      body.shrug += g2.body.shrug * gw;
      body.aSw += g2.body.aSw * body.gA;
      body.aFl += g2.body.aFl * body.gA * 0.8;
      body.aAbd += g2.body.aAbd * body.gA;
      body.bSw += g2.body.bSw * body.gB;
      body.bFl += g2.body.bFl * body.gB * 0.8;
      body.bAbd += g2.body.bAbd * body.gB;
      body.hPitch += st.headNod * Math.sin(lo.phase * TAU4 * 2) * amp;
      if (lo.style === "run") {
        body.lift = Math.max(0, 0);
      }
    } else feet = standFeet(yaw, body.lift, body.tuck);
    const rootX = lo.x;
    const iks = [
      body.ikAw > 1e-3 ? { w: body.ikAw, target: [body.ikAx - rootX, body.ikAy, body.ikAz] } : null,
      body.ikBw > 1e-3 ? { w: body.ikBw, target: [body.ikBx - rootX, body.ikBy, body.ikBz] } : null
    ];
    const sw = pulse(t, CUES.WRITE0, CUES.WRITE1, 0.2, 0.15);
    if (iks[0] && sw > 0.01) {
      iks[0].target = [iks[0].target[0] + Math.sin(t * 17) * 15 * sw, iks[0].target[1] + Math.sin(t * 23) * 6 * sw, iks[0].target[2]];
    }
    const input = { yaw, body, feet, ik: iks };
    const sk = computeSkeleton(input);
    const out = { x: rootX, sk, input, hands: tr.hands, face: withFace ? this.faceFor(t, L) : FACE_DEF, yaw, loco: lo };
    return out;
  }
  faceFor(t, L) {
    const f = { ...faceAt(t) };
    const open0 = f.eyeA;
    const slow = clamp(f.wet - 0.4, 0, 1);
    const bl = blinkAt(t, slow);
    const bl2 = blinkAt(t - 0.012, slow);
    f.eyeA = open0 * (1 - bl2);
    f.eyeB = f.eyeB * (1 - bl);
    f.lookX += vnoise(t * 1.3) * 0.07;
    f.lookY += vnoise(t * 1.1 + 5) * 0.05;
    if (t > 17.6 && t < 19) {
      f.lookX += Math.sin(t * 5.5) * 0.22 * pulse(t, 17.6, 19, 0.3, 0.3);
    }
    const tr = f.trem;
    f.smA += tr * 0.16 * Math.sin(t * 36);
    f.smB += tr * 0.16 * Math.sin(t * 36 + 1.9);
    f.browAi += tr * 1.6 * Math.sin(t * 27);
    f.browBi += tr * 1.6 * Math.sin(t * 27 + 1);
    f.browAy += L.emph * 3;
    f.browBy += L.emph * 2;
    let open = L.open, wide = L.wide, speaking = L.speaking;
    for (const b of BEEPS) if (t >= b.t && t <= b.t + b.dur) {
      speaking = true;
      open = 0.5 + 0.5 * Math.abs(Math.sin((t - b.t) * 20));
      wide = Math.sin((t - b.t) * 13) * 0.8;
    }
    if (speaking) {
      f.mOpen = Math.max(f.mOpen * 0.4, open);
      f.mWide = f.mWide * 0.4 + wide * 0.9;
      if (L.tone === "savage" || open > 0.7) f.teeth = Math.max(f.teeth, open > 0.5 ? 0.7 : f.teeth);
      f.press *= 1 - clamp(open * 2);
      f.bite *= 1 - clamp(open * 3);
    }
    f.tearA = 0;
    f.tearB = 0;
    f.dropA = 0;
    f.dropB = 0;
    for (const [t0, side] of TEARS) {
      const u = (t - t0) / 1.9;
      if (u > 0 && u < 1) {
        if (side === 0) f.tearA = u;
        else f.tearB = u;
      }
      const fall = t - t0 - 1.9;
      if (fall > 0 && fall < 0.5) {
        const d = 0.5 * 2600 * fall * fall;
        if (side === 0) f.dropA = d;
        else f.dropB = d;
      }
    }
    if (t >= WIPE) {
      f.tearA = 0;
      f.tearB = 0;
      f.dropA = 0;
      f.dropB = 0;
    }
    const tearStart = 13.5;
    f.streak = (t > tearStart ? smooth((t - tearStart) / 1) : 0) * (t < WIPE ? 1 : 1 - smooth((t - WIPE) / 0.1));
    if (t >= WIPE) f.wet = 0;
    const ts = T.SHADES;
    if (t >= ts) {
      const tau = t - ts, fallT = 0.21;
      f.shades = 1;
      if (tau < fallT) f.shadesY = 1250 * (1 - (tau / fallT) ** 2);
      else {
        const b = tau - fallT;
        f.shadesY = 26 * Math.exp(-b * 11) * Math.abs(Math.sin(b * 22));
        f.flare = Math.exp(-b * 6) * (b < 0.5 ? 1 : 0);
      }
    }
    return f;
  }
  // ------------- world state at t
  worldState(t, S, cam, cat) {
    const m = smooth((t - (T.TWIST + 0.2)) / 0.06);
    let flash = 0;
    const lt = t - T.LIGHTNING;
    if (lt > 0 && lt < 0.9) flash = lt < 0.06 ? 1 : lt < 0.1 ? 0.15 : lt < 0.2 ? 0.85 : Math.max(0, 0.5 * (1 - (lt - 0.2) / 0.7));
    if (t > 13.3 && t < 13.5) flash = Math.max(flash, 0.35 * (1 - (t - 13.3) / 0.2));
    const tw = t - (T.TWIST + 0.26);
    if (tw > 0 && tw < 0.18) flash = Math.max(flash, 0.7 * (1 - tw / 0.18));
    const b = (t - T.PHONK) / BEAT;
    const beatPulse = t >= T.PHONK ? Math.exp(-(b - Math.floor(b)) * 4) : 0;
    const gust = clamp(0.12 + vnoise(t * 0.5) * 0.1 + pulse(t, 4.6, 6.6, 0.8, 1) * 0.35 + pulse(t, 13.8, 15.2, 0.6, 0.8) * 0.4 + pulse(t, 18.9, 20.6, 0.2, 1) * 0.8 + (m > 0.5 ? 0.25 : 0) + pulse(t, T.SLAM, T.SLAM + 1.4, 0.03, 0.8));
    let door = 0;
    if (t > 19.2) door = 17 * smooth((t - 19.2) / 0.9);
    if (t > T.SLAM) {
      const k = t - T.SLAM;
      door = k < 0.13 ? lerp(17, 0, smooth(k / 0.13)) : 5 * Math.exp(-(k - 0.13) * 9) * Math.abs(Math.sin((k - 0.13) * 16));
    }
    const decay = (t0, a, k, w) => t > t0 ? a * Math.exp(-(t - t0) * k) * Math.cos((t - t0) * w) : 0;
    const frameSwing = decay(T.TWIST + 0.26, 4, 2.2, 9) + decay(T.SLAM, 11, 1.3, 8) + decay(CUES.PICK_PAPER, 1.5, 2, 8);
    const lampSwing = decay(T.SLAM, 7, 1.5, 7) + decay(CUES.PICK_PAPER, 2.5, 2, 10);
    const wob = decay(T.SLAM, 5, 3.5, 26) + decay(CUES.CUP_DOWN, 3.5, 5, 28);
    const react = pulse(t, T.TWIST + 0.3, T.TWIST + 5.8, 0.4, 1.2) + pulse(t, T.SLAM, T.SLAM + 3, 0.2, 1);
    const idx = Math.min(this.fanTab.length - 2, Math.floor(t * 120));
    const fanAngle = lerp(this.fanTab[idx], this.fanTab[idx + 1], t * 120 - idx);
    const power = t > 19.02 && (t < 19.13 || t > 19.2 && t < 19.32 || t > 19.45 && t < 19.5) ? 0 : 1;
    return {
      t,
      S,
      cam,
      m,
      flash,
      beatPulse,
      neonPhase: Math.floor(Math.max(0, b)),
      doorAngle: door,
      frameSwing,
      lampSwing,
      fanAngle,
      fanSpeed: this.fanSpeed(t),
      gust,
      react: clamp(react),
      power,
      cat,
      paperOnDesk: t < CUES.PICK_PAPER,
      cupOnDesk: t < CUES.CUP_PICK || t >= CUES.CUP_DOWN,
      cupWobble: wob,
      windX: -220
    };
  }
  catAt(t) {
    const t0 = T.TWIST;
    const seat = { x: CHAIR.x + 14, y: 1294 };
    if (t < t0 + 0.02) return { x: seat.x, y: seat.y, pose: "sit", dir: -1, run: 0, alert: pulse(t, T.LIGHTNING, T.LIGHTNING + 0.7, 0.03, 0.4), vis: 1 };
    if (t < t0 + 0.25) {
      const u = (t - t0 - 0.02) / 0.23;
      return { x: seat.x, y: seat.y - 20 * Math.sin(u * Math.PI), pose: "arch", dir: 1, run: 0, alert: 1, vis: 1 };
    }
    if (t < t0 + 0.75) {
      const u = (t - t0 - 0.25) / 0.5;
      return { x: lerp(seat.x, 1300, u), y: lerp(seat.y, 1498, u) - 170 * 4 * u * (1 - u), pose: "air", dir: 1, run: 0, alert: 1, vis: 1 };
    }
    if (t < t0 + 1.2) {
      const u = (t - t0 - 0.75) / 0.45;
      return { x: lerp(1300, 1470, u), y: 1498, pose: "run", dir: 1, run: (t - t0) * 2.2, alert: 0.8, vis: 1 };
    }
    if (t < t0 + 2) return { x: 1560, y: 1450, pose: "hidden", dir: 1, run: 0, alert: 0, vis: 0 };
    return { x: 1560, y: 1442, pose: "peek", dir: 1, run: 0, alert: smooth((t - t0 - 2) / 1), vis: smooth((t - t0 - 2) / 0.6) };
  }
  cameraAt(t) {
    const ck = camTrack.sample(t).v;
    const lag = this.core(t - 0.12, false);
    const cx = lerp(ck.ax, lag.x + ck.fx, ck.follow);
    let sx = vnoise(t * 0.7) * 2.2, sy = vnoise(t * 0.6 + 4) * 2;
    for (const [te, amp, k] of SHAKES) {
      const d = t - te;
      if (d > 0 && d < 1.6) {
        const e = amp * Math.exp(-d * k);
        sx += e * Math.sin(d * 63);
        sy += e * Math.cos(d * 51);
      }
    }
    return { cx, cy: ck.cy, zoom: ck.zoom, roll: ck.roll, sx, sy };
  }
  // ------------- full frame
  render(ctx2, t, S) {
    t = clamp(t, 0, T.END);
    const cam = this.cameraAt(t);
    const cat = this.catAt(t);
    const ws = this.worldState(t, S, cam, cat);
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.fillStyle = "#05060f";
    ctx2.fillRect(0, 0, 1080 * S, 1920 * S);
    drawBack(ctx2, ws);
    const c0 = this.core(t);
    const m = ws.m;
    const lightK = 0.55 + 0.45 * Math.exp(-(((c0.x - 600) / 900) ** 2));
    const grade = (a, b) => lerp(a, b, m);
    const dim = lerp(0.84 + 0.16 * lightK, 1, m);
    const fl = ws.flash;
    const beatIdx = ws.neonPhase;
    const env = makeEnv({
      L: [-0.86, -0.5],
      mul: [grade(0.86, 1) * dim, grade(0.9, 0.95) * dim, grade(1.08, 1) * dim],
      add: [grade(2, 3) + 90 * fl, grade(6, 0) + 90 * fl, grade(18, 6) + 100 * fl],
      rim: m > 0.5 ? beatIdx % 2 ? "rgba(255,92,222,0.95)" : "rgba(80,240,255,0.95)" : null,
      rimW: 4 + 3 * ws.beatPulse,
      ow: 5.2
    });
    const hist = [this.core(t - 0.07, false), this.core(t - 0.14, false)];
    const headAt = (c) => [c.x + c.sk.headC[0], -c.sk.headC[1]];
    const h0 = headAt(c0), h1 = headAt(hist[0]), h2 = headAt(hist[1]);
    const clampv = (v, a) => clamp(v, -a, a);
    const hair = [clampv(-(h0[0] - h1[0]) * 1.5 - (h1[0] - h2[0]) * 0.7 + ws.windX * 0.01 * 0, 30), clampv(-(h0[1] - h1[1]) * 1.4 - (h1[1] - h2[1]) * 0.6 + 2 + Math.sin(t * 5) * 1.2, 30)];
    const s0 = c0.sk.spineTop, s1 = hist[0].sk.spineTop, s2 = hist[1].sk.spineTop;
    const swing = [clampv(-(c0.x + s0[0] - (hist[0].x + s1[0])) * 1.7 - (hist[0].x + s1[0] - (hist[1].x + s2[0])) * 0.8, 26), clampv((s0[1] - s1[1]) * 1.5, 18)];
    layerCam(ctx2, ws, 1);
    drawGroundShadow(ctx2, env, c0.sk, c0.x, GROUND_Y, lerp(0.6 + 0.4 * lightK, 1, m));
    const out = drawCharacter(ctx2, env, c0.sk, { rx: c0.x, ry: GROUND_Y, face: c0.face, hands: c0.hands, hair, swing, time: t, breath: 0.5 + 0.5 * Math.sin(t * TAU4 / 3.3) });
    this.drawProps(ctx2, ws, env, c0, out, t);
    for (const b of BEEPS) if (t >= b.t && t <= b.t + b.dur) {
      const [mx, my] = out.mouth;
      ctx2.save();
      ctx2.translate(mx, my + 4);
      ctx2.rotate(-0.04);
      ctx2.fillStyle = "#0a0a10";
      ctx2.strokeStyle = "#fff";
      ctx2.lineWidth = 4;
      ctx2.beginPath();
      ctx2.roundRect(-92, -26, 184, 52, 10);
      ctx2.fill();
      ctx2.stroke();
      ctx2.fillStyle = "#ffd400";
      ctx2.font = '900 34px "Hind Siliguri", Arial, sans-serif';
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.fillText("BEEP!", 0, 2);
      ctx2.restore();
    }
    drawForeground(ctx2, ws);
    this.overlay(ctx2, ws, t, S);
  }
  drawProps(ctx2, ws, env, c, out, t) {
    const hA = out.hand[0], hB = out.hand[1];
    const dpx = DESK.x + 62, dpy = DESK.top - 12;
    if (t >= CUES.PICK_PAPER) {
      let px = 0, py = 0, rot = 0, vis = true;
      const glide = smooth((t - CUES.PICK_PAPER) / 0.2);
      if (t < 28.2) {
        const fold = t < CUES.FOLD1 ? 0 : 0;
        void fold;
        if (t < 25.9) {
          px = hB[0];
          py = hB[1];
          rot = -0.1;
        } else {
          px = (hA[0] + hB[0]) / 2;
          py = (hA[1] + hB[1]) / 2;
          rot = 0;
        }
        px = lerp(dpx, px, glide);
        py = lerp(dpy, py, glide);
      } else if (t < CUES.TOSS) {
        px = hA[0];
        py = hA[1] - 6;
        rot = 0.15 + Math.sin(t * 9) * (t > 28.9 && t < 29.4 ? 0.12 : 0.02);
      } else {
        const u = t - CUES.TOSS;
        const x0 = RX_DESK + 150, y0 = GROUND_Y - 600, vx = -380, vy = -520, g2 = 2300;
        const floorY = GROUND_Y + 30;
        let y = y0 + vy * u + 0.5 * g2 * u * u;
        let x = x0 + vx * u;
        const tHit = (-vy + Math.sqrt(vy * vy + 2 * g2 * (floorY - y0))) / g2;
        if (u > tHit) {
          const k = u - tHit;
          const vb = -(vy + g2 * tHit) * 0.3;
          y = floorY + (vb * k + 0.5 * g2 * k * k);
          if (y > floorY || k > -2 * vb / g2) y = floorY;
          x = x0 + vx * tHit + vx * 0.15 * Math.min(k, 0.4);
        }
        px = x;
        py = y;
        rot = u < tHit ? u * 7 : 7 * tHit + 0.5 * Math.min(1, (u - tHit) * 3);
        vis = true;
      }
      if (vis) {
        const folds = (t >= CUES.FOLD1 ? 1 : 0) + (t >= CUES.FOLD2 ? 1 : 0) + (t >= CUES.FOLD3 ? 1 : 0) + (t >= CUES.FOLD4 ? 1 : 0);
        let w = 70, h = 92;
        for (let i = 0; i < folds; i++) {
          if (i % 2 === 0) h /= 2;
          else w /= 2;
        }
        const ft = [CUES.FOLD1, CUES.FOLD2, CUES.FOLD3, CUES.FOLD4].map((f) => t - f).find((d) => d >= 0 && d < 0.2);
        if (ft !== void 0) h *= 0.55 + 0.45 * smooth(ft / 0.2);
        ctx2.save();
        ctx2.translate(px, py);
        ctx2.rotate(rot);
        paint(ctx2, env, polyB([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), "#f6f3ea", { sd: 6, ow: 3.5 });
        if (folds < 2 && t < 28.2) {
          ctx2.strokeStyle = "#6a7aa0";
          ctx2.lineWidth = 2.2;
          for (let i = 0; i < 5; i++) {
            const ww = t > CUES.WRITE0 ? Math.min(1, (t - CUES.WRITE0) / 1.5 - i * 0.15) : 0;
            if (ww > 0) {
              ctx2.beginPath();
              ctx2.moveTo(-w / 2 + 8, -h / 2 + 12 + i * 12);
              ctx2.lineTo(-w / 2 + 8 + (w - 16) * clamp(ww), -h / 2 + 12 + i * 12 + Math.sin(i) * 1.5);
              ctx2.stroke();
            }
          }
        }
        ctx2.restore();
      }
    }
    const pw = pulse(t, CUES.WRITE0 - 0.1, CUES.WRITE1 + 0.1, 0.1, 0.1);
    if (pw > 0.05) {
      ctx2.save();
      ctx2.globalAlpha = pw;
      paint(ctx2, env, capsuleB(hA[0] - 6, hA[1] + 10, 5, hA[0] + 30, hA[1] - 36, 4), "#d24c58", { sd: 3, ow: 3 });
      ctx2.restore();
    }
    if (t >= CUES.CUP_PICK && t < CUES.CUP_DOWN) {
      const g2 = smooth((t - CUES.CUP_PICK) / 0.15) * (1 - smooth((t - (CUES.CUP_DOWN - 0.12)) / 0.12));
      const cx0 = DESK.x + 170, cy0 = DESK.top;
      const tilt = pulse(t, CUES.SIP, CUES.SIP + 0.75, 0.3, 0.2) * -38;
      cup(ctx2, env, lerp(cx0, hB[0] - 8, g2), lerp(cy0, hB[1] + 40, g2), 1, tilt, t, t < CUES.SIP + 0.2 || t > CUES.SIP + 0.7);
    }
    void c;
    void ws;
  }
  // ------------- screen-space overlay: grade, FX, titles, subtitles
  overlay(ctx2, ws, t, S) {
    ctx2.setTransform(S, 0, 0, S, 0, 0);
    const g2 = ctx2.createRadialGradient(540, 960, 520, 540, 960, 1250);
    g2.addColorStop(0, "rgba(0,0,0,0)");
    g2.addColorStop(1, `rgba(4,4,18,${0.42 - ws.m * 0.12})`);
    ctx2.fillStyle = g2;
    ctx2.fillRect(0, 0, 1080, 1920);
    if (ws.m > 0.5) {
      const nx = ctx2.createLinearGradient(0, 0, 700, 0);
      const col = ws.neonPhase % 2 ? "255,70,210" : "60,230,255";
      nx.addColorStop(0, `rgba(${col},${0.08 + 0.2 * ws.beatPulse})`);
      nx.addColorStop(1, `rgba(${col},0)`);
      ctx2.fillStyle = nx;
      ctx2.fillRect(0, 0, 1080, 1920);
    }
    if (ws.power < 0.5) {
      ctx2.fillStyle = "rgba(2,4,16,0.5)";
      ctx2.fillRect(0, 0, 1080, 1920);
    }
    if (ws.flash > 0.01) {
      ctx2.fillStyle = `rgba(235,240,255,${0.34 * ws.flash})`;
      ctx2.fillRect(0, 0, 1080, 1920);
    }
    const sl = t - (T.TWIST + 0.26);
    if (sl > 0 && sl < 0.55) {
      ctx2.save();
      ctx2.translate(540, 900);
      ctx2.fillStyle = `rgba(255,255,255,${0.85 * (1 - sl / 0.55)})`;
      for (let i = 0; i < 46; i++) {
        const a = i / 46 * TAU4 + hash(i) * 0.1;
        const w = 0.025 + hash(i + 3) * 0.03;
        ctx2.beginPath();
        ctx2.moveTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500);
        ctx2.lineTo(Math.cos(a) * (480 + hash(i + 9) * 160), Math.sin(a) * (480 + hash(i + 9) * 160));
        ctx2.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500);
        ctx2.fill();
      }
      ctx2.restore();
    }
    const rl = t - T.RUN;
    if (rl > 0.3 && rl < 1.3) {
      ctx2.strokeStyle = "rgba(255,255,255,0.35)";
      ctx2.lineWidth = 4;
      for (let i = 0; i < 16; i++) {
        const y = 200 + hash(i) * 1500;
        const x = ((hash(i + 5) * 1400 - t * 3600) % 1400 + 1400) % 1400 - 160;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.lineTo(x + 140 + hash(i) * 160, y);
        ctx2.stroke();
      }
    }
    const fin = 1 - smooth(t / 0.45), fout = smooth((t - (T.END - 0.4)) / 0.4);
    if (fin > 1e-3 || fout > 1e-3) {
      ctx2.fillStyle = `rgba(0,0,0,${Math.max(fin, fout)})`;
      ctx2.fillRect(0, 0, 1080, 1920);
    }
    if (t >= CUES.TEXT) {
      const u = t - CUES.TEXT;
      const k = u < 0.4 ? 1 + 0.35 * Math.exp(-u * 9) * Math.cos(u * 22) : 1;
      ctx2.save();
      ctx2.translate(540, 360);
      ctx2.scale(k, k);
      ctx2.globalAlpha = smooth(u / 0.12);
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.lineJoin = "round";
      ctx2.font = '900 92px "Hind Siliguri", Arial, sans-serif';
      const lines = ["Tag that fake", "emotional friend!"];
      lines.forEach((ln, i) => {
        const y = i * 108;
        ctx2.strokeStyle = "#0c0a1a";
        ctx2.lineWidth = 22;
        ctx2.strokeText(ln, 0, y);
        ctx2.fillStyle = i ? "#ffd400" : "#ffffff";
        ctx2.fillText(ln, 0, y);
      });
      ctx2.restore();
    }
    this.subtitles(ctx2, t);
  }
  subtitles(ctx2, t) {
    let sub2 = null;
    for (const b of BEEPS) if (t >= b.t - 0.05 && t <= b.t + b.dur + 0.1) sub2 = b.sub;
    if (!sub2) {
      for (const c of CLIPS) if (t >= c.start - 0.05 && t <= clipEnd(c) + 0.35) sub2 = c.sub;
    }
    if (!sub2) return;
    const lines = sub2.split("\n");
    ctx2.save();
    ctx2.textAlign = "left";
    ctx2.textBaseline = "middle";
    ctx2.lineJoin = "round";
    let fs2 = 58;
    const fam = '"Hind Siliguri", "Noto Sans Bengali", "Nirmala UI", sans-serif';
    ctx2.font = `800 ${fs2}px ${fam}`;
    const widest = Math.max(...lines.map((ln) => ctx2.measureText(ln.replace(/\*\*/g, "")).width));
    if (widest > 960) {
      fs2 = Math.floor(fs2 * 960 / widest);
      ctx2.font = `800 ${fs2}px ${fam}`;
    }
    const y0 = 1560 - (lines.length - 1) * 34;
    lines.forEach((ln, li) => {
      const segs = ln.split("**").map((s, i) => ({ s, hi: i % 2 === 1 }));
      const w = segs.reduce((a, s) => a + ctx2.measureText(s.s).width, 0);
      let x = 540 - w / 2;
      const y = y0 + li * 76;
      for (const sg of segs) {
        ctx2.strokeStyle = "#0a0814";
        ctx2.lineWidth = 15;
        ctx2.strokeText(sg.s, x, y);
        x += ctx2.measureText(sg.s).width;
      }
      x = 540 - w / 2;
      for (const sg of segs) {
        ctx2.fillStyle = sg.hi ? "#ffd400" : "#ffffff";
        ctx2.fillText(sg.s, x, y);
        x += ctx2.measureText(sg.s).width;
      }
    });
    ctx2.restore();
  }
};

// src/film.ts
var g = globalThis;
g.Path2D = Path2D2;
var FONT = "../stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const fam of ["Hind Siliguri", "Noto Sans Bengali", "Nirmala UI", "sans-serif"])
  try {
    GlobalFonts.registerFromPath(FONT, fam);
  } catch {
  }
var W = 1080;
var H = 1920;
var FPS = 60;
var DUR = T.END;
var canvas = createCanvas(W, H);
var ctx = canvas.getContext("2d");
var story = new Story();
function renderFrameAt(t) {
  story.render(ctx, t, 1);
}
function frameRGBA() {
  const d = ctx.getImageData(0, 0, W, H).data;
  return Buffer.from(d.buffer, d.byteOffset, d.byteLength);
}
function framePNG() {
  return canvas.toBuffer("image/png");
}
function writePNG(p) {
  fs.writeFileSync(p, framePNG());
}
export {
  DUR,
  FPS,
  H,
  W,
  framePNG,
  frameRGBA,
  renderFrameAt,
  writePNG
};
