// bed-only render (same deterministic graph, voices muted) so the mix can be mastered with stems
import fs from "node:fs";
import { OfflineAudioContext } from "web-audio-engine";
import { Story } from "./ep/story";
import { renderMix } from "./ep/audio";

const SR = 44100;
(globalThis as unknown as Record<string, unknown>).OfflineAudioContext = OfflineAudioContext;

function wavFloat32(path: string, chans: Float32Array[], sr: number) {
  const n = chans[0].length, nc = chans.length, bytes = n * nc * 4;
  const b = Buffer.alloc(44 + bytes);
  b.write("RIFF", 0); b.writeUInt32LE(36 + bytes, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(nc, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * nc * 4, 28); b.writeUInt16LE(nc * 4, 32); b.writeUInt16LE(32, 34);
  b.write("data", 36); b.writeUInt32LE(bytes, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) { b.writeFloatLE(chans[c][i], o); o += 4; }
  fs.writeFileSync(path, b);
}

(async () => {
  const story = new Story();
  const buf = (await renderMix({}, story.audioPlan())) as unknown as { numberOfChannels: number; length: number; getChannelData: (i: number) => Float32Array };
  const chans: Float32Array[] = [];
  for (let i = 0; i < buf.numberOfChannels; i++) chans.push(Float32Array.from(buf.getChannelData(i)));
  wavFloat32("build/bed-raw.wav", chans, SR);
  console.log("bed", (buf.length / SR).toFixed(2), "s");
})().catch((e) => { console.error(e); process.exit(1); });
