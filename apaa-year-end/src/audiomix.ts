// offline audio render: the engine's own AudioEngine, driven by a pure-JS OfflineAudioContext
import "./shim";
import fs from "node:fs";
import * as THREE from "three";
import { OfflineAudioContext } from "web-audio-engine";
import { HERO, FRIEND } from "./ep/engine";
import { World } from "./ep/world";
import { Character } from "./ep/character";
import { Director, CUES, DURATION } from "./ep/episode";
import { makeLights } from "./ep/toon";
import { AudioEngine, STYLE, trimSilence, wsola } from "./ep/audio";
import { rebuild, total } from "./ep/timeline";

const SR = 48000;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.1, 80);
const rig = makeLights(scene);
const world = new World(scene);
const hero = new Character(HERO);
const friend = new Character(FRIEND);
scene.add(hero.root, friend.root);
const director = new Director(hero, friend, world, rig, camera);

const g = globalThis as unknown as Record<string, unknown>;
const readF32 = (id: string) => {
  const b = fs.readFileSync(`assets/f32/${id}.f32`);
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
};

// --- voice: same maths as AudioEngine.computeFit -----------------------------
const proc = new Map<string, Float32Array>();
const durs: Record<string, number> = {};
const rates: Record<string, number> = {};
console.log("%-5s %6s %6s %6s  %s", "cue", "take", "proc", "slot", "style");
for (const c of CUES) {
  const slot = c.end - c.start;
  durs[c.id] = slot;
  rates[c.id] = 1;
  if (!c.text) continue;
  const p = `assets/f32/${c.id}.f32`;
  if (!fs.existsSync(p)) { console.log("  missing", c.id); continue; }
  const st = STYLE[c.style] ?? STYLE.soft;
  const x = trimSilence(readF32(c.id), SR);
  const y = wsola(x, st.p / st.r, SR);
  proc.set(c.id, y);
  rates[c.id] = st.p;
  durs[c.id] = y.length / SR / st.p + 0.06;
  console.log("%-5s %6.2f %6.2f %6.2f  %s", c.id, x.length / SR, y.length / SR / st.p, slot, c.style);
}
rebuild(CUES, durs, DURATION);
const TOTAL = total();
console.log("video total", TOTAL.toFixed(3), "s (script", DURATION, "+ tail)");

// --- offline context --------------------------------------------------------
const ctx = new OfflineAudioContext(2, Math.ceil((TOTAL + 1.2) * SR), SR) as unknown as AudioContext;
const anyCtx = ctx as unknown as Record<string, unknown>;
if (typeof anyCtx.createMediaStreamDestination !== "function")
  anyCtx.createMediaStreamDestination = () => {
    const sink = ctx.createGain();
    (sink as unknown as { stream: unknown }).stream = { getAudioTracks: () => [] };
    return sink;
  };
anyCtx.resume = () => Promise.resolve();
g.AudioContext = function () { return ctx; };
g.webkitAudioContext = g.AudioContext;

const engine = new AudioEngine();
(engine as unknown as { ensure(): AudioContext }).ensure();
engine.rates = rates;
engine.durs = durs;
// AudioEngine.voice() reads the *processed* buffer from .proc (Map<AudioBuffer>), and falls back to a
// babble synth when it is empty — so the wsola output must be uploaded as AudioBuffers, not Float32Arrays.
const abufs = new Map<string, AudioBuffer>();
// Per-style makeup. The browser chain leans on DynamicsCompressor to even out the soft takes against
// the gravel ones; offline that node is a no-op (see README), so the difference (-14 dB measured
// between a1 and c2) is made up here instead of by touching the engine's bus balance.
const MAKEUP: Record<string, number> = { soft: 2.8, sad: 2.8, gravel: 1.0, punch: 1.0 };
for (const [id, y] of proc) {
  const st = (CUES.find((c) => c.id === id)?.style ?? "soft") as string;
  const k = MAKEUP[st] ?? 1;
  const buf = ctx.createBuffer(1, y.length, SR);
  const z = new Float32Array(y.length);
  for (let i = 0; i < y.length; i++) z[i] = y[i] * k;
  buf.copyToChannel(z, 0);
  abufs.set(id, buf);
}
(engine as unknown as { proc: Map<string, AudioBuffer> }).proc = abufs;
(engine as unknown as { buffers: Map<string, AudioBuffer> }).buffers = new Map(abufs);
const STEM = process.env.STEM ?? "";
const stub = (k: string) => { (engine as unknown as Record<string, unknown>)[k] = () => {}; };
if (STEM === "voice") { stub("music"); stub("rain"); stub("sfxOne"); }
if (STEM === "music") { stub("voice"); }
engine.play(0, director.sfx);
console.log("sfx events", director.sfx.length);

const t0 = Date.now();
const rendered = await (ctx as unknown as { startRendering(): Promise<AudioBuffer> }).startRendering();
console.log("rendered", rendered.length / SR, "s in", ((Date.now() - t0) / 1000).toFixed(1), "s");

const L = rendered.getChannelData(0);
const R = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : L;
let peak = 0;
for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
// master: land the mix at -1.2 dBFS like the 2D engine's mixer
const gain = STEM ? 1 : Math.pow(10, -1.2 / 20) / (peak + 1e-9);
const pcm = Buffer.alloc(L.length * 4);
let o = 0;
for (let i = 0; i < L.length; i++) {
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * gain * 32767))), o); o += 2;
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * gain * 32767))), o); o += 2;
}
fs.mkdirSync("build", { recursive: true });
if (STEM) {
  const f = new Float32Array(L.length * 2);
  for (let i = 0; i < L.length; i++) { f[2 * i] = L[i]; f[2 * i + 1] = R[i]; }
  fs.writeFileSync(`build/${STEM}.f32`, Buffer.from(f.buffer));
  console.log("stem", STEM, (L.length / SR).toFixed(2), "s  peak", (20 * Math.log10(peak)).toFixed(1), "dBFS");
} else {
  fs.writeFileSync("build/mix.raw", pcm);
}
fs.writeFileSync("build/mix.json", JSON.stringify({ dur: TOTAL, sr: SR, peak: 20 * Math.log10(peak), durs, rates }, null, 1));
console.log("peak", (20 * Math.log10(peak)).toFixed(2), "dBFS → build/mix.raw");
