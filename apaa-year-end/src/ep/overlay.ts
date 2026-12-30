import { Overlay } from "./episode";
import { clamp, easeBack } from "./math";

const FONT = `"Noto Sans Bengali", "Nirmala UI", "Bangla Sangam MN", sans-serif`;

function keyMask(display: string, keys: string[]) {
  const words = display.split(/\s+/).filter(Boolean);
  const mask: boolean[] = new Array(words.length).fill(false);
  let pos = 0;
  const spans: [number, number][] = [];
  for (const w of words) {
    const i = display.indexOf(w, pos);
    spans.push([i, i + w.length]);
    pos = i + w.length;
  }
  for (const k of keys) {
    let from = 0;
    for (;;) {
      const i = display.indexOf(k, from);
      if (i < 0) break;
      spans.forEach((s, wi) => {
        if (s[0] < i + k.length && s[1] > i) mask[wi] = true;
      });
      from = i + k.length;
    }
  }
  return { words, mask };
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function drawOverlay(c: CanvasRenderingContext2D, W: number, H: number, t: number, ov: Overlay) {
  // grade
  if (ov.tint[3] > 0) {
    c.fillStyle = `rgba(${ov.tint[0]},${ov.tint[1]},${ov.tint[2]},${ov.tint[3]})`;
    c.fillRect(0, 0, W, H);
  }
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(5,5,25,${ov.vignette})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  if (ov.flash > 0.02) {
    c.fillStyle = `rgba(235,240,255,${clamp(ov.flash * 0.28, 0, 0.55)})`;
    c.fillRect(0, 0, W, H);
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  // title pill
  if (ov.title > 0.01) {
    const fs = H * 0.03;
    c.globalAlpha = ov.title;
    c.font = `800 ${fs}px ${FONT}`;
    const txt = "২০২৬-এর সেরা মাফ চাওয়া!";
    const w = c.measureText(txt).width + fs * 1.6;
    rr(c, W / 2 - w / 2, H * 0.075, w, fs * 1.9, fs);
    c.fillStyle = "rgba(255,255,255,0.94)";
    c.fill();
    c.fillStyle = "#1b1020";
    c.fillText(txt, W / 2, H * 0.075 + fs * 0.98);
    c.globalAlpha = 1;
  }
  // subtitles
  const cue = ov.cue;
  if (cue && (!cue.beep || cue.text)) {
    const fs = Math.round(H * 0.043);
    c.font = `900 ${fs}px ${FONT}`;
    const { words, mask } = keyMask(cue.display, cue.keys);
    const maxW = W * 0.86;
    const sp = fs * 0.28;
    const lines: { i: number; w: number }[][] = [[]];
    let lw = 0;
    const widths = words.map((w) => c.measureText(w).width);
    words.forEach((_w, i) => {
      if (lw + widths[i] > maxW && lines[lines.length - 1].length) {
        lines.push([]);
        lw = 0;
      }
      lines[lines.length - 1].push({ i, w: widths[i] });
      lw += widths[i] + sp;
    });
    const lh = fs * 1.38;
    const y0 = H * 0.775 - ((lines.length - 1) * lh) / 2;
    const alpha = 1 - clamp((t - (cue.start + ov.cueDur + 0.15)) / 0.2);
    c.globalAlpha = alpha;
    lines.forEach((ln, li) => {
      const total = ln.reduce((a, b) => a + b.w, 0) + sp * (ln.length - 1);
      let x = W / 2 - total / 2;
      for (const { i, w } of ln) {
        const reveal = cue.start + (i / words.length) * ov.cueDur * 0.92;
        if (t >= reveal - 0.01) {
          const age = t - reveal;
          const pop = 1 + 0.32 * Math.exp(-age * 12) * (mask[i] ? 1.3 : 1);
          c.save();
          c.translate(x + w / 2, y0 + li * lh);
          c.scale(pop, pop);
          c.lineWidth = fs * 0.28;
          c.strokeStyle = "rgba(10,6,20,0.96)";
          c.strokeText(words[i], 0, 0);
          c.fillStyle = mask[i] ? "#ffd93b" : "#ffffff";
          c.fillText(words[i], 0, 0);
          c.restore();
        }
        x += w + sp;
      }
    });
    c.globalAlpha = 1;
  }
  // BEEP burst
  if (ov.beep && cue) {
    const u = t - cue.start;
    const cx = W * 0.73,
      cy = H * 0.3;
    const s = 1 + 0.12 * Math.sin(u * 34);
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.12 + Math.sin(u * 20) * 0.04);
    c.scale(s * easeBack(clamp(u / 0.12)), s * easeBack(clamp(u / 0.12)));
    const R = H * 0.07;
    c.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = i % 2 ? R * 0.72 : R;
      c.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = "#ffd93b";
    c.fill();
    c.lineWidth = H * 0.008;
    c.strokeStyle = "#1b1020";
    c.stroke();
    c.font = `900 ${H * 0.05}px sans-serif`;
    c.fillStyle = "#1b1020";
    c.fillText("BEEP!", 0, 2);
    c.restore();
  }
  // end card
  if (ov.endCard > 0.01) {
    const k = easeBack(ov.endCard);
    const fs = H * 0.04;
    c.save();
    c.translate(W / 2, H * 0.16);
    c.rotate(-0.035 + Math.sin(t * 5) * 0.012);
    c.scale(k, k);
    c.font = `900 ${fs}px "Arial Black", Impact, sans-serif`;
    const txt = "Tag that fake emotional friend!";
    const maxW = W * 0.86;
    const words = txt.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      if (c.measureText(cur + " " + w).width > maxW - fs * 2 && cur) {
        lines.push(cur);
        cur = w;
      } else cur = cur ? cur + " " + w : w;
    }
    lines.push(cur);
    const bw = Math.max(...lines.map((l) => c.measureText(l).width)) + fs * 1.6;
    const bh = lines.length * fs * 1.2 + fs * 0.9;
    rr(c, -bw / 2, -bh / 2, bw, bh, fs * 0.5);
    c.fillStyle = "#ffd93b";
    c.fill();
    c.lineWidth = fs * 0.14;
    c.strokeStyle = "#1b1020";
    c.stroke();
    c.fillStyle = "#1b1020";
    lines.forEach((l, i) => c.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.2));
    c.restore();
  }
}
