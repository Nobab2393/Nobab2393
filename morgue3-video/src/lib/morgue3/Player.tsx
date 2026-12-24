import { MORGUE3, MORGUE3_CUES, Morgue3Props } from "./story";
import {
  Morgue3Images, W, H, cameraAt, drawFlashback, drawLoopTrap,
  drawMorgue3Overlays, drawSubtitles, drawTrilogyCard, MorgueBackdrop, MorgueFront,
} from "./Scene";

type Ctx = CanvasRenderingContext2D;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function filmFinish(ctx: Ctx, p: Morgue3Props, t: number) {
  const vignette = ctx.createRadialGradient(W / 2, H * 0.46, 400, W / 2, H * 0.46, 1120);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(0.72, "rgba(0,0,0,0.07)");
  vignette.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
  if (p.impactFlash > 0) {
    ctx.save(); ctx.globalAlpha = p.impactFlash * 0.14;
    ctx.fillStyle = "#dff8ff"; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // Deterministic fine grain prevents flat digital holds without softening the art.
  const frame = Math.floor(t * 24);
  ctx.save();
  for (let i = 0; i < 80; i++) {
    const x = ((Math.sin(i * 12.9898 + frame * 7.1) * 43758.5453) % 1 + 1) % 1 * W;
    const y = ((Math.sin(i * 78.233 + frame * 11.7) * 12741.337) % 1 + 1) % 1 * H;
    ctx.globalAlpha = 0.015 + (i % 5) * 0.003;
    ctx.fillStyle = i % 2 ? "#ffffff" : "#000000";
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 3));
  }
  ctx.restore();
}

/** Standalone deterministic player: episode, five-cut flashback, loop trap, trilogy card. */
export function drawMorgue3Frame(ctx: Ctx, t: number, images: Morgue3Images) {
  const p = MORGUE3.props(t) as Morgue3Props;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = "#05070a"; ctx.fillRect(0, 0, W, H);

  if (t >= MORGUE3_CUES.cardAt) {
    drawTrilogyCard(ctx, { ...p, trilogyCard: 1 }, t);
    return;
  }
  if (t >= MORGUE3_CUES.loopAt) {
    // Hard cut to the actual Part 1 opening frame. Its original bottom caption
    // is masked locally so the approved e1/e2 subtitles stay clean and legible.
    drawLoopTrap(ctx, { ...p, loopTrap: 1 }, images, t);
    ctx.save();
    const subMask = ctx.createLinearGradient(0, 1500, 0, 1810);
    subMask.addColorStop(0, "rgba(3,5,8,0)");
    subMask.addColorStop(0.28, "rgba(3,5,8,0.96)");
    subMask.addColorStop(0.76, "rgba(3,5,8,0.96)");
    subMask.addColorStop(1, "rgba(3,5,8,0)");
    ctx.fillStyle = subMask; ctx.fillRect(0, 1500, W, 310);
    ctx.restore();
    drawSubtitles(ctx, t, p);
    filmFinish(ctx, p, t);
    return;
  }
  if (p.flashbackIndex >= 0) {
    drawFlashback(ctx, p, images, t);
    drawSubtitles(ctx, t, p);
    filmFinish(ctx, p, t);
    return;
  }

  const cam = cameraAt(MORGUE3.cam, t);
  let sx = 0, sy = 0, sr = 0;
  for (const s of MORGUE3.shakes) {
    if (t >= s.t && t < s.t + s.dur) {
      const d = 1 - (t - s.t) / s.dur;
      sx += Math.sin(t * 89) * s.amp * d;
      sy += Math.cos(t * 67) * s.amp * 0.62 * d;
      sr += Math.sin(t * 53) * 0.0024 * d * (s.amp / 18);
    }
  }
  const driftX = Math.sin(t * 0.63) * 2.4;
  const driftY = Math.cos(t * 0.51) * 1.8;
  const zoom = cam.z * (1 + p.cameraPunch * 0.018);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.rotate(sr + Math.sin(t * 0.41) * 0.0015); ctx.scale(zoom, zoom);
  ctx.translate(-cam.cx + sx + driftX, -cam.cy + sy + driftY);
  MorgueBackdrop(ctx, p, t);
  MorgueFront(ctx, p, t);
  ctx.restore();
  ctx.save(); ctx.fillStyle = "rgba(30,100,140,0.035)"; ctx.fillRect(0, 0, W, H); ctx.restore();
  drawMorgue3Overlays(ctx, p, t);
  filmFinish(ctx, p, t);
  if (p.glitch > 0) {
    ctx.save(); ctx.globalAlpha = 0.22 * p.glitch;
    for (let i = 0; i < 12; i++) {
      const y = (i * 163 + t * 930) % H;
      const shift = Math.sin(t * 80 + i) * 20 * p.glitch;
      ctx.fillStyle = i % 2 ? "#35e0ff" : "#ff2438";
      ctx.fillRect(shift, y, W, 3 + (i % 4));
    }
    ctx.restore();
  }
  drawSubtitles(ctx, t, p);
}

export { MORGUE3, MORGUE3_CUES, W, H, clamp };
