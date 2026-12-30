// headless stand-ins for the browser globals the engine touches
import { createCanvas } from "@napi-rs/canvas";

const g = globalThis as unknown as Record<string, unknown>;
if (!g.document) {
  g.document = {
    createElement: (tag: string) => {
      if (tag === "canvas") return createCanvas(1, 1);
      return { style: {} };
    },
  };
}
if (!g.window) g.window = g;
if (!g.performance) g.performance = { now: () => Number(process.hrtime.bigint() / 1000n) / 1000 };
if (!g.requestAnimationFrame) g.requestAnimationFrame = (fn: (n: number) => void) => setTimeout(() => fn(performance.now()), 16) as unknown as number;
if (!g.cancelAnimationFrame) g.cancelAnimationFrame = (id: number) => clearTimeout(id);
