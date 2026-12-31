// offline render of the engine's own audio plan (no browser)
import fs from "node:fs";
import { OfflineAudioContext } from "web-audio-engine";
import { Story } from "./ep/story";
import { CLIPS, T } from "./ep/plan";
import { renderMix } from "./ep/audio";

const SR = 44100;
const g = globalThis as unknown as Record<string, unknown>;
g.OfflineAudioContext = OfflineAudioContext;

function wavFloat32(path: string, chans: Float32Array[], sr: number) {
  const n = chans[0].length, nc = chans.length;
  const bytes = n * nc * 4;
  const b = Buffer.alloc(44 + bytes);
  b.write("RIFF", 0); b.writeUInt32LE(36 + bytes, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(nc, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * nc * 4, 28); b.writeUInt16LE(nc * 4, 32); b.writeUInt16LE(32, 34);
  b.write("data", 36); b.writeUInt32LE(bytes, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) { b.writeFloatLE(chans[c][i], o); o += 4; }
  fs.writeFileSync(path, b);
}

async function main() {
  const story = new Story();
  const probe = new OfflineAudioContext(1, 1024, SR) as unknown as { createBuffer: (c: number, n: number, s: number) => any };
  const voices: Record<string, any> = {};
  for (const c of CLIPS) {
    const p = `build/vo/${c.key}.f32`;
    if (!fs.existsSync(p)) { console.log("MISSING", c.key); continue; }
    const raw = fs.readFileSync(p);
    const x = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    const buf = probe.createBuffer(1, x.length, SR);
    buf.getChannelData(0).set(x);
    voices[c.key] = buf;
    console.log("vo", c.key, x.length / SR, "s  (slot", c.start, "->", c.start + c.dur, ")");
  }
  const plan = story.audioPlan();
  console.log("steps", plan.steps.length, "cues", Object.keys(plan.cues).length);
  const t0 = Date.now();
  const buf = (await renderMix(voices, plan)) as unknown as { numberOfChannels: number; length: number; getChannelData: (i: number) => Float32Array };
  console.log("mixed", buf.numberOfChannels, "ch", (buf.length / SR).toFixed(2), "s in", ((Date.now() - t0) / 1000).toFixed(1), "s");
  const chans: Float32Array[] = [];
  for (let i = 0; i < buf.numberOfChannels; i++) chans.push(Float32Array.from(buf.getChannelData(i)));
  wavFloat32("build/mix-raw.wav", chans, SR);
  console.log("dur", T.END);
}
main().catch((e) => { console.error(e); process.exit(1); });
