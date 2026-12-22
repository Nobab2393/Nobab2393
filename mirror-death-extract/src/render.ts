// Frame renderer: draws one deterministic frame of a Timeline at time t (24 fps quantised by the caller).
import {
  FACES,
  FACE0,
  FPS,
  H,
  HEAD0,
  BODY0,
  Face,
  Mouth,
  VISEMES,
  Viseme,
  W,
  blinkFactor,
  blinkTimes,
  clamp,
  lerp,
  mouthAt,
  sample,
  sampleArm,
  smooth,
} from "./core";
import {
  C,
  FONT,
  OUT,
  REFLECT,
  SHAYAN,
  ShayanState,
  drawDeadArm,
  drawDeadHand,
  drawHeadFront,
  drawReflection,
  drawShayan,
  drawSubtitle,
  shape,
} from "./draw";
import {
  BRAZIER,
  CANDLES,
  HEARTS,
  drawBloodCircle,
  drawBrazier,
  drawCandle,
  drawChairBack,
  drawChairFront,
  drawHeart,
  drawLightPool,
  drawMirrorBack,
  drawMirrorFront,
  drawPlaque,
  drawRoom,
  mirrorGlassClip,
} from "./props";
import { Timeline } from "./script";

const SHAYAN_BLINK = blinkTimes(11, 60, 1.3);
const REF_BLINK = blinkTimes(77, 60, 2.2);

const REST_MOUTH: Mouth = { w: 0.9, h: 0, speaking: false, active: false, viseme: "rest" };

const TURN_FRAMES = [0.18, 0.06, 0.45, 0.35, 0.85, 0.72, 1, 0.97, 1];

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

const EVIL_FACE: Face = { ...FACE0, brow: -0.15, tilt: -0.7, eye: 1.05, ly: 0.2, smile: 1.35, mo: 0.38, mw: 1.1 };

export function activeLine(tl: Timeline, t: number) {
  for (const l of tl.lines) if (t >= l.start && t <= l.end) return l;
  return null;
}

export function renderFrame(ctx: C, tl: Timeline, tIn: number) {
  const t = Math.floor(tIn * FPS + 1e-6) / FPS;
  const frame = Math.floor(t * FPS + 1e-6);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  // ── camera: clean cuts + optional slow push-in ──
  let shot = tl.shots[0];
  for (const s of tl.shots) if (t >= s.t) shot = s;
  let z = shot.z;
  if (shot.toZ && shot.until) z = lerp(shot.z, shot.toZ, smooth(clamp((t - shot.t) / (shot.until - shot.t), 0, 1)));
  // jitter-cut on horror beats (2 frames)
  let jx = 0;
  let jy = 0;
  let glitch = false;
  for (const g of tl.glitches) {
    const d = frame - Math.floor(g * FPS);
    if (d >= 0 && d < 3) {
      glitch = true;
      jx = (hash(frame) - 0.5) * 26;
      jy = (hash(frame + 9) - 0.5) * 14;
    }
  }
  ctx.save();
  ctx.translate(W / 2 + jx, H / 2 + jy);
  ctx.scale(z, z);
  ctx.translate(-shot.x, -shot.y);

  const dark = sample(tl.dark, t, { v: 0.5 }).v;
  const glow = sample(tl.glow, t, { v: 0 }).v;
  const out = tl.candlesOut !== null && t >= tl.candlesOut;
  const smoke = tl.candlesOut !== null && out ? clamp(1 - (t - tl.candlesOut) / 3.5, 0, 1) : 0;
  const fire = sample(tl.fire, t, { v: 0.7 }).v;

  // ── set ──
  drawRoom(ctx, dark > 0.7 ? "cold" : "warm");
  if (tl.setpieces) {
    drawBloodCircle(ctx, t, glow);
    drawPlaque(ctx, t, glow);
  }

  // mirror + reflection
  if (tl.mirror) {
    drawMirrorBack(ctx, glow, t);
    ctx.save();
    mirrorGlassClip(ctx);
    let turn = 0;
    let jitter = 0;
    if (tl.turnT !== null && t >= tl.turnT) {
      const idx = Math.floor((t - tl.turnT) * FPS + 1e-6);
      turn = idx < TURN_FRAMES.length ? TURN_FRAMES[idx] : 1;
      jitter = idx < TURN_FRAMES.length ? 1 : 0;
    }
    const rl = tl.lines.find((l) => l.speaker === "ref" && t >= l.start && t <= l.end);
    const mouth = rl ? mouthAt(rl.text, rl.start, rl.end, t) : REST_MOUTH;
    const breath = Math.sin((t * Math.PI * 2) / 3.6);
    drawReflection(ctx, {
      t,
      turn,
      face: EVIL_FACE,
      mouth,
      blink: blinkFactor(REF_BLINK, [], t),
      tilt: turn > 0.9 ? 0.16 + Math.sin(t * 1.1) * 0.04 : 0,
      jitter,
      breath,
    });
    ctx.restore();
    drawMirrorFront(ctx, glow, t);
  }

  // floor props
  if (tl.setpieces) {
    drawBrazier(ctx, fire, smoke, t);
    CANDLES.forEach((c, i) => drawCandle(ctx, c.x, c.y, c.h, !out, smoke, t, i * 1.7));
  } else {
    CANDLES.slice(0, 3).forEach((c, i) => drawCandle(ctx, c.x, c.y, c.h, true, 0, t, i * 1.7));
  }
  drawChairBack(ctx);
  drawChairFront(ctx);

  // dead arms from the mirror (behind Shayan's head)
  const da = sample(tl.deadArm, t, { v: 0 }).v;

  // ── Shayan ──
  const sLine = tl.lines.find((l) => l.speaker === "shayan" && t >= l.start && t <= l.end);
  const fc = { ...sample(tl.face, t, FACE0) };
  fc.lx += Math.sin(t * 1.3) * 0.04; // tiny eye saccades
  const st: ShayanState = {
    face: fc,
    head: sample(tl.head, t, HEAD0),
    body: sample(tl.body, t, BODY0),
    armL: sampleArm(tl.armL, t),
    armR: sampleArm(tl.armR, t),
    mouth: sLine ? mouthAt(sLine.text, sLine.start, sLine.end, t) : REST_MOUTH,
    blink: blinkFactor(SHAYAN_BLINK, tl.blinks, t),
    t,
    rope: tl.ropeFall === null ? 1 : clamp((t - tl.ropeFall) / 0.7, 0, 1),
    legs: true,
  };
  drawShayan(ctx, st);


  // ── hearts ──
  if (tl.hearts) {
    drawHeart(ctx, HEARTS.black.x, HEARTS.black.y, "black", t);
    drawHeart(ctx, HEARTS.red.x, HEARTS.red.y, "red", t);
    const { pick, throwT, land } = tl.hearts;
    if (t < pick) {
      drawHeart(ctx, HEARTS.ash.x, HEARTS.ash.y, "ash", t);
    } else if (t < throwT) {
      const a = sampleArm(tl.armR, t);
      const k = smooth(clamp((t - pick) / 0.25, 0, 1));
      drawHeart(ctx, lerp(HEARTS.ash.x, a.x + 14, k), lerp(HEARTS.ash.y, a.y - 22, k), "ash", t, lerp(1, 0.56, k), -0.15 * k);
    } else if (t < land) {
      const a0 = sampleArm(tl.armR, throwT);
      const u = (t - throwT) / (land - throwT);
      const x = lerp(a0.x + 14, BRAZIER.x, u);
      const y = lerp(a0.y - 22, BRAZIER.y - 10, u) - Math.sin(u * Math.PI) * 120;
      drawHeart(ctx, x, y, "ash", t, 0.56, u * 5);
    }
  }

  // ── darkness + hard-edged light pools ──
  ctx.fillStyle = `rgba(6,4,18,${dark})`;
  ctx.fillRect(-800, -800, 2700, 3600);
  const flick = 0.85 + 0.15 * Math.sin(t * 17);
  if (!out) {
    CANDLES.forEach((c, i) => drawLightPool(ctx, c.x, c.y - c.h - 10, 250 * flick, "255,160,50", 0.05 + (i % 2) * 0.008));
    if (tl.setpieces) drawLightPool(ctx, BRAZIER.x, BRAZIER.y - 40, 330 + fire * 60, "255,120,30", 0.05 * Math.min(1.6, fire + 0.4));
  }
  if (glow > 0) {
    const g = 0.5 + 0.5 * Math.abs(Math.sin(t * 8.5 + Math.sin(t * 23)));
    drawLightPool(ctx, 540, 330, 700, "40,255,120", 0.07 * glow * (0.7 + g * 0.5));
    drawLightPool(ctx, 540, 900, 380, "40,255,120", 0.05 * glow * (0.7 + g * 0.4));
  }
  // the rotten hands glow pale through the darkness
  if (da > 0) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    drawDeadArm(ctx, -1, da, t);
    drawDeadArm(ctx, 1, da, t);
    drawDeadHand(ctx, -1, da, t);
    drawDeadHand(ctx, 1, da, t);
    ctx.restore();
  }
  ctx.restore();

  // ── screen glitch slices ──
  if (glitch) {
    const cv = ctx.canvas;
    for (let i = 0; i < 4; i++) {
      const y = Math.floor(hash(frame * 3 + i) * (H - 200));
      const h = 40 + Math.floor(hash(frame + i * 7) * 120);
      const dx = (hash(frame * 5 + i) - 0.5) * 90;
      ctx.drawImage(cv, 0, y, W, h, dx, y, W, h);
    }
    ctx.fillStyle = "rgba(255,30,60,0.12)";
    ctx.fillRect(0, 0, W, H);
  }

  // ── timer ──
  if (tl.timer && t >= tl.timer.start && t <= tl.timer.end) {
    const rate = 27 / (tl.timer.end - tl.timer.start);
    const rem = Math.max(3, 30 - Math.floor((t - tl.timer.start) * rate));
    const urgent = rem <= 10;
    const blinkOn = !urgent || Math.floor(t * 4) % 2 === 0 || rem > 6;
    if (blinkOn) {
      ctx.save();
      ctx.font = `900 96px "Courier New",monospace`;
      ctx.textAlign = "left";
      ctx.lineJoin = "round";
      ctx.lineWidth = 18;
      ctx.strokeStyle = "#0a0710";
      const txt = `00:${String(rem).padStart(2, "0")}`;
      ctx.strokeText(txt, 48, 150);
      ctx.fillStyle = "#ff2a3d";
      ctx.fillText(txt, 48, 150);
      ctx.restore();
    }
  }

  // ── red glitch end card ──
  if (tl.endText !== null && t >= tl.endText) {
    const rows: [string, number, number][] = [
      ["WHICH HEART IS REAL?", 270, 84],
      ["[BLACK] OR [RED]?", 392, 100],
      ["PART 2 COMING!", 506, 76],
    ];
    ctx.save();
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    rows.forEach(([txt, y, size], i) => {
      ctx.font = `900 ${size}px Impact,"Arial Black",sans-serif`;
      const width = ctx.measureText(txt).width;
      if (width > 990) ctx.font = `900 ${Math.floor(size * 990 / width)}px Impact,"Arial Black",sans-serif`;
      const g = hash(frame + i * 11);
      const kick = g > 0.82 ? (hash(frame * 2 + i) - 0.5) * 36 : 0;
      ctx.fillStyle = "rgba(0,229,255,0.8)";
      ctx.fillText(txt, 540 - 7 + kick, y + 2);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillText(txt, 540 + 5 - kick * 0.5, y - 2);
      ctx.lineWidth = 16;
      ctx.strokeStyle = "#0a0710";
      ctx.strokeText(txt, 540 + kick, y);
      ctx.fillStyle = "#ff1f3a";
      ctx.fillText(txt, 540 + kick, y);
    });
    ctx.restore();
  }

  // ── bold subtitles ──
  const line = activeLine(tl, t);
  if (line) drawSubtitle(ctx, line.text, line.mood === "creep" ? "sfx" : line.speaker === "shayan" ? "shayan" : "line", 1830, 62);
}

// ─────────────────────────────────────────────────────────────
// CHARACTER SHEET
// ─────────────────────────────────────────────────────────────
export const SHEET_H = 2740;

function label(ctx: C, txt: string, x: number, y: number, size = 34, color = "#2a2438", align: CanvasTextAlign = "center") {
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(txt, x, y);
  ctx.restore();
}

function sheetHead(ctx: C, f: Face, x: number, y: number, s: number, pal = SHAYAN, mouth: Mouth = REST_MOUTH, blink = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  drawHeadFront(ctx, pal, f, 0, { t: 0, blink, mouth, speaking: mouth.speaking });
  ctx.restore();
}

export function renderSheet(ctx: C) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#efe7d6";
  ctx.fillRect(0, 0, W, SHEET_H);
  ctx.fillStyle = "#14101f";
  ctx.fillRect(0, 0, W, 130);
  label(ctx, "CHARACTER SHEET · The Mirror of Death", 540, 82, 44, "#ffffff");

  // ── Shayan hero pose ──
  label(ctx, "SHAYAN (শায়ান) — Paranormal Investigator", 540, 190, 36);
  ctx.save();
  ctx.translate(540, 560);
  ctx.scale(0.66, 0.66);
  ctx.translate(-540, -880);
  drawChairBack(ctx);
  drawChairFront(ctx);
  drawShayan(ctx, {
    face: FACES.normal,
    head: HEAD0,
    body: BODY0,
    armL: { x: 478, y: 1150, pose: "rest", n: 0, moving: 0 },
    armR: { x: 606, y: 1150, pose: "rest", n: 0, moving: 0 },
    mouth: REST_MOUTH,
    blink: 1,
    t: 0.4,
    rope: 1,
    legs: true,
  });
  ctx.restore();
  // colour swatches
  const sw: [string, string][] = [
    [SHAYAN.skin, "skin"],
    [SHAYAN.hair, "hair"],
    [SHAYAN.jacket, "jacket"],
    [SHAYAN.shirt, "shirt"],
    [SHAYAN.pants, "pants"],
    [SHAYAN.shoe, "shoes"],
  ];
  sw.forEach(([c, n], i) => {
    const x = 70 + i * 160;
    shape(ctx, () => ctx.arc(x + 40, 940, 34, 0, Math.PI * 2), c, 5);
    label(ctx, n, x + 40, 1006, 26, "#2a2438");
  });

  // ── face states ──
  label(ctx, "FACE STATES", 540, 1090, 40);
  const states: [string, string][] = [
    ["normal", "NORMAL"],
    ["happy", "HAPPY"],
    ["angry", "ANGRY"],
    ["sad", "SAD"],
    ["shocked", "SHOCKED"],
    ["thinking", "THINKING"],
  ];
  states.forEach(([k, n], i) => {
    const cx = 190 + (i % 3) * 350;
    const cy = 1250 + Math.floor(i / 3) * 330;
    ctx.fillStyle = "#e0d6bf";
    ctx.fillRect(cx - 160, cy - 150, 320, 300);
    sheetHead(ctx, FACES[k], cx, cy - 4, 0.9);
    label(ctx, n, cx, cy + 142, 28);
  });
  label(ctx, "(+ fear / worry / plan are used in the story)", 540, 1770, 26, "#6a5f7a");
  ctx.save();
  ctx.translate(0, -100);

  // ── lip-sync mouth chart ──
  label(ctx, "LIP SYNC — MOUTH SHAPES", 540, 1960, 40);
  const vis: [Viseme, string][] = [
    ["AA", "AA (আ)"],
    ["OO", "OO (ও/উ)"],
    ["EE", "EE (ই/এ)"],
    ["M", "M/B/P (ম/ব/প)"],
    ["SM", "small (অ/ক)"],
    ["rest", "rest"],
  ];
  vis.forEach(([v, n], i) => {
    const cx = 98 + i * 177;
    const vm = VISEMES[v];
    sheetHead(ctx, FACES.normal, cx, 2060, 0.5, SHAYAN, { w: vm.w, h: vm.h, speaking: v !== "rest", active: v !== "rest", viseme: v });
    label(ctx, n, cx, 2170, 20);
  });

  // ── blink strip ──
  label(ctx, "BLINK — every 2–4 s, lids closed for 1–2 frames", 540, 2230, 36);
  [1, 0.5, 0, 0.5, 1].forEach((b, i) => {
    sheetHead(ctx, FACES.normal, 120 + i * 210, 2330, 0.62, SHAYAN, REST_MOUTH, b);
  });

  // ── Reflection ──
  label(ctx, "THE REFLECTION (আয়নার প্রতিবিম্ব) — narrator / villain", 540, 2470, 32);
  ctx.save();
  ctx.fillStyle = "#1b2b36";
  ctx.fillRect(40, 2500, 560, 300);
  ctx.beginPath();
  ctx.rect(40, 2500, 560, 300);
  ctx.clip();
  ctx.translate(320, 2625);
  ctx.scale(0.52, 0.52);
  ctx.translate(-540, -340);
  drawReflection(ctx, { t: 0, turn: 1, face: EVIL_FACE, mouth: { w: 1, h: 0.5, speaking: true, active: true, viseme: "AA" }, blink: 1, tilt: 0.16, jitter: 0, breath: 0 });
  ctx.restore();
  label(ctx, "body seen from behind · head snaps 180°", 320, 2828, 22, "#6a5f7a");
  // dead hand sample
  ctx.save();
  ctx.fillStyle = "#14101f";
  ctx.fillRect(640, 2500, 400, 300);
  ctx.beginPath();
  ctx.rect(640, 2500, 400, 300);
  ctx.clip();
  ctx.translate(800, 2640);
  ctx.scale(1.15, 1.15);
  ctx.translate(-498, -868);
  drawDeadHand(ctx, -1, 1, 0);
  ctx.restore();
  label(ctx, "rotten white hands", 840, 2828, 22, "#6a5f7a");
  ctx.restore();
  void OUT;
  void REFLECT;
}
