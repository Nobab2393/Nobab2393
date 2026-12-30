// One flat cel cast-shadow layer per frame: all character shadows are drawn solid into an off-screen
// buffer (no double-dark overlaps), then composited once with a single flat alpha.
// The buffer is half resolution - cast shadows are big flat shapes so this is invisible but ~4x cheaper.
import { createCanvas } from "@napi-rs/canvas";

let cv: ReturnType<typeof createCanvas> | null = null;
const K = 0.5;
export function castShadows(ctx: CanvasRenderingContext2D, alpha: number, _color: string, draw: (s: CanvasRenderingContext2D) => void) {
  void _color;
  const W = Math.ceil(ctx.canvas.width * K);
  const H = Math.ceil(ctx.canvas.height * K);
  // node build: the browser created the off-screen buffer with document.createElement
  if (!cv || cv.width !== W || cv.height !== H) cv = createCanvas(W, H);
  const s = cv.getContext("2d") as unknown as CanvasRenderingContext2D;
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, W, H);
  const m = ctx.getTransform();
  s.setTransform(m.a * K, m.b * K, m.c * K, m.d * K, m.e * K, m.f * K);
  draw(s);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(cv, 0, 0, W, H, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}
