// Hand-held props. Origin = the gripping hand, so props are always attached to a hand.
import type { CharDef, Env } from "./rig";
import { Ctx, OL, TAU, capsulePath, cel, ellipsePath, frac, lineStroke, rrPath } from "./util";

export interface HeldProp {
  kind: "flowers" | "cup" | "phone" | "bamboo" | "brick" | "bag";
  hand: "A" | "B";
  ang: number; // rotation (flowers/bamboo: direction of the long axis, 0 = +x; cup/phone: tilt; bag: swing)
  extra?: number;
  alpha?: number;
}

export function drawProp(ctx: Ctx, h: HeldProp, x: number, y: number, def: CharDef, env: Env, T: (c: string) => string) {
  const L = env.light;
  const t = env.t;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(h.ang);
  switch (h.kind) {
    case "flowers": {
      const sway = Math.sin(t * 5 + 1) * 0.05 + env.wind * 0.05;
      // paper wrapper cone
      cel(
        ctx,
        (ox, oy) => {
          ctx.moveTo(-8 + ox, -4 + oy);
          ctx.lineTo(48 + ox, -20 + oy);
          ctx.lineTo(48 + ox, 20 + oy);
          ctx.lineTo(-8 + ox, 4 + oy);
          ctx.closePath();
        },
        T("#f4e3f0"), T("#d9b3cf"), 3, L, 5
      );
      lineStroke(ctx, [12, -9, 14, 9], T("#e0679a"), 4);
      ctx.save();
      ctx.translate(48, 0);
      ctx.rotate(sway);
      const heads = [
        [8, -15, "#ff9a1f"], [10, 0, "#ffc21f"], [8, 15, "#ff7a1a"], [24, -9, "#ffb01f"], [24, 9, "#ff8f1f"], [34, 0, "#ffc83a"],
      ] as Array<[number, number, string]>;
      for (const [fx, fy, col] of heads) {
        const wob = Math.sin(t * 6 + fx * 0.7) * 1.2;
        ctx.save();
        ctx.translate(fx, fy + wob);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + t * 0.0;
          cel(ctx, (ox, oy) => ellipsePath(ctx, Math.cos(a) * 6.5 + ox, Math.sin(a) * 6.5 + oy, 5, 5), T(col), null, 1.8, L, 3);
        }
        cel(ctx, (ox, oy) => ellipsePath(ctx, ox, oy, 5.6, 5.6), T("#ffe07a"), T("#e0a020"), 1.8, L, 3);
        ctx.restore();
      }
      ctx.restore();
      break;
    }
    case "cup": {
      ctx.rotate(-h.ang); // keep upright unless tilted explicitly
      ctx.rotate(h.ang * 0.6);
      cel(
        ctx,
        (ox, oy) => {
          ctx.moveTo(-11 + ox, -26 + oy);
          ctx.lineTo(11 + ox, -26 + oy);
          ctx.lineTo(8 + ox, 2 + oy);
          ctx.lineTo(-8 + ox, 2 + oy);
          ctx.closePath();
        },
        T("#f8f6f0"), T("#d4cfc4"), 2.8, L, 4
      );
      ctx.beginPath();
      ctx.ellipse(0, -26, 11, 3.4, 0, 0, TAU);
      ctx.fillStyle = T("#b8662a");
      ctx.fill();
      ctx.strokeStyle = OL;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, -14, 6, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = OL;
      ctx.lineWidth = 3;
      ctx.stroke();
      // steam rises, bends with the wind
      for (let i = 0; i < 3; i++) {
        const ph = frac(t * 0.7 + i * 0.33);
        const sx = -5 + i * 5;
        ctx.beginPath();
        ctx.moveTo(sx, -30);
        for (let k = 1; k <= 6; k++) {
          const u = k / 6;
          ctx.lineTo(sx + Math.sin(u * 6 + t * 3 + i) * 3 + env.wind * u * u * 14, -30 - u * 30 * (0.5 + ph));
        }
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - ph)})`;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      break;
    }
    case "phone": {
      cel(ctx, (ox, oy) => rrPath(ctx, -3 + ox, -34 + oy, 24, 40, 5), T("#20202c"), null, 2.8, L, 3);
      const glow = 0.8 + Math.sin(t * 9) * 0.08;
      ctx.fillStyle = `rgba(120,190,255,${glow})`;
      ctx.beginPath();
      rrPath(ctx, -0.5, -31, 19, 32, 3);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const yy = -28 + ((i * 8 + t * 14) % 32);
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillRect(2, yy, 12 + (i % 2) * 3, 3);
      }
      break;
    }
    case "bamboo": {
      const len = h.extra ?? 300;
      const back = 70;
      cel(ctx, (ox, oy) => capsulePath(ctx, -back + ox, oy, len - back + ox, oy, 7, 6), T("#b6c24d"), T("#8a9a35"), 3, L, 4);
      for (let i = 1; i < 6; i++) {
        const nx = -back + (i * len) / 6;
        lineStroke(ctx, [nx, -7, nx, 7], T("#6f7d2b"), 3);
      }
      break;
    }
    case "brick": {
      cel(ctx, (ox, oy) => rrPath(ctx, -4 + ox, -10 + oy, 36, 19, 2), T("#b4452f"), T("#8a2f20"), 3, L, 4);
      ctx.fillStyle = T("#7a2a1c");
      ctx.beginPath();
      ctx.ellipse(8, 0, 3, 2, 0, 0, TAU);
      ctx.ellipse(20, 0, 3, 2, 0, 0, TAU);
      ctx.fill();
      break;
    }
    case "bag": {
      // plastic bag hanging from the hand with a hilsa fish inside (swings like a pendulum)
      ctx.rotate(-h.ang);
      ctx.rotate(h.ang);
      ctx.beginPath();
      ctx.arc(0, 8, 8, Math.PI, TAU);
      ctx.strokeStyle = OL;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha = h.alpha ?? 1;
      cel(
        ctx,
        (ox, oy) => {
          ctx.moveTo(-12 + ox, 8 + oy);
          ctx.lineTo(12 + ox, 8 + oy);
          ctx.quadraticCurveTo(30 + ox, 40 + oy, 17 + ox, 72 + oy);
          ctx.quadraticCurveTo(0 + ox, 80 + oy, -17 + ox, 72 + oy);
          ctx.quadraticCurveTo(-30 + ox, 40 + oy, -12 + ox, 8 + oy);
          ctx.closePath();
        },
        "rgba(214,238,250,0.9)", "rgba(150,196,222,0.9)", 2.8, L, 5
      );
      // fish
      cel(ctx, (ox, oy) => ellipsePath(ctx, ox, 42 + oy, 8, 22), T("#c9d4df"), T("#8fa0b3"), 2.2, L, 3);
      ctx.beginPath();
      ctx.moveTo(0, 62);
      ctx.lineTo(-8, 74);
      ctx.lineTo(8, 74);
      ctx.closePath();
      ctx.fillStyle = T("#9fb0c3");
      ctx.fill();
      ctx.strokeStyle = OL;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(-2, 26, 1.6, 0, TAU);
      ctx.fill();
      ctx.restore();
      break;
    }
  }
  ctx.restore();
  void def;
}
