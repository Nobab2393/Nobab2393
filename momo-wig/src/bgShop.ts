import { OUT } from "./rig";
import { clamp, frac, hash, lerp, sstep } from "./math";
import { C2, FONT, celRect, circle, rr, shape, star, wind } from "./draw";
import { Cam, H, W, HY, layer, tree } from "./bgStreet";

// ---------------- momo cart ----------------
export function drawCart(ctx: C2, t: number, x: number, shake: number, scared: number) {
  const w = wind(t);
  ctx.save();
  ctx.translate(x, 0);
  const jx = Math.sin(t * 60) * shake * 3;
  ctx.translate(jx, 0);
  // contact shadow + cast shadow
  ctx.fillStyle = "rgba(40,20,60,0.3)";
  ctx.beginPath();
  ctx.ellipse(230, 5, 250, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // umbrella pole + umbrella
  ctx.fillStyle = "#6b5a52";
  ctx.fillRect(322, -560, 14, 400);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 4;
  ctx.strokeRect(322, -560, 14, 400);
  const flap = Math.sin(t * 3 + 1) * 4 * (0.5 + w) + shake * Math.sin(t * 50) * 3;
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const a0 = Math.PI + (i / stripes) * Math.PI;
    const a1 = Math.PI + ((i + 1) / stripes) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(190, -640);
    ctx.lineTo(190 + Math.cos(a0) * 380, -520 + Math.sin(a0) * 120 + (i % 2) * flap);
    ctx.lineTo(190 + Math.cos(a1) * 380, -520 + Math.sin(a1) * 120 + ((i + 1) % 2) * flap);
    ctx.closePath();
    shape(ctx, i % 2 ? "#ffd23f" : "#e5484d", 4);
    // scallop
    ctx.beginPath();
    ctx.arc(190 + (Math.cos(a0) + Math.cos(a1)) * 190, -520 + (Math.sin(a0) + Math.sin(a1)) * 60, 28, 0, Math.PI);
    shape(ctx, i % 2 ? "#ffd23f" : "#e5484d", 4);
  }
  // cel shadow on the right half of the umbrella (away from light)
  ctx.fillStyle = "rgba(60,20,90,0.18)";
  ctx.beginPath();
  ctx.moveTo(190, -640);
  ctx.lineTo(570, -520);
  ctx.lineTo(500, -480);
  ctx.lineTo(190, -520);
  ctx.fill();
  // hanging bulb: pendulum swings and settles
  const sw = Math.sin(t * 1.9) * 0.05 + shake * Math.sin(t * 17) * 0.1;
  ctx.save();
  ctx.translate(60, -520);
  ctx.rotate(sw);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 100);
  ctx.stroke();
  circle(ctx, 0, 112, 14, "#fff2a8", 3);
  ctx.restore();
  // hanging board
  const bs = Math.sin(t * 1.5) * 0.05 * (0.6 + w) + shake * Math.sin(t * 20) * 0.08;
  ctx.save();
  ctx.translate(380, -510);
  ctx.rotate(bs);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.lineTo(-40, 20);
  ctx.moveTo(40, 0);
  ctx.lineTo(40, 20);
  ctx.stroke();
  celRect(ctx, -90, 20, 180, 90, "#fff3b0", "#e6d484", 4, 10);
  ctx.fillStyle = "#c62828";
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("গরম গরম", 0, 58);
  ctx.fillText("মোমো ৳১০", 0, 96);
  ctx.restore();
  // wheels
  for (const wx of [70, 330]) {
    ctx.save();
    ctx.translate(wx, -48);
    circle(ctx, 0, 0, 48, "#2c2634", 5);
    circle(ctx, 0, 0, 30, "#8b7b72", 3);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(30, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  // body
  celRect(ctx, 8, -176, 384, 112, "#c8553d", "#9a3e2b", 5, 8, 0.2);
  celRect(ctx, -2, -190, 404, 26, "#e7b476", "#b9894f", 5, 6, 0.2);
  ctx.fillStyle = "#fff5d6";
  ctx.font = `800 44px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("মোমো", 200, -108);
  // steamer baskets (lid rattles)
  const rat = Math.sin(t * 34) * (1.2 + shake * 4);
  for (let i = 0; i < 3; i++) {
    celRect(ctx, 138, -246 - i * 52 + (i === 2 ? rat : 0), 124, 54, "#d6b06b", "#a98547", 4, 8, 0.22);
    ctx.strokeStyle = "#a98547";
    ctx.lineWidth = 3;
    for (let k = 1; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(138 + k * 25, -246 - i * 52 + (i === 2 ? rat : 0));
      ctx.lineTo(138 + k * 25, -192 - i * 52 + (i === 2 ? rat : 0));
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(128, -352 + rat);
  ctx.lineTo(272, -352 + rat);
  ctx.lineTo(222, -392 + rat);
  ctx.lineTo(178, -392 + rat);
  ctx.closePath();
  shape(ctx, "#e7c98a", 4);
  circle(ctx, 200, -398 + rat, 8, "#c62828", 3);
  // steam – rises, drifts downwind
  for (let i = 0; i < 12; i++) {
    const u = frac(t * 0.42 + i / 12);
    const sx = 200 + Math.sin(u * 7 + i * 1.7) * 14 + u * 120 * w;
    const sy = -400 - u * 300;
    ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - u)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 14 + u * 36, 0, Math.PI * 2);
    ctx.fill();
  }
  // plates, chutney, cylinder
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(52, -194 - i * 6, 38, 8, 0, 0, Math.PI * 2);
    shape(ctx, "#ffffff", 3);
  }
  celRect(ctx, 300, -250, 66, 60, "#e0402b", "#b02a1b", 4, 10);
  void scared;
  ctx.restore();
}

export function drawStool(ctx: C2, x: number, t: number, fallT: number) {
  // pivots around its far (left) foot and tips over backwards
  let ang = 0;
  let ox = 0;
  if (t >= fallT) {
    const u = t - fallT;
    const k = Math.min(1, u / 0.42);
    ang = -(Math.PI / 2) * (k * k) * 0.97;
    if (u > 0.42) {
      const b = u - 0.42;
      ang = -(Math.PI / 2) * (0.97 + 0.03 * Math.cos(b * 14) * Math.exp(-b * 6) * 0 + 0.1 * Math.exp(-b * 7) * Math.abs(Math.sin(b * 16)) * -1);
    }
    ox = -22 * Math.min(1, u * 3);
  }
  ctx.save();
  ctx.translate(x + ox - 30, 0);
  ctx.rotate(ang);
  ctx.translate(30, 0);
  ctx.fillStyle = "rgba(40,20,60,0.28)";
  ctx.beginPath();
  ctx.ellipse(30, 3, 62, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const leg = (lx: number, slant: number) => {
    ctx.beginPath();
    ctx.moveTo(lx - 5, -78);
    ctx.lineTo(lx + 5, -78);
    ctx.lineTo(lx + slant + 5, 0);
    ctx.lineTo(lx + slant - 5, 0);
    ctx.closePath();
    shape(ctx, "#a2693f", 4);
  };
  leg(-24, -12);
  leg(24, 12);
  celRect(ctx, -46, -98, 92, 26, "#d8964f", "#a96c30", 5, 8, 0.28);
  ctx.restore();
}

// ---------------- wig shop facade (street) ----------------
export function doorOpenAt(t: number) {
  // kicked open at 35.2, swings, settles open
  if (t < 35.2) return 0;
  const u = t - 35.2;
  return clamp(sstep(0, 0.22, u) * 1 + Math.sin(u * 11) * 0.05 * Math.exp(-u * 4) * (u > 0.22 ? 1 : 0), 0, 1.05);
}
export function drawWigFacade(ctx: C2, x: number, t: number) {
  const w = wind(t);
  const top = -700;
  celRect(ctx, x - 300, top, 600, 700, "#f6c9a0", "#d9a077", 5, 0, 0.14);
  // roof cornice
  ctx.fillStyle = "#d9a077";
  ctx.fillRect(x - 316, top - 22, 632, 34);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 5;
  ctx.strokeRect(x - 316, top - 22, 632, 34);
  // neon sign flickers
  const fl = Math.sin(t * 40) > 0.85 && Math.sin(t * 3) > 0.2 ? 0.25 : 1;
  celRect(ctx, x - 250, top + 50, 500, 100, "#2b1d3b", "#1e1329", 5, 16);
  ctx.save();
  ctx.globalAlpha = fl;
  ctx.shadowColor = "#ff5fbf";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#ff8ad8";
  ctx.font = `800 62px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("চুলের বাহার", x, top + 122);
  ctx.restore();
  // window with wigs (they sway in the breeze)
  celRect(ctx, x - 260, top + 180, 220, 300, "#9fd4ee", "#6ea9cc", 6, 6, 0.3);
  for (let i = 0; i < 3; i++) {
    const wx = x - 220 + i * 66;
    ctx.save();
    ctx.translate(wx, top + 440);
    ctx.rotate(Math.sin(t * 1.5 + i) * 0.03);
    wigHead(ctx, 0, 0, i, 0.8, t);
    ctx.restore();
  }
  // door: frame, dark interior, leaf swinging on hinge (left edge)
  const dx = x + 20;
  celRect(ctx, dx - 12, top + 180, 224, 520, "#6a4a3a", "#4e3427", 5, 0, 0.2);
  ctx.fillStyle = "#3a2540";
  ctx.fillRect(dx, top + 192, 200, 508);
  // warm light spilling out of the open door
  const open = doorOpenAt(t);
  if (open > 0.05) {
    ctx.fillStyle = `rgba(255,214,120,${0.35 * Math.min(1, open)})`;
    ctx.beginPath();
    ctx.moveTo(dx, top + 192);
    ctx.lineTo(dx + 200, top + 192);
    ctx.lineTo(dx + 330, 40);
    ctx.lineTo(dx - 130, 40);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(dx, top + 192);
  ctx.scale(Math.max(0.1, 1 - open * 0.88), 1);
  celRect(ctx, 0, 0, 200, 508, "#c9783f", "#9b5528", 5, 0, 0.3);
  rr(ctx, 30, 40, 140, 150, 10);
  shape(ctx, "#9fd4ee", 4);
  circle(ctx, 176, 270, 9, "#ffd23f", 3);
  ctx.restore();
  // step
  celRect(ctx, dx - 24, -22, 248, 22, "#cfc3b3", "#a99d8d", 4, 0, 0.2);
  // flower pots + hanging plant
  tree(ctx, x - 380, -250, t, 99, w);
}

export function wigHead(ctx: C2, x: number, y: number, kind: number, s: number, t: number) {
  const cols = [["#2a2030", "#150f1c"], ["#7b4a2d", "#58331d"], ["#f0c75e", "#c9a038"], ["#ff6fb5", "#d44a8e"], ["#58c4a4", "#2f9a7e"], ["#e8e8f0", "#b9b9c8"], ["#8f6cf0", "#6a48c8"]];
  const c = cols[((kind % 7) + 7) % 7];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // stand
  celRect(ctx, -6, -4, 12, 60, "#bbb4aa", "#8f8880", 3, 3);
  // face
  ctx.beginPath();
  ctx.ellipse(0, -52, 30, 38, 0, 0, Math.PI * 2);
  shape(ctx, "#f2c9a4", 4);
  // wig – hair mass, sways
  const sw = Math.sin(t * 2 + kind * 1.3) * 3;
  ctx.beginPath();
  ctx.moveTo(-36, -44);
  ctx.bezierCurveTo(-52, -120, 52, -120, 36, -44);
  ctx.quadraticCurveTo(46 + sw, -10, 38 + sw * 1.4, 8);
  ctx.lineTo(24, -40);
  ctx.quadraticCurveTo(0, -66, -24, -40);
  ctx.lineTo(-38 + sw * 1.4, 8);
  ctx.quadraticCurveTo(-46 + sw, -10, -36, -44);
  ctx.closePath();
  shape(ctx, c[0], 4);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = c[1];
  ctx.fillRect(14, -120, 40, 140);
  ctx.restore();
  ctx.restore();
}

// ---------------- foreground (street) ----------------
export function drawStreetForeground(ctx: C2, t: number, cam: Cam) {
  const w = wind(t);
  // lamp posts p=1.45
  layer(ctx, cam, 1.45, (l, r) => {
    const sp = 1500;
    for (let k = Math.floor(l / sp) - 1; k <= Math.ceil(r / sp); k++) {
      const x = k * sp + 400;
      ctx.fillStyle = "#4d4458";
      ctx.fillRect(x - 14, -1500, 28, 1900);
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 5;
      ctx.strokeRect(x - 14, -1500, 28, 1900);
      celRect(ctx, x - 70, -1520, 140, 34, "#4d4458", "#352e3e", 5, 8);
      // wire that sways
      ctx.strokeStyle = "#2f2538";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, -1380);
      ctx.quadraticCurveTo(x + sp / 2, -1250 + Math.sin(t * 1.2 + k) * 8, x + sp, -1380);
      ctx.stroke();
    }
  });
  // leafy branch top-left hanging in front (p=1.25)
  layer(ctx, cam, 1.25, (l, r) => {
    const sp = 2400;
    for (let k = Math.floor(l / sp) - 1; k <= Math.ceil(r / sp); k++) {
      const x = k * sp + 900;
      ctx.save();
      ctx.translate(x, -1580);
      ctx.rotate(Math.sin(t * 0.9 + k) * 0.03 + w * 0.04);
      ctx.strokeStyle = "#5d4033";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(-300, -40);
      ctx.quadraticCurveTo(0, 20, 340, 120);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const lx = -260 + i * 52;
        const ly = -20 + i * 11;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(0.9 + Math.sin(t * 2.4 + i + k) * 0.18);
        ctx.beginPath();
        ctx.ellipse(0, 40, 22, 62, 0, 0, Math.PI * 2);
        shape(ctx, i % 2 ? "#4fb06a" : "#3d9a55", 4);
        ctx.restore();
      }
      ctx.restore();
    }
  });
}

// ---------------- interior ----------------
export function drawShopInterior(ctx: C2, t: number, cam: Cam, swing: number) {
  const w = wind(t);
  // wall fills the screen
  ctx.fillStyle = "#f3e3bf";
  ctx.fillRect(0, 0, W, H);
  layer(ctx, cam, 0.9, () => {
    // wall & wainscot
    ctx.fillStyle = "#f3e3bf";
    ctx.fillRect(-1400, -1800, 2800, 1700);
    ctx.fillStyle = "#e4cf9f";
    for (let x = -1400; x < 1400; x += 120) ctx.fillRect(x, -1800, 8, 1700);
    ctx.fillStyle = "#e9d6a8";
    ctx.fillRect(-1400, -1100, 2800, 70); // ceiling band shadow
    ctx.fillStyle = "#fbefd0";
    ctx.fillRect(-1400, -1800, 2800, 700);
    ctx.fillStyle = "#6bb3a8";
    ctx.fillRect(-1400, -250, 2800, 250);
    ctx.fillStyle = "#4d948a";
    ctx.fillRect(-1400, -262, 2800, 14);
    ctx.fillStyle = "#4d948a";
    ctx.fillRect(-1400, -250, 2800, 14);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4;
    ctx.strokeRect(-1400, -262, 2800, 12);

    // neon sign
    const fl = Math.sin(t * 37) > 0.9 && Math.sin(t * 2.2) > 0 ? 0.3 : 1;
    celRect(ctx, -250, -960, 520, 90, "#2b1d3b", "#1e1329", 5, 16);
    ctx.save();
    ctx.globalAlpha = fl;
    ctx.shadowColor = "#ff5fbf";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#ff8ad8";
    ctx.font = `800 54px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("চুলের বাহার", 10, -894);
    ctx.restore();

    // window (left) with swaying tree and bird
    celRect(ctx, -880, -820, 250, 400, "#fffaf0", "#d8cdb8", 6, 6, 0.15);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-860, -800, 210, 360);
    ctx.clip();
    ctx.fillStyle = "#8fd0f2";
    ctx.fillRect(-860, -800, 210, 360);
    ctx.fillStyle = "#c7ecfb";
    ctx.fillRect(-860, -800, 210, 120);
    const sy = Math.sin(t * 1.3) * 10 + w * 12;
    ctx.fillStyle = "#3d9a55";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-760 + i * 36 + sy * (i % 2 ? 1 : 0.6), -540 + Math.sin(i * 2) * 20, 64, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#6b4a3a";
    ctx.fillRect(-745 + sy * 0.3, -500, 26, 80);
    const bu = frac(t / 9);
    if (bu < 0.6) {
      const bx = -870 + (bu / 0.6) * 260;
      const by = -700 - Math.sin(bu * 9) * 20;
      ctx.strokeStyle = "#3a3050";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx - 14, by - Math.sin(t * 20) * 8);
      ctx.quadraticCurveTo(bx - 4, by - 8, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 8, bx + 14, by - Math.sin(t * 20) * 8);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#fffaf0";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-755, -800);
    ctx.lineTo(-755, -440);
    ctx.moveTo(-860, -620);
    ctx.lineTo(-650, -620);
    ctx.stroke();
    // curtains billow
    const bil = Math.sin(t * 1.3) * 10 + w * 20;
    ctx.fillStyle = "#ff8fa3";
    ctx.beginPath();
    ctx.moveTo(-890, -830);
    ctx.lineTo(-800, -830);
    ctx.quadraticCurveTo(-780 + bil, -620, -820 + bil * 1.4, -400);
    ctx.lineTo(-890, -400);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUT;
    ctx.stroke();

    // wig shelves
    const shelfYs = [-340, -540, -740];
    for (let s = 0; s < 3; s++) {
      const sy2 = shelfYs[s];
      celRect(ctx, -420, sy2, 1180, 22, "#a2693f", "#7a4a29", 4, 4, 0.2);
      for (let i = 0; i < 11; i++) {
        const hx = -360 + i * 106;
        ctx.save();
        ctx.translate(hx, sy2);
        // breeze from fan
        ctx.rotate(Math.sin(t * 1.7 + i + s * 2) * 0.02 * (0.5 + w));
        wigHead(ctx, 0, 0, i + s * 3, 0.98, t);
        ctx.restore();
      }
    }
    // posters
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(-480 + i * 110, -950);
      ctx.rotate(Math.sin(t * 1.4 + i) * 0.02);
      celRect(ctx, -40, -50, 80, 100, i ? "#ffe0f0" : "#e0f4ff", i ? "#e8c0d4" : "#bcd8ea", 4, 4);
      wigHead(ctx, 0, 28, 3 + i * 2, 0.5, t);
      ctx.restore();
    }
    // wall clock – second hand ticks
    circle(ctx, 360, -950, 56, "#fffaf0", 6);
    ctx.strokeStyle = OUT;
    ctx.lineCap = "round";
    const sec = Math.floor(t);
    for (const [len, ang, wd] of [
      [34, (sec / 60) * Math.PI * 2 + 1.0, 5],
      [24, (sec / 720) * Math.PI * 2 + 2.2, 7],
      [40, (sec % 60) / 60 * Math.PI * 2, 2.5],
    ] as number[][]) {
      ctx.lineWidth = wd;
      ctx.beginPath();
      ctx.moveTo(360, -950);
      ctx.lineTo(360 + Math.sin(ang) * len, -950 - Math.cos(ang) * len);
      ctx.stroke();
    }
    // mirror with glint sweep
    celRect(ctx, -600, -650, 150, 260, "#8e6a4a", "#6b4a31", 6, 14, 0.2);
    ctx.fillStyle = "#c9e8f5";
    rr(ctx, -588, -638, 126, 236, 8);
    ctx.fill();
    ctx.save();
    rr(ctx, -588, -638, 126, 236, 8);
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    const g = ((t * 60) % 400) - 100;
    ctx.beginPath();
    ctx.moveTo(-588 + g, -638);
    ctx.lineTo(-560 + g, -638);
    ctx.lineTo(-620 + g, -402);
    ctx.lineTo(-648 + g, -402);
    ctx.fill();
    ctx.restore();
  });
  // counter, chair, door – the action layer p=1
  layer(ctx, cam, 1, (l, r) => {
    // floor
    ctx.fillStyle = "#c58a52";
    ctx.fillRect(-1500, 0, 3000, 1100);
    ctx.fillStyle = "#b07644";
    ctx.fillRect(-1500, -2, 3000, 14);
    ctx.strokeStyle = "#a06a3c";
    ctx.lineWidth = 4;
    for (let x = -1500; x < 1500; x += 150) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x - 80, 1100);
      ctx.stroke();
    }
    for (let y = 120; y < 1100; y += 160) {
      ctx.beginPath();
      ctx.moveTo(-1500, y);
      ctx.lineTo(1500, y);
      ctx.stroke();
    }
    // plant sways in the fan breeze
    ctx.save();
    ctx.translate(730, 0);
    celRect(ctx, -34, -70, 68, 70, "#c4623f", "#9c4a2d", 4, 6);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(0, -70);
      ctx.rotate(-0.9 + i * 0.36 + Math.sin(t * 2.1 + i) * 0.06 * (0.5 + w));
      ctx.beginPath();
      ctx.ellipse(0, -62, 20, 66, 0, 0, Math.PI * 2);
      shape(ctx, i % 2 ? "#3d9a55" : "#4fb06a", 4);
      ctx.restore();
    }
    ctx.restore();
    // barber chair
    ctx.save();
    ctx.translate(-560, 0);
    ctx.fillStyle = "rgba(40,20,60,0.28)";
    ctx.beginPath();
    ctx.ellipse(40, 6, 110, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    celRect(ctx, -26, -50, 104, 50, "#59606b", "#3d434c", 5, 8, 0.25);
    celRect(ctx, 10, -150, 30, 100, "#b8bec6", "#8d949c", 4, 4);
    const rot = Math.sin(swing * 6) * 0.4 * Math.exp(-swing * 1.2);
    ctx.save();
    ctx.translate(26, 0);
    ctx.scale(Math.cos(rot), 1);
    celRect(ctx, -70, -208, 150, 58, "#c8323c", "#951f29", 5, 20, 0.25);
    celRect(ctx, -70, -430, 46, 230, "#c8323c", "#951f29", 5, 20, 0.25);
    celRect(ctx, -86, -250, 24, 90, "#b8bec6", "#8d949c", 4, 6);
    ctx.restore();
    ctx.restore();
    // counter + wig pile
    celRect(ctx, -380, -200, 260, 200, "#a2693f", "#7a4a29", 6, 8, 0.2);
    celRect(ctx, -396, -222, 292, 28, "#d8964f", "#a96c30", 6, 8, 0.2);
    ctx.fillStyle = "#7a4a29";
    ctx.fillRect(-360, -170, 100, 14);
    ctx.fillRect(-360, -120, 100, 14);
    // pile of wigs (fluffy cel clumps)
    const pile = [["#2a2030", -330, -250, 54], ["#ff6fb5", -270, -262, 50], ["#f0c75e", -214, -250, 54], ["#58c4a4", -300, -300, 50], ["#8f6cf0", -240, -306, 48], ["#7b4a2d", -180, -270, 40]];
    for (const [c, px, py, pr] of pile as [string, number, number, number][]) {
      ctx.beginPath();
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const rr2 = pr * (0.92 + Math.sin(k * 2.7 + px) * 0.12) + Math.sin(t * 2 + k + px) * 0.8;
        const lxp = px + Math.cos(a) * rr2;
        const lyp = py + Math.sin(a) * rr2 * 0.8;
        if (k === 0) ctx.moveTo(lxp, lyp);
        else ctx.lineTo(lxp, lyp);
      }
      ctx.closePath();
      shape(ctx, c, 4);
    }
    // scissors + comb
    ctx.strokeStyle = "#cfd6dc";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-398, -230);
    ctx.lineTo(-372, -210);
    ctx.moveTo(-398, -212);
    ctx.lineTo(-372, -230);
    ctx.stroke();
  });
}

export function drawShopDoorAndFan(ctx: C2, t: number, cam: Cam, doorT: number, lampT: number) {
  layer(ctx, cam, 1, () => {
    // door (right wall). leaf is hinged at x=720 and slammed open at doorT
    ctx.fillStyle = "#6a4a3a";
    ctx.fillRect(560, -760, 12, 760);
    celRect(ctx, 560, -780, 180, 790, "#6a4a3a", "#4e3427", 5, 0, 0.2);
    // bright street outside
    ctx.fillStyle = "#fff2c4";
    ctx.fillRect(572, -768, 156, 776);
    ctx.fillStyle = "#9fd4ee";
    ctx.fillRect(572, -768, 156, 300);
    for (let i = 0; i < 2; i++) {
      const px = 600 + i * 70 + Math.sin(t * 1.3 + i) * 3;
      ctx.fillStyle = ["#ff6f61", "#3bb2b8"][i];
      ctx.fillRect(px, -300, 40, 110);
    }
    const u = t - doorT;
    let a = 0;
    if (u >= 0) a = Math.min(1, u / 0.16) * (1 - 0.1 * Math.exp(-(u - 0.16) * 5) * Math.abs(Math.cos(Math.max(0, u - 0.16) * 14)));
    ctx.save();
    ctx.translate(728, 0);
    ctx.scale(Math.max(0.1, 1 - 0.9 * a) * -1, 1);
    celRect(ctx, 0, -768, 156, 776, "#c9783f", "#9b5528", 5, 0, 0.3);
    rr(ctx, 26, -700, 104, 160, 8);
    shape(ctx, "#9fd4ee", 4);
    ctx.restore();
  });
  // ceiling fan: spins with wobble, blades blur
  layer(ctx, cam, 0.9, () => {
    const cx = 120;
    const cy = -1000;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx, -1700);
    ctx.lineTo(cx, cy - 30);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx + Math.sin(t * 3) * 3, cy);
    celRect(ctx, -30, -22, 60, 40, "#5a5368", "#3c3648", 4, 8);
    const ang = t * 17;
    for (let i = 0; i < 3; i++) {
      for (let g = 0; g < 4; g++) {
        ctx.save();
        ctx.rotate(ang - g * 0.09 + (i * Math.PI * 2) / 3);
        ctx.globalAlpha = g === 0 ? 1 : 0.18;
        ctx.beginPath();
        ctx.roundRect(30, -12, 230, 24 * (1 - g * 0.05), 12);
        ctx.fillStyle = "#c9a36b";
        ctx.fill();
        ctx.lineWidth = g === 0 ? 5 : 0;
        ctx.strokeStyle = OUT;
        if (g === 0) ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    // hanging lamp – pendulum after the door slam
    const dt = Math.max(0, t - lampT);
    const ang2 = t < lampT ? Math.sin(t * 1.3) * 0.015 : Math.sin(dt * 5.5) * 0.32 * Math.exp(-dt * 0.9);
    ctx.save();
    ctx.translate(-230, -1700);
    ctx.rotate(ang2);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 560);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-50, 640);
    ctx.lineTo(50, 640);
    ctx.lineTo(24, 560);
    ctx.lineTo(-24, 560);
    ctx.closePath();
    shape(ctx, "#ff8a5c", 5);
    circle(ctx, 0, 652, 18, "#fff2a8", 3);
    ctx.restore();
  });
}

/** warm window light shaft over the room (from upper-left, same as the street sun) */
export function drawLightShaft(ctx: C2, t: number, cam: Cam) {
  layer(ctx, cam, 1, () => {
    const dr = Math.sin(t * 0.05) * 20;
    ctx.fillStyle = "rgba(255,226,140,0.17)";
    ctx.beginPath();
    ctx.moveTo(-640 + dr, -800);
    ctx.lineTo(-640 + dr, -440);
    ctx.lineTo(430 + dr, 0);
    ctx.lineTo(300 + dr, 0);
    ctx.closePath();
    ctx.fill();
    // moving leaf shadows inside the shaft
    ctx.fillStyle = "rgba(60,90,40,0.1)";
    for (let i = 0; i < 6; i++) {
      const sx = -300 + i * 130 + Math.sin(t * 1.4 + i) * 14;
      ctx.beginPath();
      ctx.ellipse(sx, -80 + (i % 2) * 40, 36, 14, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // light from the open door
    ctx.fillStyle = "rgba(255,240,190,0.1)";
    ctx.beginPath();
    ctx.moveTo(570, -768);
    ctx.lineTo(730, -768);
    ctx.lineTo(300, 100);
    ctx.lineTo(-100, 100);
    ctx.closePath();
    ctx.fill();
  });
}

export { HY, H, W, star, lerp, hash };
