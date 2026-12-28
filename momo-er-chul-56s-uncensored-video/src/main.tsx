import "@fontsource/noto-sans-bengali/bengali-500.css";
import "@fontsource/noto-sans-bengali/bengali-700.css";
import "@fontsource/noto-sans-bengali/bengali-900.css";
import { renderStory, DURATION } from "./engine/story";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false })!;
let t0 = performance.now();
function frame(now: number) {
  const t = ((now - t0) / 1000) % DURATION;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#17121f";
  ctx.fillRect(0, 0, 1080, 1920);
  renderStory(ctx, t);
  requestAnimationFrame(frame);
}
document.fonts.ready.then(() => requestAnimationFrame(frame));