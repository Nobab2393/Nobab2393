import fs from "node:fs";
import { makeFullTimeline } from "../lib/anim/timeline";
const tl = makeFullTimeline();
const out = { total: tl.total, vo: [], dlg: [], sfx: tl.sfx, scenes: [] };
for (const s of tl.scenes) {
  const d = s.def, end = s.start + d.dur;
  const music = [];
  for (let t = 0; t < d.dur; t += 0.05) music.push([+t.toFixed(2), d.music ? +d.music(t).toFixed(3) : 0.6]);
  out.scenes.push({ id: d.id, start: s.start, dur: d.dur, amb: d.amb ?? null, music });
}
for (const v of tl.vo) {
  const sc = [...tl.scenes].reverse().find((s) => v.t >= s.start);
  out.vo.push({ t: v.t, dur: v.dur, text: v.text, scene: sc.def.id });
}
for (const d of tl.dlg) out.dlg.push({ t: d.t, dur: d.dur, who: d.who, text: d.text });
fs.writeFileSync("assets/cues.json", JSON.stringify(out));
console.log("vo", out.vo.length, "dlg", out.dlg.length, "sfx", out.sfx.length, "total", out.total);
console.log(out.vo.filter(v=>v.scene==="fall").map(v=>v.t).join(","));
