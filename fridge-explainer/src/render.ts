// Frame compositor: renderFrame(ctx, t) draws one complete 1080x1920 frame.
import { Ctx, W, H, clamp, prog, smooth, pulse, rnd, text, INK } from "./util";
import { T, camAt, DURATION } from "./script";
import { drawMachine, handTargets, FLOOR } from "./fridge";
import { drawMechanic } from "./mechanic";
import {
  drawBackground, drawGauge, drawNumberPops, drawLabels, drawBanners, drawStamps, drawChips, drawAnalogy, drawSubtitles, drawCTA,
} from "./world";

export const MECH_X = 905;

function rewindFx(ctx: Ctx, t: number) {
  const a = pulse(t, 0.45, 1.4, 0.15);
  if (a < 0.01) return;
  ctx.save();
  ctx.globalAlpha = a * 0.55;
  ctx.fillStyle = "#1a1040";
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  for (let i = 0; i < 46; i++) {
    const y = rnd(i * 3.3 + Math.floor(t * 24)) * H;
    const h = 4 + rnd(i * 1.7) * 26;
    const o = (rnd(i * 9.1 + Math.floor(t * 30)) - 0.5) * 90;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,70,150,0.35)" : i % 3 === 1 ? "rgba(70,220,255,0.35)" : "rgba(255,255,255,0.28)";
    ctx.fillRect(o, y, W, h);
  }
  // rewind arrows
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    const x = W / 2 + k * 90 - 45;
    ctx.moveTo(x + 70, 760);
    ctx.lineTo(x, 810);
    ctx.lineTo(x + 70, 860);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  text(ctx, "REWIND", W / 2, 930, { size: 72, fill: "#fff", stroke: INK, lw: 14 });
  ctx.restore();
}

export function renderFrame(ctx: Ctx, t: number, scale = 1) {
  t = clamp(t, 0, DURATION);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  // ---- world (camera)
  const cam = camAt(t);
  const runawayShake = pulse(t, T.runaway + 0.2, T.thermoClick - 0.3, 0.3) * 4;
  ctx.save();
  ctx.translate(W / 2 + Math.sin(t * 57) * runawayShake, H / 2 + Math.cos(t * 49) * runawayShake);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.cx, -cam.cy);
  drawBackground(ctx, t);
  drawMachine(ctx, t);
  drawMechanic(ctx, t, { x: MECH_X, floorY: FLOOR, hands: handTargets(t) });
  ctx.restore();

  // ---- HUD (screen space)
  drawGauge(ctx, t);
  drawNumberPops(ctx, t);
  drawLabels(ctx, t, cam);
  drawAnalogy(ctx, t);
  drawStamps(ctx, t);
  drawBanners(ctx, t);
  drawChips(ctx, t);
  drawCTA(ctx, t);
  drawSubtitles(ctx, t);
  rewindFx(ctx, t);

  // cinematic vignette + fade in/out
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.78);
  v.addColorStop(0, "rgba(20,10,50,0)");
  v.addColorStop(1, "rgba(20,10,50,0.26)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const fadeOut = smooth(prog(t, DURATION - 0.25, DURATION));
  if (fadeOut > 0) {
    ctx.fillStyle = `rgba(0,0,0,${fadeOut})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
