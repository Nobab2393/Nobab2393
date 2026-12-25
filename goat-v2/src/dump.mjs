import { makeFullTimeline } from "../lib/anim/timeline";
const tl = makeFullTimeline();
console.log("TOTAL", tl.total, "scenes", tl.scenes.length);
for (const s of tl.scenes) console.log("scene", s.def.id, s.start, s.def.dur);
console.log("--- vo", tl.vo.length);
for (const v of tl.vo) console.log(v.t.toFixed(2), v.dur.toFixed(2), v.text.replace(/\n/g," "));
console.log("--- dlg", tl.dlg.length);
for (const d of tl.dlg) console.log(d.t, d.dur, d.who, d.text);
console.log("--- sfx", tl.sfx.length, "texts", tl.texts.length, "subs", tl.subs.length);
