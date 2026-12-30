import { makeFullTimeline } from "../lib/anim/timeline";
const tl = makeFullTimeline();
const clean = (s) => s.replace(/\*/g, "");
const groups = {};
for (const s of tl.scenes) {
  const id = s.def.id, end = s.start + s.def.dur;
  const cues = tl.vo.filter((v) => v.t >= s.start - 0.001 && v.t < end - 0.001);
  if (cues.length) groups[id] = cues.map((c) => clean(c.text));
}
const out = {};
for (const [k, arr] of Object.entries(groups)) out[k] = arr.join(" ");
console.log(JSON.stringify(out, null, 1));
