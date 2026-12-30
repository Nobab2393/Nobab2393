import { TL, LINE_LIST, LINES } from "../lib/ep/timeline";
import { DURATION } from "../lib/ep/engine";
import { H, W } from "../lib/ep/world";
console.log("DURATION", DURATION.toFixed(2), "canvas", W + "x" + H);
console.log("lines", LINE_LIST.length);
for (const l of LINE_LIST) console.log(" ", l.id, l.spk, l.start.toFixed(2) + "-" + l.end.toFixed(2), JSON.stringify(l.plain ?? l.text ?? l.words ?? "").slice(0,70));
console.log("cuts", JSON.stringify(TL));
