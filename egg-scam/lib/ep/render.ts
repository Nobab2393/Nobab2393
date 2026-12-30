import { frame, Frame, Actor, LINES, CARDS, FXS, S, DURATION, Line } from "./story";
import { drawCharacter, drawContactShadows } from "./rig";
import { castShadows } from "./shadow";
import {
  W, H, G, FONT, Cam, EV, wind, withLayer, drawSky, drawFar, drawMid, drawWires, drawRoad, drawExtras, drawGround,
  drawStallBack, drawStallFront, drawCat, drawForeground, STALL1, STALL2,
} from "./world";
import { clamp, sstep, lerp, hash } from "./util";

type Ctx = CanvasRenderingContext2D;

function drawActors(c: Ctx, cam: Cam, list: Actor[], t: number, shadowList: Actor[] = list) {
  withLayer(c, cam, 1, () => {
    if (shadowList.length)
      castShadows(c, 0.3, "#2a1840", (s) =>
        shadowList.forEach((a) => drawCharacter(s, a.d, a.pose, a.face, { pass: "shadow", time: t, blink: 0, sec: a.sec, scale: S, shades: 0 })),
      );
    list.forEach((a) => {
      drawContactShadows(c, a.d, a.pose, S);
      drawCharacter(c, a.d, a.pose, a.face, { pass: "body", time: t, blink: a.blink, sec: a.sec, scale: S, propL: a.propL, propR: a.propR, shades: a.shades, seed: a.seed });
    });
  });
}

function fx(c: Ctx, cam: Cam, t: number) {
  withLayer(c, cam, 1, () => {
    for (const f of FXS) {
      const u = t - f.t;
      if (u < 0 || u > 0.8) continue;
      if (f.kind === "slam") {
        const k = clamp(u / 0.14);
        if (u < 0.3) {
          c.save();
          c.translate(f.x, f.y);
          c.globalAlpha = 1 - u / 0.3;
          c.fillStyle = "#fff3a0";
          c.strokeStyle = "#2a1710";
          c.lineWidth = 5;
          c.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const r = (i % 2 ? 36 : 82) * (0.5 + k);
            c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        }
      }
      // dust burst (rises, drifts downwind -x)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI;
        const sp = 90 + hash(i * 3.1) * 90;
        const r = 14 + u * 60;
        const x = f.x - Math.cos(a) * sp * u * 1.2 - wind(t) * 60 * u;
        const y = f.y - Math.sin(a) * sp * u * 0.5 - u * 30;
        c.globalAlpha = clamp(1 - u / 0.8) * 0.8;
        c.fillStyle = "#f2e6c8";
        c.strokeStyle = "#cdbb94";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.globalAlpha = 1;
      }
    }
  });
}

function thoughtBubble(c: Ctx, cam: Cam, fr: Frame, t: number) {
  if (fr.thought <= 0.01) return;
  const bx = fr.buyer.pose.x;
  withLayer(c, cam, 1, () => {
    const k = fr.thought;
    c.save();
    c.translate(bx + 190, G - 790);
    c.scale(k, k);
    c.translate(0, Math.sin(t * 2) * 4);
    // trail bubbles
    for (let i = 0; i < 3; i++) {
      c.fillStyle = "#fff";
      c.strokeStyle = "#2a1710";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(-150 + i * -36 + 0, 130 + i * 44, 12 + (2 - i) * 6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.fillStyle = "#fff";
    c.strokeStyle = "#2a1710";
    c.lineWidth = 5;
    c.beginPath();
    const bumps = [[-110, 20, 66], [-60, -60, 70], [30, -78, 74], [105, -20, 70], [95, 60, 62], [10, 96, 66], [-80, 78, 58]];
    for (const b of bumps) {
      c.moveTo(b[0] + b[2], b[1]);
      c.arc(b[0], b[1], b[2], 0, Math.PI * 2);
    }
    c.fill();
    c.stroke();
    c.beginPath();
    for (const b of bumps) {
      c.moveTo(b[0] + b[2] - 6, b[1]);
      c.arc(b[0], b[1], b[2] - 6, 0, Math.PI * 2);
    }
    c.fillStyle = "#fff";
    c.fill();
    // inside: eggs + spinning coin
    for (let i = 0; i < 5; i++) {
      c.fillStyle = "#fff6e6";
      c.strokeStyle = "#2a1710";
      c.lineWidth = 3.5;
      c.beginPath();
      c.ellipse(-100 + i * 26 + (i % 2) * 6, 70 - (i % 2) * 10, 13, 17, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    const sp = Math.cos(t * 5);
    c.save();
    c.translate(40, 0);
    c.scale(Math.max(0.12, Math.abs(sp)), 1);
    c.fillStyle = "#ffcc2e";
    c.strokeStyle = "#8a5a00";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, 52, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#8a5a00";
    c.font = `900 66px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("৳", 0, 4);
    c.restore();
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * 1.6;
      c.fillStyle = "#ffe36a";
      c.save();
      c.translate(40 + Math.cos(a) * 82, Math.sin(a) * 52);
      c.rotate(a);
      c.fillRect(-2, -9, 4, 18);
      c.fillRect(-9, -2, 18, 4);
      c.restore();
    }
    c.restore();
  });
}

// ───────── subtitles ─────────
function tokens(text: string) {
  const out: { w: string; y: boolean }[] = [];
  let y = false;
  for (const part of text.split(/(\[\[|\]\])/)) {
    if (part === "[[") y = true;
    else if (part === "]]") y = false;
    else for (const w of part.split(/\s+/)) if (w) out.push({ w, y });
  }
  return out;
}
function subtitle(c: Ctx, line: Line, t: number) {
  const pages = line.text.split("|");
  const lens = pages.map((p) => p.replace(/\[\[|\]\]/g, "").length + 6);
  const total = lens.reduce((a, b) => a + b, 0);
  const u = clamp((t - line.t0) / (line.t1 - line.t0 + 0.12));
  let acc = 0;
  let idx = pages.length - 1;
  for (let i = 0; i < pages.length; i++) {
    acc += lens[i] / total;
    if (u < acc) {
      idx = i;
      break;
    }
  }
  const start = lens.slice(0, idx).reduce((a, b) => a + b, 0) / total;
  const age = (u - start) * (line.t1 - line.t0);
  const pop = 0.92 + 0.08 * sstep(age / 0.1);
  const shout = line.vol > 1.3 ? 1.08 : 1;
  const size = 62 * shout;
  const toks = tokens(pages[idx]);
  c.save();
  c.font = `${line.thought ? "italic " : ""}900 ${size}px ${FONT}`;
  c.textBaseline = "middle";
  c.textAlign = "left";
  const maxW = 940;
  const space = size * 0.3;
  const lines: { w: string; y: boolean; x: number }[][] = [[]];
  let cur = 0;
  for (const tk of toks) {
    const wv = c.measureText(tk.w).width;
    if (cur + wv > maxW && lines[lines.length - 1].length) {
      lines.push([]);
      cur = 0;
    }
    lines[lines.length - 1].push({ ...tk, x: cur });
    cur += wv + space;
  }
  const lh = size * 1.28;
  const baseY = 1610 - ((lines.length - 1) * lh) / 2;
  c.translate(W / 2, baseY);
  c.scale(pop, pop);
  if (line.thought) {
    c.font = `800 30px ${FONT}`;
    c.textAlign = "center";
    c.lineWidth = 8;
    c.strokeStyle = "#101018";
    c.strokeText("( মনে মনে )", 0, -lh * 0.95);
    c.fillStyle = "#a8e4ff";
    c.fillText("( মনে মনে )", 0, -lh * 0.95);
    c.font = `italic 900 ${size}px ${FONT}`;
    c.textAlign = "left";
  }
  lines.forEach((ln, li) => {
    const w = ln.length ? ln[ln.length - 1].x + c.measureText(ln[ln.length - 1].w).width : 0;
    for (const tk of ln) {
      const x = tk.x - w / 2;
      const y = li * lh;
      c.lineJoin = "round";
      c.lineWidth = 16;
      c.strokeStyle = "#0b0b12";
      c.strokeText(tk.w, x, y);
      c.fillStyle = tk.y ? "#ffd92e" : "#ffffff";
      c.fillText(tk.w, x, y);
    }
  });
  c.restore();
}

function cards(c: Ctx, t: number) {
  for (const cd of CARDS) {
    if (t < cd.t0 || t > cd.t1) continue;
    const k = sstep((t - cd.t0) / 0.22) * sstep((cd.t1 - t) / 0.22);
    c.save();
    c.translate(W / 2 + (1 - k) * -500, 300);
    c.rotate(-0.03);
    c.fillStyle = "#e8344e";
    c.strokeStyle = "#2a1710";
    c.lineWidth = 8;
    c.beginPath();
    c.roundRect(-340, -64, 680, 128, 24);
    c.fill();
    c.stroke();
    c.font = `900 70px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.fillText(cd.text, 0, -6);
    c.font = "800 22px Arial, sans-serif";
    c.fillStyle = "#ffe8a8";
    c.fillText(cd.sub ?? "", 0, 42);
    c.restore();
  }
}

function hookTitle(c: Ctx, t: number) {
  if (t > 5.4) return;
  const k = sstep(t / 0.35) * sstep((5.4 - t) / 0.3);
  c.save();
  c.translate(W / 2, 170 - (1 - k) * 160);
  c.rotate(Math.sin(t * 1.7) * 0.012);
  c.fillStyle = "#ffd92e";
  c.strokeStyle = "#2a1710";
  c.lineWidth = 9;
  c.beginPath();
  c.roundRect(-440, -62, 880, 124, 30);
  c.fill();
  c.stroke();
  c.font = `900 66px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#2a1710";
  c.fillText("চরিত্রহীন মুরগির ডিম!", 20, 2);
  // egg icon with skull wink
  c.fillStyle = "#fff6e6";
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(-385, 0, 26, 34, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "#2a1710";
  c.beginPath();
  c.arc(-394, -6, 4, 0, Math.PI * 2);
  c.arc(-376, -6, 4, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function speedLines(c: Ctx, k: number, t: number) {
  if (k <= 0.01) return;
  c.save();
  c.translate(W / 2, H / 2 - 100);
  c.globalAlpha = k * 0.85;
  c.fillStyle = "#ffffff";
  const n = 46;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash(i + Math.floor(t * 30)) * 0.05;
    const r0 = 520 + hash(i * 3.3) * 160;
    const r1 = 1500;
    const wv = 0.018 + hash(i * 7.1) * 0.02;
    c.beginPath();
    c.moveTo(Math.cos(a - wv) * r1, Math.sin(a - wv) * r1);
    c.lineTo(Math.cos(a) * r0, Math.sin(a) * r0);
    c.lineTo(Math.cos(a + wv) * r1, Math.sin(a + wv) * r1);
    c.fill();
  }
  c.restore();
}

export const PROF: Record<string, number> = {};
function P<T>(c: Ctx, name: string, fn: () => T): T {
  const prof = (globalThis as unknown as { __PROF?: boolean }).__PROF;
  if (!prof) return fn();
  const s = performance.now();
  const r = fn();
  c.getImageData(0, 0, 1, 1);
  PROF[name] = (PROF[name] ?? 0) + performance.now() - s;
  return r;
}
export function renderFrame(c: Ctx, t: number) {
  const fr = P(c, "frame()", () => frame(t));
  const cam = fr.cam;
  // BG world-time slows into slow-motion during the freeze frame; characters hold
  const tw = t < 35.9 ? t : 35.9 + (t - 35.9) * 0.25;
  const wi = wind(tw);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  const sc = c.canvas.width / W;
  c.scale(sc, sc);
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();

  P(c, "sky", () => { drawSky(c, tw, cam); });
  P(c, "far", () => { drawFar(c, tw, cam); });
  P(c, "mid", () => { drawMid(c, tw, cam); });
  P(c, "wires", () => { drawWires(c, tw, cam); });
  P(c, "road", () => { drawRoad(c, tw, cam); });
  P(c, "extras", () => { drawExtras(c, tw, cam, wi); });
  P(c, "ground", () => { drawGround(c, tw, cam); });
  P(c, "stallBack", () => { drawStallBack(c, tw, cam, STALL1);
  drawStallBack(c, tw, cam, STALL2); });
  P(c, "cat", () => { drawCat(c, tw, cam, 0); });
  P(c, "sk", () => { drawActors(c, cam, [fr.sk1, fr.sk2], t, [fr.sk1, fr.sk2, fr.buyer]); });
  P(c, "stallFront", () => { drawStallFront(c, tw, cam, STALL1);
  drawStallFront(c, tw, cam, STALL2); });
  P(c, "buyer", () => { drawActors(c, cam, [fr.buyer], t, []); });
  P(c, "fx", () => { fx(c, cam, tw); });
  thoughtBubble(c, cam, fr, t);
  P(c, "fg", () => { drawForeground(c, tw, cam); });

  // warm golden grade (one light, one mood) + readable-face veil in close-ups
  c.fillStyle = "rgba(255,196,110,0.07)";
  c.fillRect(0, 0, W, H);
  if (cam.zoom > 1.8) {
    c.fillStyle = "rgba(255,246,225,0.05)";
    c.fillRect(0, 0, W, H);
  }
  // vignette
  const vg = c.createRadialGradient(W / 2, H / 2, 560, W / 2, H / 2, 1250);
  vg.addColorStop(0, "rgba(40,10,50,0)");
  vg.addColorStop(1, `rgba(40,10,50,${fr.freeze ? 0.6 : 0.22})`);
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
  speedLines(c, fr.speed, t);
  if (fr.flash > 0) {
    c.fillStyle = `rgba(255,255,255,${fr.flash * 0.9})`;
    c.fillRect(0, 0, W, H);
  }
  hookTitle(c, t);
  cards(c, t);
  // meme sticker on the punch
  if (t > 35.6 && t < 39.2) {
    const k = sstep((t - 35.6) / 0.2);
    c.save();
    c.translate(W / 2, 250);
    c.rotate(-0.06);
    c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
    c.font = `900 64px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 18;
    c.strokeStyle = "#0b0b12";
    c.strokeText("ইমোশনাল ড্যামেজ!", 0, 0);
    c.fillStyle = "#ffd92e";
    c.fillText("ইমোশনাল ড্যামেজ!", 0, 0);
    c.restore();
  }
  // subtitles: show the active line (and keep the last page a beat after it ends)
  let sl: Line | null = null;
  for (const l of LINES) if (t >= l.t0 - 0.05 && t <= l.t1 + 0.25) sl = l;
  if (sl) subtitle(c, sl, t);
  if (fr.fade > 0) {
    c.fillStyle = `rgba(10,6,16,${fr.fade})`;
    c.fillRect(0, 0, W, H);
    if (t > DURATION - 0.8) {
      c.globalAlpha = fr.fade;
      c.font = `900 64px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#ffd92e";
      c.fillText("চরিত্রহীন মুরগির ডিম!", W / 2, H / 2);
      c.globalAlpha = 1;
    }
  }
  c.restore();
  void lerp;
  void EV;
}
