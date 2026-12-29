import fs from "node:fs";
import { buildSfx, DURATION } from "../lib/ep/engine";
import { genMusicDump } from "../lib/ep/audio";
const sfx = (buildSfx() as any[]).filter((e) => e.k !== "tts" || true);
const music = genMusicDump() as any[];
const kinds: Record<string, number> = {};
for (const e of sfx) kinds[e.k ?? "?"] = (kinds[e.k ?? "?"] ?? 0) + 1;
console.log("sfx", sfx.length, JSON.stringify(kinds));
console.log("music", music.length, JSON.stringify(music.slice(0, 3)));
fs.writeFileSync(new URL("../assets/events.json", import.meta.url).pathname,
  JSON.stringify({ dur: DURATION, sfx, music }));
