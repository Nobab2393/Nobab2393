import { Actor, renderActor, walkPose } from "./motion";
import { extraDef, CharDef, P } from "./character";
import { ExprKey } from "./face";
import {
  Cam, ant, bands, bird, blender, bucket, cactus, celUnion, ceilingFan, chilli, clockFace, cloud, embers, flame, leafFall, par,
  steam, stripedAwning, sun, tableFan, tree, txt, wheel,
} from "./props";
import { OUTLINE, TAU, capsuleP, cel, clamp, ellipseP, fract, hash, lerp, polyP, rectP, shade, smooth } from "./util";

// =====================================================================================
// shared extras
// =====================================================================================
function loopWalker(def: CharDef, i: number, dir: 1 | -1, v: number, y: number, scale: number, x0: number, reactT: number): Actor {
  const A = 0.42;
  const w = v / (148 * A * scale * 0.9);
  const keys: ExprKey[] = [
    { t: 0, e: "neutral" },
    { t: reactT, e: "shocked", i: 0.7, ramp: 0.2 },
    { t: reactT + 1.4, e: "confused", i: 0.5, ramp: 0.4 },
    { t: reactT + 3.2, e: "neutral", ramp: 0.6 },
  ];
  return {
    id: def.id + i, def, seed: i * 3.3 + 1, expr: keys,
    pose: (t) => {
      const span = 1900;
      const x = ((((x0 + dir * v * t) % span) + span) % span) - 400;
      return { ...walkPose(w * t + i, A, "normal"), x, y, scale, facing: dir };
    },
    poseFx: (t, p) => (t > reactT && t < reactT + 1.6 ? { ...p, headTurn: -0.9, headNod: p.headNod - 3 } : p),
  };
}

const riders: Actor[] = [];
function riderActor(i: number, dir: 1 | -1): Actor {
  if (riders[i]) return riders[i];
  const def = extraDef(i + 2);
  const a: Actor = {
    id: "rider" + i, def, seed: 5 + i, expr: [{ t: 0, e: "determined", i: 0.5 }],
    pose: (t) => {
      const p = t * 7 + i;
      const s = Math.sin(p), c = Math.sin(p + Math.PI);
      return P({
        seat: 74, yaw: 0.85, facing: dir, scale: 0.8, lean: 0.14,
        thL: 0.95 + 0.5 * s, knL: 1.25 - 0.55 * s, thR: 0.95 + 0.5 * c, knR: 1.25 - 0.55 * c,
        shL: 0.95, elL: 0.3, shR: 0.85, elR: 0.4, handL: "grip", handR: "grip",
      });
    },
  };
  riders[i] = a;
  return a;
}

let walkers: { key: number; list: Actor[] } | null = null;
function getWalkers(reactT: number): Actor[] {
  if (!walkers || walkers.key !== reactT) {
    const defs = [extraDef(0), extraDef(1), extraDef(3), extraDef(4), extraDef(6), extraDef(5)];
    walkers = {
      key: reactT,
      list: defs.map((d, i) => loopWalker(d, i, i % 2 ? -1 : 1, 70 + (i * 23) % 60, 1412 + (i % 3) * 8, 0.78 + (i % 3) * 0.04, i * 330 + 60, reactT + i * 0.12)),
    };
  }
  return walkers.list;
}

function rickshaw(ctx: CanvasRenderingContext2D, t: number, i: number, dir: 1 | -1, v: number, off: number, gy: number, col: string, tint?: { col: string; amt: number }) {
  const span = 2400;
  const x = ((((off + dir * v * t) % span) + span) % span) - 600;
  const rot = (dir * v * t) / 52;
  const bob = Math.sin(t * 7 + i) * 2;
  ctx.save();
  ctx.translate(x, gy);
  ctx.scale(dir, 1);
  // contact shadow
  ctx.fillStyle = "rgba(24,12,44,0.3)";
  ctx.fill(ellipseP(10, 4, 220, 12));
  ctx.translate(0, bob);
  wheel(ctx, -120, -52, 52, rot);
  wheel(ctx, 150, -52, 52, rot);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-120, -52); ctx.lineTo(-60, -110); ctx.lineTo(60, -110); ctx.lineTo(150, -52); ctx.moveTo(60, -110); ctx.lineTo(40, -52); ctx.stroke();
  cel(ctx, rectP(-210, -150, 170, 56, 14), col, shade(col, 0.74), { depth: 12 });
  const canopy = new Path2D();
  canopy.moveTo(-220, -150); canopy.quadraticCurveTo(-130, -300, -20, -150); canopy.closePath();
  cel(ctx, canopy, "#f2c230", "#c79a1c", { depth: 14 });
  ctx.fillStyle = "#c0282d"; ctx.fillRect(-60, -118, 54, 6);
  ctx.restore();
  // rider
  const r = riderActor(i, dir);
  const px = x + dir * 70;
  const pose0 = r.pose(t);
  const prevPose = r.pose;
  r.pose = () => ({ ...pose0, x: px, y: gy - 56 + bob });
  renderActor(ctx, r, t, [], tint);
  r.pose = prevPose;
  // handlebar bell
  if (fract(t * 0.23 + i * 0.4) < 0.03) {
    ctx.fillStyle = "#f2c230";
    ctx.beginPath(); ctx.arc(x + dir * 150, gy - 135, 10, 0, TAU); ctx.fill();
  }
}

// =====================================================================================
// SCENE A — afternoon street + tea stall (sun camera-left, warm golden)
// =====================================================================================
export interface StreetEv { scatterT: number; signFallT: number }

export function streetBack(ctx: CanvasRenderingContext2D, t: number, cam: Cam, ev: StreetEv, tint?: { col: string; amt: number }) {
  // sky
  par(ctx, cam, 0.04, () => {
    bands(ctx, ["#8fd0ea", "#a6dbee", "#c4e8f0", "#ffeabd", "#ffd9a0"], -500, 930);
    sun(ctx, 150, 300, 78, "#fff2b0", "rgba(255,232,150,0.55)", t);
  });
  par(ctx, cam, 0.09, () => {
    for (let i = 0; i < 5; i++) {
      const sp = 7 + i * 3;
      const x = ((((i * 430 + t * sp) % 2400) + 2400) % 2400) - 500;
      cloud(ctx, x, 200 + i * 70, 1.1 + (i % 3) * 0.3, "#ffffff", "#d4e6f3");
    }
    for (let i = 0; i < 4; i++) {
      const x = ((((-300 + i * 90 + t * 120) % 2600) + 2600) % 2600) - 500;
      bird(ctx, x, 420 + Math.sin(t * 0.8 + i) * 30 + i * 26, 1, t, i * 1.3);
    }
  });
  // far skyline
  par(ctx, cam, 0.25, () => {
    const cols = ["#c9b8d9", "#b7c6e0", "#d8c2b5", "#bcd3c9"];
    for (let i = -4; i < 9; i++) {
      const x = i * 200, h = 280 + hash(i) * 240;
      cel(ctx, rectP(x, 1180 - h, 180, h), cols[i & 3], shade(cols[i & 3], 0.84), { depth: 22, lw: 4 });
      for (let r = 0; r < Math.floor(h / 70); r++) for (let c = 0; c < 3; c++) {
        const on = hash(i * 9 + r * 3 + c) > 0.7 && Math.sin(t * 0.3 + i + r) > -0.5;
        ctx.fillStyle = on ? "#ffe9a0" : "#8aa3c8";
        ctx.fillRect(x + 18 + c * 52, 1180 - h + 24 + r * 70, 30, 34);
      }
    }
  });
  // shop row
  par(ctx, cam, 0.55, () => {
    const cols = ["#f4a259", "#8cb369", "#e76f51", "#6ea8d6", "#c77dff"];
    const names = ["ফার্মেসি", "বিরিয়ানি হাউস", "মোবাইল সেন্টার", "মামার দোকান", "সেলুন"];
    for (let i = -2; i < 6; i++) {
      const x = i * 330;
      const k = ((i % 5) + 5) % 5;
      cel(ctx, rectP(x, 960, 320, 420), cols[k], shade(cols[k], 0.8), { depth: 30, lw: 5 });
      stripedAwning(ctx, x + 10, 1130, 300, 56, "#fffaf0", cols[(k + 2) % 5], t, i);
      // signboard hung from chains, swings in the wind
      ctx.save();
      ctx.translate(x + 160, 1010);
      ctx.rotate(Math.sin(t * 1.5 + i) * 0.035 + 0.02);
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-100, -20); ctx.lineTo(-90, 0); ctx.moveTo(100, -20); ctx.lineTo(90, 0); ctx.stroke();
      cel(ctx, rectP(-110, 0, 220, 70, 10), "#fff7e0", "#e3d6b4", { depth: 8, lw: 4 });
      txt(ctx, names[k], 0, 36, 34, "#2a2236", "", "center", 0);
      ctx.restore();
      // window + laundry
      cel(ctx, rectP(x + 30, 1220, 120, 130, 10), "#a8d8f0", "#7fb8d6", { depth: 20, lw: 4 });
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(x + 44 + ((t * 20 + i * 40) % 80), 1230, 8, 110); // reflection sweep
      if (k % 2 === 0) {
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 170, 1230); ctx.lineTo(x + 310, 1240); ctx.stroke();
        for (let c = 0; c < 3; c++) {
          const wv = Math.sin(t * 3 + c + i) * 8 + 8; // streams with wind (+x)
          const cc = ["#e63946", "#ffd166", "#06d6a0"][c];
          ctx.fillStyle = cc;
          ctx.beginPath(); ctx.moveTo(x + 190 + c * 40, 1232); ctx.lineTo(x + 222 + c * 40, 1234);
          ctx.quadraticCurveTo(x + 226 + c * 40 + wv, 1270, x + 214 + c * 40 + wv * 1.4, 1300);
          ctx.lineTo(x + 192 + c * 40, 1296); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
    }
    tree(ctx, 60, 1390, 1.0, t, 1.2);
    tree(ctx, 1420, 1390, 1.1, t, 4.2);
  });
  // road
  par(ctx, cam, 0.9, () => {
    ctx.fillStyle = "#6a6a7c"; ctx.fillRect(-900, 1368, 3200, 66);
    ctx.fillStyle = "#4e4e60"; ctx.fillRect(-900, 1368, 3200, 8);
    ctx.fillStyle = "#f5f0d8";
    for (let i = -4; i < 14; i++) ctx.fillRect(i * 220, 1404, 110, 7);
    rickshaw(ctx, t, 0, 1, 190, 100, 1424, "#d8483f", tint);
    rickshaw(ctx, t, 1, -1, 150, 1300, 1396, "#3b7fd1", tint);
    for (const w of getWalkers(ev.scatterT)) renderActor(ctx, w, t, [], tint);
  });
  // sidewalk
  par(ctx, cam, 1, () => {
    ctx.fillStyle = "#d9bd8e"; ctx.fillRect(-900, 1432, 3200, 800);
    ctx.fillStyle = "#c2a373"; ctx.fillRect(-900, 1432, 3200, 12);
    ctx.strokeStyle = "rgba(120,90,50,0.35)"; ctx.lineWidth = 3;
    for (let i = -6; i < 16; i++) { ctx.beginPath(); ctx.moveTo(i * 200, 1444); ctx.lineTo(i * 200 - 90, 2000); ctx.stroke(); }
    // tea stall
    cel(ctx, rectP(680, 1090, 520, 330), "#e9d3a3", "#c7ae7c", { depth: 26, lw: 6 });
    // shelf + jars
    cel(ctx, rectP(710, 1210, 220, 12, 3), "#8a5a34", "#6b4224", { depth: 4, lw: 4 });
    for (let i = 0; i < 4; i++) cel(ctx, rectP(724 + i * 52, 1160, 38, 50, 8), ["#ffd166", "#ef476f", "#06d6a0", "#118ab2"][i], "#00000030", { depth: 6, lw: 3.5 });
    // counter
    cel(ctx, rectP(680, 1330, 520, 90), "#b5763f", "#8a5628", { depth: 16, lw: 6 });
    // kettle + steam
    cel(ctx, ellipseP(1090, 1300, 44, 38), "#c9ced8", "#9aa0b0", { depth: 9, lw: 5 });
    cel(ctx, rectP(1124, 1286, 40, 10, 5), "#c9ced8", "#9aa0b0", { depth: 3, lw: 4 });
    steam(ctx, 1166, 1284, t, 1.1);
    steam(ctx, 1090, 1255, t + 1.3, 0.8);
    tableFan(ctx, 780, 1330, t, 0.75);
    // hanging bulb (swings)
    ctx.save();
    ctx.translate(900, 1090);
    ctx.rotate(Math.sin(t * 1.4) * 0.07);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 70); ctx.stroke();
    cel(ctx, ellipseP(0, 84, 14, 18), "#fff3b0", "#e6d27a", { depth: 5, lw: 4 });
    ctx.restore();
    // awning
    stripedAwning(ctx, 660, 1050, 560, 70, "#d8483f", "#fffaf0", t, 9);
    // hanging stall sign
    ctx.save(); ctx.translate(940, 1128); ctx.rotate(Math.sin(t * 1.7 + 1) * 0.04);
    cel(ctx, rectP(-120, 0, 240, 56, 10), "#2a9d8f", "#1d7469", { depth: 6, lw: 4 });
    txt(ctx, "আড্ডা টি-স্টল", 0, 29, 32, "#fff7e0", "", "center", 0);
    ctx.restore();
    // chair behind Tanvir
    ctx.save(); ctx.translate(-70, 0);
    cel(ctx, rectP(1020, 1250, 22, 130, 8), "#3b7fd1", "#2a5fa0", { depth: 6, lw: 4 });
    cel(ctx, rectP(900, 1370, 140, 20, 8), "#3b7fd1", "#2a5fa0", { depth: 6, lw: 4 });
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(916, 1388); ctx.lineTo(906, 1480); ctx.moveTo(1024, 1388); ctx.lineTo(1034, 1480); ctx.stroke();
    ctx.restore();
    // fallen signboard (test episode): falls with gravity + bounce
    if (isFinite(ev.signFallT)) {
      const lt = t - ev.signFallT;
      const g = 2600;
      let y = -300 + 0.5 * g * Math.max(0, lt) * Math.max(0, lt);
      let rot = 0.12;
      if (y > 1420) {
        const tb = Math.sqrt((2 * (1720)) / g);
        const lb = lt - tb;
        const vy = g * tb * 0.35;
        y = 1420 - Math.max(0, vy * lb - 0.5 * g * lb * lb);
        if (lb > 0.5) y = 1420;
        rot = 0.12 + clamp(lb, 0, 0.5) * 0.2;
      }
      if (lt > 0) {
        ctx.save(); ctx.translate(780, y); ctx.rotate(rot);
        cel(ctx, rectP(-110, -30, 220, 60, 8), "#f4a259", "#c97a32", { depth: 8, lw: 5 });
        txt(ctx, "টি-স্টল", 0, 0, 32, "#fff", "", "center", 0);
        ctx.restore();
      }
    }
  });
  // wet-less dust under walkers is skipped; birds scatter handled below
  pigeons(ctx, t, ev.scatterT, cam);
}

function pigeons(ctx: CanvasRenderingContext2D, t: number, scatterT: number, cam: Cam) {
  par(ctx, cam, 0.7, () => {
    // perched on the wire
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-200, 905); ctx.quadraticCurveTo(540, 960, 1500, 900); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const bx = 420 + i * 70;
      const by = 930 + Math.sin(bx * 0.0035) * 10;
      if (t < scatterT + i * 0.05) {
        const bob = Math.sin(t * 3 + i * 2) * 1.5;
        ctx.fillStyle = "#6f6a86"; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(bx, by - 16 + bob, 16, 12, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(bx + 12, by - 28 + bob, 7, 0, TAU); ctx.fill(); ctx.stroke();
      } else {
        const lt = t - scatterT - i * 0.05;
        const x = bx + lt * (160 + i * 30);
        const y = by - 16 - lt * (190 + i * 20) + 20 * lt * lt;
        bird(ctx, x, y, 1.1, t, i, "#4d4863");
      }
    }
  });
}

export function streetFront(ctx: CanvasRenderingContext2D, t: number, cam: Cam, ev: StreetEv) {
  // table in front of Tanvir's lap
  par(ctx, cam, 1, () => {
    ctx.translate(-70, 0);
    cel(ctx, rectP(560, 1318, 330, 18, 6), "#c9a06a", "#a37d48", { depth: 5, lw: 5 });
    cel(ctx, rectP(580, 1336, 14, 144), "#8a5a34", "#6b4224", { depth: 4, lw: 4 });
    cel(ctx, rectP(856, 1336, 14, 144), "#8a5a34", "#6b4224", { depth: 4, lw: 4 });
    // plate of biryani + steam
    cel(ctx, ellipseP(700, 1312, 70, 14), "#ffffff", "#d3d8e6", { depth: 5, lw: 4 });
    cel(ctx, ellipseP(700, 1296, 52, 22), "#f1c86a", "#c79a38", { depth: 8, lw: 4 });
    steam(ctx, 700, 1286, t, 0.6);
    // glass of water with ripple
    cel(ctx, rectP(790, 1264, 34, 54, 6), "rgba(190,230,255,0.8)", "#9ac6e6", { depth: 5, lw: 4 });
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(807, 1282, 12 + Math.sin(t * 6) * 1.5, 3, 0, 0, TAU); ctx.stroke();
  });
  // foreground: pole + wires scroll fastest, leaf drifts across
  par(ctx, cam, 1.5, () => {
    cel(ctx, rectP(-120, 600, 40, 1400), "#59506a", "#3f384e", { depth: 10, lw: 6 });
    cel(ctx, rectP(-250, 640, 300, 26), "#59506a", "#3f384e", { depth: 6, lw: 5 });
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath(); ctx.moveTo(-250, 650 + k * 4); ctx.quadraticCurveTo(500, 760 + k * 10 + Math.sin(t * 1.1 + k) * 4, 1500, 600 + k * 6); ctx.stroke();
    }
    leafFall(ctx, t, 100, 300, 1900, 7);
  });
  void ev;
}

// =====================================================================================
// SCENE B — Sahara imagination (sun camera-left, hot orange; wind blows +x)
// =====================================================================================
export const DES = { cactusX: 700, base: 1480, h: 1000 };

export function desertBack(ctx: CanvasRenderingContext2D, t: number, cam: Cam) {
  const lt = t - 6.4;
  par(ctx, cam, 0.04, () => {
    bands(ctx, ["#7a1f2a", "#a8282a", "#d8452a", "#ef6a2f", "#ff9a3c", "#ffc15a"], -500, 1000);
    ctx.fillStyle = "#ffc15a"; ctx.fillRect(-900, 1000, 3200, 600);
    sun(ctx, 190, 420, 130, "#fff0a8", "rgba(255,200,90,0.6)", t);
  });
  par(ctx, cam, 0.1, () => {
    // vultures circle, lazy
    for (let i = 0; i < 3; i++) bird(ctx, 700 + Math.cos(t * 0.5 + i * 2) * 240, 380 + Math.sin(t * 0.5 + i * 2) * 60 + i * 50, 1.6, t * 0.25, i, "#2a1020");
  });
  par(ctx, cam, 0.25, () => {
    const p = new Path2D(); p.moveTo(-900, 1200);
    for (let x = -900; x <= 2000; x += 60) p.lineTo(x, 1090 + Math.sin(x * 0.004) * 70 + Math.sin(x * 0.011) * 25);
    p.lineTo(2000, 1300); p.lineTo(-900, 1300); p.closePath();
    cel(ctx, p, "#e08a45", "#b8662c", { depth: 40, lw: 5 });
  });
  par(ctx, cam, 0.55, () => {
    const p = new Path2D(); p.moveTo(-900, 1400);
    for (let x = -900; x <= 2000; x += 60) p.lineTo(x, 1250 + Math.sin(x * 0.006 + 2) * 60 + Math.sin(x * 0.017) * 20);
    p.lineTo(2000, 1500); p.lineTo(-900, 1500); p.closePath();
    cel(ctx, p, "#f0a24f", "#c97a35", { depth: 36, lw: 5 });
    // wind-blown sand streaks
    ctx.strokeStyle = "rgba(255,230,170,0.6)"; ctx.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      const x = ((((i * 190 + t * (260 + hash(i) * 200)) % 2400) + 2400) % 2400) - 500;
      const y = 1290 + hash(i * 4) * 160;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70 + hash(i) * 40, y - 2); ctx.stroke();
    }
  });
  par(ctx, cam, 1, () => {
    ctx.fillStyle = "#f3b25e"; ctx.fillRect(-900, 1450, 3200, 800);
    ctx.fillStyle = "#d98f3c"; ctx.fillRect(-900, 1450, 3200, 10);
    ctx.fillStyle = "rgba(190,120,50,0.45)";
    for (let i = 0; i < 6; i++) ctx.fillRect(-400 + i * 380 + ((t * 5) % 40), 1560 + (i % 3) * 90, 150, 8);
    // tumbleweed rolls with wind, rotating without sliding
    const tx = ((((t * 190) % 2800) + 2800) % 2800) - 500;
    ctx.save(); ctx.translate(tx, 1420 - Math.abs(Math.sin(t * 3)) * 10); ctx.rotate((tx / 46));
    ctx.strokeStyle = "#7a4e2c"; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(0, 0, 30 + (i % 3) * 5, i, i + 4); ctx.stroke(); }
    ctx.restore();
    // chilli heap on the left (grows as chilli rain lands)
    const heap = clamp((lt - 0.6) / 1.4, 0, 1);
    for (let i = 0; i < 34; i++) {
      if (hash(i) > heap) continue;
      const a = hash(i * 3) * TAU;
      const r = hash(i * 7) * 120;
      chilli(ctx, 190 + Math.cos(a) * r * 0.9, 1460 - Math.abs(Math.sin(a)) * r * 0.45, 0.85, a, i % 4 ? "#e1262d" : "#a8141b");
    }
    // cactus
    const paste = clamp((lt - 4.4) / 1.9, 0, 1) * (lt > 4.4 ? 1 : 0);
    const fire = clamp((lt - 6.3) / 1.6, 0, 1);
    cactus(ctx, DES.cactusX, DES.base, DES.h, t, { paste, fire, spike: clamp((lt - 4.4) / 4, 0, 1) });
    // heat shimmer
    ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      for (let x = -100; x < 1300; x += 20) ctx.lineTo(x, 1380 + i * 18 + Math.sin(x * 0.04 + t * 5 + i) * 6);
      ctx.stroke();
    }
    // embers rise (heat) and drift with the wind
    if (fire > 0.05) embers(ctx, t, DES.cactusX, 1100, 520, Math.floor(30 * fire), 900);
    // blender on crate
    const bl = clamp((lt - 1.7) / 0.4, 0, 1) * (1 - clamp((lt - 3.4) / 0.4, 0, 1));
    if (bl > 0) {
      ctx.globalAlpha = bl;
      cel(ctx, rectP(380, 1380, 200, 100, 6), "#a87a45", "#85592c", { depth: 10, lw: 5 });
      void 0;
      ctx.globalAlpha = 1;
    }
  });
  void cloud; void celUnion;
}

export function desertBlender(ctx: CanvasRenderingContext2D, t: number) {
  const lt = t - 6.4;
  const bl = clamp((lt - 1.7) / 0.4, 0, 1) * (1 - clamp((lt - 3.4) / 0.4, 0, 1));
  if (bl <= 0) return;
  const on = lt > 2.2 && lt < 3.3 ? 1 : 0;
  const fill = clamp((lt - 1.9) / 0.7, 0, 1) * 0.6 + (lt > 2.2 ? 0.2 : 0);
  ctx.save();
  ctx.globalAlpha = bl;
  void 0;
  blender(ctx, 480, 1380, t, on, fill);
  ctx.restore();
}
/** falling chilli rain (gravity + bounce) in front of the heap */
export function desertFront(ctx: CanvasRenderingContext2D, t: number, cam: Cam) {
  const lt = t - 6.4;
  par(ctx, cam, 1, () => {
    if (lt > 0 && lt < 2.2) {
      for (let i = 0; i < 40; i++) {
        const t0 = hash(i) * 1.3;
        const lc = lt - t0;
        if (lc < 0) continue;
        const g = 1800;
        const x0 = 40 + hash(i * 5) * 170;
        const fall = 0.5 * g * lc * lc;
        let y = -100 + fall;
        const floorY = 1470 - hash(i * 9) * 20;
        if (y > floorY) {
          const tb = Math.sqrt((2 * (floorY + 100)) / g);
          const lb = lc - tb;
          const vy = g * tb * 0.3;
          y = floorY - Math.max(0, vy * lb - 0.5 * g * lb * lb);
        }
        chilli(ctx, x0, y, 0.8, lc * 5 + i, "#e1262d");
      }
    }
    // bucket of paste sits by the cactus after it is put down
    if (lt > 4.4) bucket(ctx, 400, 1472, clamp(1 - (lt - 4.4) / 2.5, 0.15, 1), t);
  });
  par(ctx, cam, 1.3, () => {
    // dust devil / blowing sand foreground
    ctx.fillStyle = "rgba(255,225,160,0.25)";
    for (let i = 0; i < 6; i++) {
      const x = ((((i * 330 + t * 420) % 2200) + 2200) % 2200) - 400;
      ctx.beginPath(); ctx.ellipse(x, 1700 + i * 40, 160, 10, 0, 0, TAU); ctx.fill();
    }
  });
}

// =====================================================================================
// SCENE C — fire-lit void, close-ups. main light = cactus fire from below
// =====================================================================================
export function voidBack(ctx: CanvasRenderingContext2D, t: number, beat: number) {
  const lt = t - 16.2;
  bands(ctx, ["#14060c", "#2a0a10", "#3d0e12", "#52140f"], -200, 1920, -200, 1400);
  // silhouette cactus behind, burning
  ctx.save();
  ctx.globalAlpha = 0.9;
  const parts = [
    capsuleP(840, 1920, 840, 900, 90, 90), capsuleP(840, 1500, 690, 1500, 55, 55), capsuleP(690, 1500, 690, 1220, 55, 55),
  ];
  celUnion(ctx, parts, "#1d3a2a", "#122a1c", 26, 10);
  ctx.restore();
  for (let i = 0; i < 10; i++) flame(ctx, 120 + i * 100, 1960, 1.4 + hash(i) * 0.9 + beat * 0.2, t, i * 3, 0.35);
  embers(ctx, t, 540, 1900, 1100, 26, 1500);
  // heartbeat vignette pulse
  ctx.fillStyle = `rgba(214,24,15,${0.05 + beat * 0.12})`;
  ctx.fillRect(-100, -100, 1300, 2200);
  void lt;
}

export function antSwarm(ctx: CanvasRenderingContext2D, t: number, t0: number) {
  const n = 46;
  for (let i = 0; i < n; i++) {
    const st = t0 + hash(i * 2.3) * 0.9;
    const u = clamp((t - st) / (2.2 + hash(i) * 0.8), 0, 1.2);
    if (u <= 0) continue;
    const side = i % 3;
    const sx = side === 0 ? -80 : side === 1 ? 1160 : 100 + hash(i * 5) * 880;
    const sy = side === 2 ? 1980 : 1600 + hash(i * 7) * 380;
    const tx = 540 + (hash(i * 3) - 0.5) * 300;
    const ty = 1380 + (hash(i * 11) - 0.5) * 380;
    const e = smooth(Math.min(u, 1));
    const x = lerp(sx, tx, e) + Math.sin(t * 6 + i) * 10 * (1 - e);
    const y = lerp(sy, ty, e) + Math.cos(t * 5 + i) * 8 * (1 - e);
    const ang = Math.atan2(ty - sy, tx - sx);
    ant(ctx, x, y, 0.8 + hash(i) * 0.6, ang, t, i);
  }
}

// =====================================================================================
// SCENE D — restaurant ("হোটেল"). main light = swinging ceiling lamp (from above)
// =====================================================================================
export interface DinerEv { doors: [number, number][] }

const diners: Actor[] = [];
function getDiners(): Actor[] {
  if (!diners.length) {
    [7, 8, 9].forEach((k, i) => {
      const def = extraDef(k);
      diners.push({
        id: "dn" + i, def, seed: 20 + i,
        expr: [{ t: 0, e: i === 1 ? "laugh" : "joy", i: 0.4 }, { t: 33.0, e: "shocked", i: 0.6, ramp: 0.3 }, { t: 34.6, e: "laugh", i: 0.5, ramp: 0.5 }],
        pose: (t) => {
          const chew = Math.sin(t * 9 + i) * 0.5 + 0.5;
          return P({ seat: 78, thL: 1.5, knL: 1.5, thR: 1.5, knR: 1.5, yaw: 0.2, facing: i % 2 ? -1 : 1, scale: 0.8, x: 160 + i * 380, y: 1330,
            shL: 0.5 + 1.2 * (Math.sin(t * 0.8 + i * 2) > 0.5 ? chew : 0), elL: 1.4, handL: "grip", headNod: Math.sin(t * 9 + i) * 1.5, breath: Math.sin(t * 2 + i) });
        },
      });
    });
  }
  return diners;
}

export function dinerBack(ctx: CanvasRenderingContext2D, t: number, cam: Cam, ev: DinerEv, tint?: { col: string; amt: number }) {
  par(ctx, cam, 1, () => {
    // wall + wainscot + floor
    ctx.fillStyle = "#f0d9a8"; ctx.fillRect(-300, -100, 1700, 1500);
    ctx.fillStyle = "#c9a56a"; ctx.fillRect(-300, 1130, 1700, 300);
    ctx.fillStyle = "#a9814c"; ctx.fillRect(-300, 1126, 1700, 10);
    ctx.fillStyle = "#7d5a36"; ctx.fillRect(-300, 1430, 1700, 700);
    ctx.strokeStyle = "rgba(60,35,15,0.35)"; ctx.lineWidth = 4;
    for (let i = -4; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 150, 1430); ctx.lineTo(i * 150 - (i - 4) * 60, 2000); ctx.stroke(); }
    // window with billowing curtain + drifting clouds (window light matches lamp scene mood)
    cel(ctx, rectP(60, 460, 330, 420, 12), "#9fd6f0", "#7fb6d2", { depth: 24, lw: 8 });
    ctx.save(); ctx.beginPath(); ctx.rect(66, 466, 318, 408); ctx.clip();
    for (let i = 0; i < 3; i++) cloud(ctx, ((t * 14 + i * 170) % 520) - 170, 560 + i * 90, 0.9, "#fff", "#d4e6f3");
    ctx.restore();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(225, 466); ctx.lineTo(225, 874); ctx.stroke();
    for (const [cx0, sd] of [[60, 1], [390, -1]] as [number, number][]) {
      const bill = 14 + Math.sin(t * 1.6 + cx0) * 10 + Math.sin(t * 3.1) * 4; // billows with the wind (+x)
      const p = new Path2D();
      p.moveTo(cx0, 440);
      p.lineTo(cx0 + sd * 130, 440);
      p.quadraticCurveTo(cx0 + sd * 120 + bill, 700, cx0 + sd * 100 + bill * 1.4, 900);
      p.lineTo(cx0, 900);
      p.closePath();
      cel(ctx, p, "#e76f51", "#b85238", { depth: 18, lw: 5 });
    }
    // wall clock
    clockFace(ctx, 750, 520, 78, t);
    // TV with moving picture + flicker
    cel(ctx, rectP(880, 560, 280, 180, 12), "#222", "#111", { depth: 6, lw: 6 });
    const cols = ["#1d9bf0", "#f4c430", "#e63946", "#06d6a0"];
    ctx.save(); ctx.beginPath(); ctx.rect(892, 572, 256, 156); ctx.clip();
    ctx.fillStyle = cols[Math.floor(t * 0.8) % 4]; ctx.fillRect(892, 572, 256, 156);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(1020 + Math.sin(t * 3) * 80, 650 + Math.cos(t * 4) * 30, 24, 0, TAU); ctx.fill(); // moving ball
    ctx.restore();
    // kitchen hatch with steam
    cel(ctx, rectP(480, 900, 360, 200, 8), "#3a2a20", "#241810", { depth: 8, lw: 6 });
    steam(ctx, 600, 1000, t, 1.1); steam(ctx, 720, 1010, t + 0.7, 0.9);
    // door at right, swings on hinge with momentum and bell
    let ang = 0;
    for (const [o, c] of ev.doors) {
      if (t < o) continue;
      if (t < c) ang = smooth((t - o) / 0.45) * 1.1;
      else ang = 1.1 * (1 - smooth((t - c) / 0.4)) + Math.sin((t - c) * 18) * 0.05 * Math.exp(-(t - c) * 4) * (t - c < 1.2 ? 1 : 0);
    }
    cel(ctx, rectP(1010, 640, 110, 560, 4), "#ffd9a0", "#e6b878", { depth: 10, lw: 6 }); // light spill when open
    ctx.save();
    ctx.translate(1010, 0);
    ctx.scale(Math.cos(ang), 1);
    cel(ctx, rectP(0, 640, 110, 560, 4), "#8a5a34", "#6b4224", { depth: 12, lw: 6 });
    cel(ctx, rectP(14, 670, 82, 200, 4), "#a8dcf2", "#80bcd8", { depth: 10, lw: 4 });
    ctx.restore();
    ctx.fillStyle = "#f2c230"; ctx.beginPath(); ctx.arc(1030 + (1 - Math.cos(ang)) * 90, 920, 9, 0, TAU); ctx.fill();
    // diners in the back
    for (const d of getDiners()) renderActor(ctx, d, t, [], tint);
    ctx.fillStyle = "rgba(255,225,150,0.13)";
    ctx.beginPath(); ctx.ellipse(560, 1450, 440, 70, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++) {
      cel(ctx, rectP(60 + i * 380, 1380, 240, 16, 6), "#a87a45", "#85592c", { depth: 4, lw: 4 });
      cel(ctx, rectP(160 + i * 380, 1396, 14, 40), "#6b4224", "#4a2c16", { depth: 3, lw: 3 });
    }
    // ceiling fan spins continuously, wobbles slightly
    ceilingFan(ctx, 280, 150, t, 1, 0);
    ceilingFan(ctx, 820, 150, t, 1, 1.7);
  });
}

export function dinerLamp(ctx: CanvasRenderingContext2D, t: number) {
  // swinging hanging lamp = the scene's main light
  ctx.save();
  ctx.translate(560, -20);
  const a = Math.sin(t * 1.6) * 0.045 + Math.sin(t * 2.7) * 0.01;
  ctx.rotate(a);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 300); ctx.stroke();
  cel(ctx, polyP([[-70, 360], [70, 360], [30, 300], [-30, 300]]), "#e8b04a", "#b88428", { depth: 10, lw: 6 });
  const flick = 0.9 + 0.1 * Math.sin(t * 31) * Math.sin(t * 7);
  cel(ctx, ellipseP(0, 366, 22, 14), `rgba(255,243,176,${flick})`, null, { noShade: true, lw: 4 });
  ctx.restore();
}

export function dinerTable(ctx: CanvasRenderingContext2D, t: number, billX: number, billY: number, showBill: boolean, wallet: number) {
  // table front panel hides Tanvir's legs; objects sit ON top
  cel(ctx, rectP(400, 1430, 660, 24, 8), "#c9a06a", "#a37d48", { depth: 6, lw: 6 });
  cel(ctx, rectP(420, 1454, 620, 170, 6), "#e8e0cc", "#c7bda3", { depth: 14, lw: 6 });
  // plates
  for (const px of [520, 900]) {
    cel(ctx, ellipseP(px, 1424, 74, 14), "#ffffff", "#d3d8e6", { depth: 5, lw: 4 });
    ctx.fillStyle = "#f6e7b6"; ctx.beginPath(); ctx.ellipse(px, 1420, 40, 8, 0, 0, TAU); ctx.fill();
  }
  cel(ctx, rectP(700, 1366, 34, 62, 6), "rgba(190,230,255,0.85)", "#9ac6e6", { depth: 5, lw: 4 });
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(717, 1386, 12 + Math.sin(t * 7) * 1.5, 3, 0, 0, TAU); ctx.stroke();
  if (showBill) {
    ctx.save();
    ctx.translate(billX, billY);
    ctx.rotate(-0.06);
    cel(ctx, rectP(-40, -62, 80, 66, 4), "#fffdf2", "#d9d2b8", { depth: 6, lw: 4 });
    ctx.strokeStyle = "#8a8472"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-28, -46 + i * 12); ctx.lineTo(28 - (i % 2) * 12, -46 + i * 12); ctx.stroke(); }
    txt(ctx, "৳৮৫০০", 0, -14, 20, "#d6180f", "", "center", 0);
    ctx.restore();
  }
  if (wallet > 0) {
    // empty wallet with a moth fluttering out
    ctx.save(); ctx.translate(820, 1410);
    cel(ctx, rectP(-34, -22, 68, 26, 5), "#5a3a22", "#3b2414", { depth: 5, lw: 4 });
    ctx.restore();
    const w = (t * 3) % 1;
    ctx.fillStyle = "#e8e0cc"; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    const mx = 820 + Math.sin(t * 5) * 40 + wallet * 30 * w, my = 1390 - w * 140 - Math.abs(Math.sin(t * 20)) * 6;
    ctx.beginPath(); ctx.ellipse(mx - 8, my, 9, 5 + Math.abs(Math.sin(t * 24)) * 5, -0.4, 0, TAU); ctx.ellipse(mx + 8, my, 9, 5 + Math.abs(Math.sin(t * 24)) * 5, 0.4, 0, TAU); ctx.fill(); ctx.stroke();
  }
}

export function dinerChairs(ctx: CanvasRenderingContext2D) {
  for (const [x, f] of [[230, -1], [870, 1]] as [number, number][]) {
    cel(ctx, rectP(x + f * 52, 1240, 22, 160, 8), "#8a5a34", "#6b4224", { depth: 6, lw: 4 });
    cel(ctx, rectP(x - 70, 1388, 140, 22, 8), "#8a5a34", "#6b4224", { depth: 6, lw: 4 });
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 54, 1408); ctx.lineTo(x - 62, 1600); ctx.moveTo(x + 54, 1408); ctx.lineTo(x + 62, 1600); ctx.stroke();
  }
}

