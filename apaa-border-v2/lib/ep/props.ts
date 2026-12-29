import { cel, capsule, ell, rrect, poly, Ctx, INK, isSil } from "./draw";
import { shadeOf } from "./math";

export interface PropSpec {
  name: "bouquet" | "bamboo" | "brick" | "cup" | "phone" | "bag" | "roll" | "hilsa" | "clipboard" | "cash" | "plaster";
  rot?: number;
  follow?: boolean;
  a?: number; // parameter (wilt, glow, unroll...)
}

/** Props are drawn upright with the GRIP POINT at the origin. */
export function drawProp(ctx: Ctx, s: PropSpec, t: number) {
  const a = s.a ?? 0;
  switch (s.name) {
    case "bouquet": {
      cel(ctx, (c) => capsule(c, 0, 4, 0, -50, 5, 4), "#4f9d4a", "#2f6b33", 3.5, 4);
      const wilt = a;
      const heads: [number, number, string][] = [
        [-22, -78, "#e8445a"], [0, -92, "#ffd23f"], [22, -78, "#ff8fb1"], [-10, -70, "#fff"], [12, -68, "#e8445a"],
      ];
      cel(ctx, (c) => poly(c, [[-12, -42], [12, -42], [32, -76], [-32, -76]]), "#fde3ee", "#e8b6c8", 4, 6);
      heads.forEach(([x, y, col], i) => {
        const dr = wilt * (34 + i * 3);
        const dx = (x > 0 ? 1 : -1) * wilt * 14;
        cel(ctx, (c) => ell(c, x + dx, y + dr, 15, 15), col, shadeOf(col, 0.3), 4, 6);
        if (!isSil()) {
          ctx.fillStyle = "#f6c548";
          ctx.beginPath();
          ctx.arc(x + dx, y + dr, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }
    case "bamboo": {
      const L0 = -270;
      const L1 = 90;
      cel(ctx, (c) => capsule(c, 0, L0, 0, L1, 9, 9), "#c6b84a", "#8f8330", 4.5, 8);
      if (!isSil()) {
        ctx.strokeStyle = "#6f6624";
        ctx.lineWidth = 4;
        for (let y = L0 + 40; y < L1; y += 80) {
          ctx.beginPath();
          ctx.moveTo(-9, y);
          ctx.lineTo(9, y);
          ctx.stroke();
        }
      }
      break;
    }
    case "brick": {
      cel(ctx, (c) => rrect(c, -30, -30, 60, 32, 4), "#b5513a", "#8a3626", 4.5, 8);
      if (!isSil()) {
        ctx.fillStyle = "#8a3626";
        for (const x of [-14, 8]) {
          ctx.beginPath();
          ctx.ellipse(x, -14, 6, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case "cup": {
      cel(ctx, (c) => c.arc(24, -18, 11, -Math.PI / 2, Math.PI / 2), "rgba(0,0,0,0)", null, 5, 0);
      cel(ctx, (c) => poly(c, [[-20, -40], [20, -40], [15, 4], [-15, 4]]), "#fff6e6", "#d8c9aa", 4.5, 8);
      cel(ctx, (c) => ell(c, 0, -40, 20, 6), "#c68b4e", "#9a6633", 3.5, 3);
      cel(ctx, (c) => ell(c, 0, 6, 26, 6), "#f4ead8", "#cfc0a2", 4, 3);
      break;
    }
    case "phone": {
      cel(ctx, (c) => rrect(c, -18, -34, 36, 66, 6), "#1b1b2a", "#101018", 4, 5);
      if (!isSil()) {
        const g = 0.65 + 0.2 * Math.sin(t * 6);
        ctx.fillStyle = `rgba(110,190,255,${g})`;
        ctx.beginPath();
        rrect(ctx, -14, -29, 28, 54, 3);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillRect(-9, -22, 18, 4);
        ctx.fillRect(-9, -14, 12, 4);
      }
      break;
    }
    case "bag": {
      // plastic bag hanging from fist with a hilsa tail poking out
      const sw = Math.sin(t * 3.1) * 0.05;
      ctx.save();
      ctx.rotate(sw + a);
      cel(ctx, (c) => {
        c.moveTo(-8, 8);
        c.lineTo(8, 8);
        c.bezierCurveTo(46, 40, 40, 96, 0, 100);
        c.bezierCurveTo(-40, 96, -46, 40, -8, 8);
        c.closePath();
      }, "#f2f2f2", "#c4c8d6", 4, 10);
      cel(ctx, (c) => {
        c.moveTo(-6, 6);
        c.lineTo(-18, -22);
        c.lineTo(0, -10);
        c.lineTo(18, -22);
        c.lineTo(6, 6);
        c.closePath();
      }, "#c9d4e2", "#8fa0b8", 4, 5);
      ctx.restore();
      break;
    }
    case "hilsa": {
      cel(ctx, (c) => {
        c.moveTo(-70, 0);
        c.bezierCurveTo(-40, -34, 30, -34, 60, -4);
        c.lineTo(82, -26);
        c.lineTo(82, 26);
        c.lineTo(60, 4);
        c.bezierCurveTo(30, 34, -40, 34, -70, 0);
        c.closePath();
      }, "#cfd9e6", "#8fa2bb", 4.5, 10);
      if (!isSil()) {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(-52, -4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(-24 + i * 18, 0, 11, -0.9, 0.9);
          ctx.stroke();
        }
      }
      break;
    }
    case "roll": {
      cel(ctx, (c) => ell(c, 0, -14, 18, 18), "#f7f5ef", "#d2cfc4", 4.5, 7);
      cel(ctx, (c) => ell(c, 0, -14, 7, 7), "#d9c9a0", null, 3, 0);
      break;
    }
    case "clipboard": {
      cel(ctx, (c) => rrect(c, -22, -50, 44, 62, 4), "#b8844a", "#8d6232", 4, 7);
      cel(ctx, (c) => rrect(c, -17, -42, 34, 48, 2), "#fbfaf4", "#dedbcf", 3, 4);
      break;
    }
    case "cash": {
      for (let i = 0; i < 3; i++)
        cel(ctx, (c) => rrect(c, -16 + i * 3, -22 - i * 3, 34, 18, 2), "#7fc47a", "#58975a", 3, 4);
      break;
    }
    case "plaster": {
      cel(ctx, (c) => ell(c, 0, -14, 16, 16), "#f4f2ea", "#cdc9bd", 4, 6);
      break;
    }
  }
}
