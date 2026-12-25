import { DUR } from "../lib/ep/story";
import { LINES } from "../lib/ep/cast";
import * as Wd from "../lib/ep/world";
console.log("DUR", DUR, "W", Wd.W, Wd.H);
for (const l of LINES) console.log(`${l.id.padEnd(5)} ${l.who.padEnd(6)} ${l.t0.toFixed(2)}-${l.t1.toFixed(2)} (${(l.t1-l.t0).toFixed(2)}s) ${l.bn}`);
