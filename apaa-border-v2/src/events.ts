import fs from "node:fs";
import { rt, DUR } from "./film.bundle.mjs";
import { buildSfx } from "../lib/ep/audio";
const sfx = buildSfx(rt).map((s) => ({ t: +s.t.toFixed(4), k: s.type, ...(s.v !== undefined ? { g: s.v } : {}) }));
const kinds: Record<string, number> = {};
for (const e of sfx) kinds[e.k] = (kinds[e.k] ?? 0) + 1;
console.log("sfx", sfx.length, JSON.stringify(kinds));
fs.writeFileSync(new URL("../assets/events.json", import.meta.url).pathname, JSON.stringify({ dur: DUR, sfx }));
