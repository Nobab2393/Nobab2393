import { Ctx, V2, INK, clamp, lerp, smooth, seg, hash, frac, shade, cel, ell, rr, flat, damped, limb, ik } from "./util";
import { walkPose, idlePose, Pose, Gesture } from "./character";
import { drawGoatFront, drawQuad } from "./goat";
import {
  Env, W, H, GEST, actor, extra, txt, haatBack, haatFront, dustMotes, steam, phoneProp, cupProp, ceilingFan, wallClock, bulb, grade, gust, skyBands, birds, tree, FONT,
} from "./world";
import { camera, D_MOTI, IFAT_FACE, MOTI_FACE, LIGHT_HAAT, LIGHT_OFFICE, LIGHT_STUDIO, LIGHT_DARK, goatAt, tint } from "./cast";
import { audio } from "./audio";
import { bubble, phoneBack, crowdRow, officeRoom, toBn } from "./shotsA";

const flashes = [48.6, 49.05, 49.35, 50.2, 54.85, 55.1, 55.3, 55.62, 55.85];

/* ═════════ S11 TV STUDIO 48 – 56 ═════════ */
export function shotStudio(e: Env) {
  const { c, g, t } = e;
  c.save();
  const flashK = flashes.reduce((m, f) => (g > f && g < f + 0.22 ? Math.max(m, 1 - (g - f) / 0.22) : m), 0);
  camera(c, 1 + 0.07 * smooth(t / 8), 540, 1000, 0, 0, flashK * 3 + (g > 53 && g < 54.7 ? 1 : 0), g);
  // backdrop
  skyBands(c, 0, 1400, ["#162456", "#1a2c66", "#1f3578", "#243f8a", "#2a4a9c"]);
  c.fillStyle = "rgba(255,255,255,0.06)";
  for (let i = 0; i < 12; i++) {
    c.save();
    c.translate(i * 100 + 40, 0);
    c.transform(1, 0, -0.3, 1, 0, 0);
    c.fillRect(0, 0, 40, 1400);
    c.restore();
  }
  txt(c, "সংবাদ লাইভ", 540, 330, 120, "#ffd23f", { sw: 16 });
  txt(c, "● LIVE", 160, 120, 56, "#ff3b3b", { sw: 10 });
  // spotlights sweeping
  for (let i = 0; i < 2; i++) {
    const a = Math.sin(g * 0.8 + i * 2) * 0.25;
    c.save();
    c.translate(220 + i * 640, -20);
    c.rotate(a);
    c.fillStyle = "rgba(255,248,200,0.10)";
    c.beginPath();
    c.moveTo(-30, 0);
    c.lineTo(30, 0);
    c.lineTo(190, 1500);
    c.lineTo(-190, 1500);
    c.fill();
    c.restore();
  }
  // floor
  c.fillStyle = "#2b2f45";
  c.fillRect(0, 1400, W, 600);
  c.fillStyle = "rgba(255,255,255,0.08)";
  c.fillRect(0, 1400, W, 12);
  // Motiur at the podium
  const gest = (tt: number): Gesture => {
    if (tt < 51.9) return { hL: [-12, -44], hR: [12, -44], gL: "fist", gR: "fist" };
    if (tt < 54.9) return { ...GEST.stop(tt), hR: [27 + smooth((tt - 51.9) / 0.5) * 2, -86 + Math.sin(tt * 3) * 0.5], lean: -1 };
    const k = smooth((tt - 54.9) / 1.0);
    return { hR: [lerp(28, 15, k), lerp(-86, -42, k)], gR: "flat" };
  };
  const r = actor(e, { look: "motiur", x: 540, y: 1820, dir: -1, s: 8.4, face: MOTI_FACE, gesture: gest, speak: D_MOTI, lookX: g > 52.4 && g < 54.8 ? 0.15 : 0 });
  flat(c, (cc) => rr(cc, 120, 1460, 840, 500, 18), "#1c2142", 8);
  c.fillStyle = "#ffd23f";
  c.fillRect(120, 1480, 840, 12);
  txt(c, "সংবাদ সম্মেলন", 540, 1600, 58, "#fff", { sw: 0 });
  // fly: buzz around then lands on a mic foam and stops
  if (g > 50.2 && g < 52.6) {
    const k = (g - 50.2) / 1.0;
    let fx: number, fy: number;
    if (k < 1) {
      fx = r.head[0] + Math.cos(g * 26) * (140 - 90 * k) + Math.sin(g * 11) * 20;
      fy = r.head[1] - 40 + Math.sin(g * 31) * (90 - 50 * k);
    } else {
      fx = 330;
      fy = 1180;
    }
    c.fillStyle = INK;
    c.beginPath();
    c.arc(fx, fy, 7, 0, 7);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.8)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(fx, fy);
    c.lineTo(fx - 12, fy - 10 - (k < 1 ? Math.sin(g * 140) * 4 : 0));
    c.moveTo(fx, fy);
    c.lineTo(fx + 12, fy - 10 + (k < 1 ? Math.sin(g * 140) * 4 : 0));
    c.stroke();
  }
  // mic forest creeping toward the nose (foreground, fastest)
  const creep = smooth((g - 48.3) / 1.2) * (1 - 0.72 * smooth((g - 51.5) / 0.6));
  const tips: [number, number, number][] = [[-1, 0, 0.9], [1, 0, 0.9], [-0.55, 1, 1], [0.55, 1, 1], [-0.25, 2, 1.1], [0.2, 2, 1.1]];
  tips.forEach(([k, row, sc], i) => {
    const hx = r.head[0];
    const hy = r.head[1] + 105;
    const tx = lerp(540 + k * 520, hx + k * 130, creep) + Math.sin(g * 2 + i) * 6;
    const ty = lerp(1250 + row * 80, hy + row * 14, creep) + Math.cos(g * 2.4 + i) * 5;
    const bx = 540 + k * 700;
    c.save();
    limb(c, [bx, 2000], [tx, ty + 60], 30, "#26242e", null, [-1, -1], 5);
    c.restore();
    flat(c, (cc) => cc.arc(tx, ty, 36 * sc, 0, 7), i % 2 ? "#2d2a36" : "#3a3544", 6);
    c.fillStyle = ["#e53935", "#2f7fd0", "#2f9a6a", "#f2b33d", "#d9486b", "#8e5bd0"][i];
    c.fillRect(tx - 28, ty + 36 * sc, 56, 30);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.strokeRect(tx - 28, ty + 36 * sc, 56, 30);
  });
  if (flashK > 0) tint(c, "#ffffff", 0.75 * flashK);
  // breaking-news ticker
  if (g > 54.9) {
    const k = smooth((g - 54.9) / 0.35);
    c.save();
    c.translate(0, (1 - k) * 300);
    c.fillStyle = "#c81e2a";
    c.fillRect(0, 1700, W, 110);
    c.fillStyle = "#fff";
    c.fillRect(0, 1700, 300, 110);
    txt(c, "ব্রেকিং", 150, 1780, 62, "#c81e2a", { sw: 0 });
    txt(c, "নাট্যরূপায়িত দৃশ্য · অভিযোগ তদন্তাধীন", 330 - ((g * 80) % 100), 1778, 46, "#fff", { align: "left", sw: 0 });
    c.restore();
  }
  grade(c, "#cdd8ff", 0.1);
  c.restore();
}

/* ═════════ S12 NATION FREEZES (3 panels) 56 – 60.3 ═════════ */
export function shotCollage(e: Env) {
  const { c, g } = e;
  const PH = 640;
  const starts = [56.0, 56.65, 57.3];
  for (let p = 0; p < 3; p++) {
    const k = g - starts[p];
    c.save();
    c.beginPath();
    c.rect(0, p * PH, W, PH);
    c.clip();
    c.translate(0, p * PH);
    if (k < 0) {
      c.fillStyle = "#101020";
      c.fillRect(0, 0, W, PH);
    } else {
      const pop = k < 0.25 ? 1.12 - 0.12 * (k / 0.25) : 1;
      c.translate(W / 2, PH / 2);
      c.scale(pop, pop);
      c.translate(-W / 2, -PH / 2);
      const fz = [56.95, 57.55, 99999][p];
      const e2: Env = { ...e, g: Math.min(g, fz), t: Math.min(g, fz) };
      panel(e2, p, g);
      // freeze-frame shock burst + hold tint
      if (k < 0.3) {
        c.globalAlpha = 1 - k / 0.3;
        c.strokeStyle = "#fff";
        c.lineWidth = 8;
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          c.beginPath();
          c.moveTo(W / 2 + Math.cos(a) * 300, PH / 2 + Math.sin(a) * 200);
          c.lineTo(W / 2 + Math.cos(a) * 700, PH / 2 + Math.sin(a) * 450);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (g > fz && p < 2) {
        c.fillStyle = "rgba(120,160,255,0.12)";
        c.fillRect(0, 0, W, PH);
      }
    }
    c.restore();
    c.fillStyle = INK;
    c.fillRect(0, p * PH + PH - 5, W, 10);
  }
}
function panel(e: Env, p: number, realG: number) {
  const { c, g } = e;
  const gy = 590;
  const s = 4.6;
  const PH = 640;
  if (p === 0) {
    skyBands(c, 0, 400, ["#e0533c", "#e0533c", "#fff3d8", "#fff3d8", "#e0533c"]);
    c.fillStyle = "#e9cf9a";
    c.fillRect(0, 150, W, 500);
    c.fillStyle = "#d9bb80";
    c.fillRect(0, 480, W, 200);
    const r = actor(e, { look: "kaku", x: 400, y: gy, dir: 1, s, face: [[0, "shock", 1, 0.15]], gesture: { hR: [19, -78], gR: "grip", hL: [-14, -66], gL: "open" }, lookX: 0 });
    cupProp(c, r.hR[0] + 10, r.hR[1] + 24, 1.1);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = "#b86b2e";
      c.beginPath();
      c.arc(r.hR[0] + 10 + (i - 1.5) * 18, r.hR[1] - 40 - (i % 2) * 24, 8, 0, 7);
      c.fill();
    }
    actor(e, { look: "chacha", x: 800, y: gy, dir: -1, s, face: [[0, "shock", 1, 0.15]], gesture: GEST.mouth });
    flat(c, (cc) => rr(cc, -20, 470, W + 40, 220, 8), "#a8683a", 7);
    txt(c, "চায়ের কাপ… মাঝপথে", 540, 70, 54, "#fff", { sw: 12 });
  } else if (p === 1) {
    c.fillStyle = "#4d8fd6";
    c.fillRect(0, 0, W, PH);
    c.fillStyle = "#e8e2d2";
    c.fillRect(0, 0, W, 90);
    c.fillStyle = "#3b4a63";
    c.fillRect(0, 520, W, 140);
    [140, 360, 580, 800, 980].forEach((x, i) => {
      actor(e, { look: i % 2 ? "colleague" : "passenger", x, y: gy, dir: i % 2 ? 1 : -1, s: 4.5, face: [[0, i === 2 ? "shock" : "calc", 1, 0.15]], gesture: GEST.phoneUp, lookX: 0.3 });
    });
    txt(c, "সবাই ফোনে ঝুঁকে", 540, 70, 54, "#fff", { sw: 12 });
  } else {
    c.fillStyle = "#e8d29a";
    c.fillRect(0, 0, W, PH);
    c.fillStyle = "#c9a96a";
    c.fillRect(0, 500, W, 140);
    // TV on the right with goat
    flat(c, (cc) => rr(cc, 560, 90, 440, 330, 26), "#2a2a36", 8);
    c.save();
    c.beginPath();
    rr(c, 580, 110, 400, 290, 12);
    c.clip();
    c.fillStyle = "#8fd3ff";
    c.fillRect(580, 110, 400, 150);
    c.fillStyle = "#d7b27a";
    c.fillRect(580, 260, 400, 150);
    const tk = realG - 58.4;
    const turn = tk > 0 ? smooth(tk / 0.9) : 0;
    drawGoatFront(c, { x: 780, y: 450, s: 3.9, g: realG, light: LIGHT_HAAT, eye: 0.5 + turn * 0.5, shock: turn * 0.7, chew: realG < 58.4 ? 1 : 0, turn: 0, tag: true, castLen: 0 });
    c.restore();
    flat(c, (cc) => rr(cc, 640, 420, 280, 30, 8), "#2a2a36", 6);
    // dadi + paan falling under real gravity (continues after the freeze)
    const dk = realG - 58.0;
    const r = actor({ ...e, g: realG }, { look: "dadi", x: 300, y: gy, dir: -1, s, face: [[0, "neutral"], [57.3, "shock", 1, 0.2]], gesture: dk < 0 ? { hR: [20, -66], gR: "grip" } : { hR: [20, -66 - Math.min(dk, 0.3) * 20], gR: "open" } });
    if (dk >= 0) {
      const gv = 2600;
      let y = r.hR[1] + 0.5 * gv * dk * dk;
      const floor = gy - 14;
      let yy = y;
      if (y > floor) {
        const t1 = Math.sqrt((2 * (floor - r.hR[1])) / gv);
        const kk = dk - t1;
        const v0 = gv * t1 * 0.35;
        yy = floor - Math.max(0, v0 * kk - 0.5 * gv * kk * kk);
        if (kk > 0.5) yy = floor;
        if (Math.abs(kk) < 0.03) audio.sfx("pop", 0.2);
      }
      c.save();
      c.translate(r.hR[0] + 10 + dk * 20, yy);
      c.rotate(dk * 6);
      flat(c, (cc) => {
        cc.moveTo(-14, 10);
        cc.lineTo(14, 10);
        cc.lineTo(0, -16);
        cc.closePath();
      }, "#4fa35a", 4);
      c.restore();
    } else {
      flat(c, (cc) => cc.arc(r.hR[0] + 10, r.hR[1] - 10, 12, 0, 7), "#4fa35a", 4);
    }
    txt(c, "দাদির পান পড়ে গেল", 540, 590, 50, "#fff", { sw: 12 });
  }
  void g;
}

/* ═════════ S13 ALBUM 60.3 – 65 ═════════ */
export function shotAlbum(e: Env) {
  const { c, g, t } = e;
  c.save();
  const zoom = 1 + 0.9 * smooth(seg(g, 63.0, 64.6));
  camera(c, zoom, lerp(540, 700, smooth(seg(g, 63.0, 64.6))), lerp(960, 1010, smooth(seg(g, 63.0, 64.6))));
  c.fillStyle = "#4a2f1f";
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = i % 2 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.04)";
    c.fillRect(0, i * 140, W, 70);
  }
  // album book
  flat(c, (cc) => rr(cc, 40, 380, 1000, 1160, 26), "#7a1f2e", 10);
  flat(c, (cc) => rr(cc, 70, 410, 940, 1100, 18), "#f6ecd2", 6);
  c.beginPath();
  c.moveTo(540, 410);
  c.lineTo(540, 1510);
  c.lineWidth = 8;
  c.strokeStyle = "#cdbb90";
  c.stroke();
  const photo = (x: number, y: number, w: number, h: number, kind: number) => {
    flat(c, (cc) => rr(cc, x - 14, y - 14, w + 28, h + 28, 6), "#fffaf0", 5);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = "#cfe9ff";
    c.fillRect(x, y, w, h * 0.6);
    c.fillStyle = "#b5d39a";
    c.fillRect(x, y + h * 0.6, w, h * 0.4);
    c.translate(x, y);
    const e2: Env = { ...e, c };
    if (kind === 0) {
      actor(e2, { look: "motiur", x: w * 0.36, y: h - 20, dir: 1, s: 3.2, face: [[0, "joy", 0.8]], noShadow: true, steps: false });
      const r = actor(e2, { look: "ifat", x: w * 0.7, y: h - 20, dir: -1, s: 2.1, face: [[0, "joy", 1]], sg: -1, gesture: { hR: [17, -52], gR: "grip" }, noShadow: true, steps: false });
      drawQuad(c, { x: r.hR[0] - 6, y: r.hR[1] + 20, s: 0.9, g, dir: -1, kind: "goat", mode: "stand", seed: 3, light: LIGHT_HAAT, body: "#f7f0e0", castLen: 0 });
    } else {
      actor(e2, { look: "dadi", x: w * 0.3, y: h - 20, dir: 1, s: 3, face: [[0, "joy", 0.8]], noShadow: true, steps: false });
      actor(e2, { look: "ifat", x: w * 0.7, y: h - 20, dir: -1, s: 2.2, face: [[0, "grin", 1]], sg: -1, noShadow: true, steps: false });
    }
    c.fillStyle = "rgba(160,110,50,0.38)";
    c.fillRect(0, 0, w, h);
    c.restore();
  };
  // left page photos
  photo(130, 520, 340, 340, 1);
  photo(130, 980, 340, 340, 1);
  // right page flips at 61.4
  const fl = seg(g, 61.3, 62.2);
  const flipAng = fl * Math.PI;
  if (fl < 1) {
    // underlying right page (next) already visible
    photo(610, 640, 340, 440, 0);
    // flipping page
    c.save();
    c.translate(540, 0);
    c.scale(Math.cos(flipAng), 1);
    c.fillStyle = fl < 0.5 ? "#f1e5c4" : "#f6ecd2";
    c.fillRect(0, 410, 470, 1100);
    c.strokeStyle = "#cdbb90";
    c.lineWidth = 4;
    c.strokeRect(0, 410, 470, 1100);
    if (fl < 0.5) photo(90, 640, 300, 440, 1);
    c.restore();
  } else {
    photo(610, 640, 340, 440, 0);
  }
  // paper corner hand
  const hk = smooth(seg(g, 60.6, 61.3)) * (1 - smooth(seg(g, 62.1, 62.7)));
  if (hk > 0.01) {
    const hx = lerp(1180, 970, hk);
    const hy = lerp(1100, 1260 - fl * 200, hk);
    const a = ik(1300, 1700, hx, hy, 640, 640, 1);
    limb(c, [1300, 1700], a.j, 84, "#f2f0e8", null, [-1, -1], 6);
    limb(c, a.j, a.e, 74, "#f2f0e8", null, [-1, -1], 6);
    flat(c, (cc) => ell(cc, hx, hy, 44, 38), "#d9966a", 6);
  }
  // reveal: sparkle + loupe on the toy goat in the photo
  if (g > 63.3) {
    const k = smooth(seg(g, 63.3, 63.9));
    const gx = 520 + 170 - 15;
    c.save();
    c.translate(gx + 150, 870);
    c.scale(k, k);
    c.strokeStyle = "#ff3b3b";
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, 0, 70 + Math.sin(g * 8) * 3, 0, 7);
    c.stroke();
    c.restore();
    txt(c, "খেলনা ছাগল!", 540, 1640, 64, "#ffe66a", { sw: 14 });
  }
  c.restore();
  void t;
  grade(c, "#ffe9bf", 0.12);
}

/* ═════════ S14 IFAT AT TV 65 – 71 ═════════ */
export function shotIfatTV(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1 + 0.12 * smooth(seg(g, 66, 70.5)), 560, lerp(1000, 1180, smooth(seg(g, 66, 70.5))));
  c.fillStyle = "#cdb58a";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#a98b5e";
  c.fillRect(0, 1450, W, 500);
  c.fillStyle = "#b99c6c";
  c.fillRect(0, 1440, W, 16);
  ceilingFan(e, 800, 100, 0.8, 0.45);
  // TV with frozen anchor + ticker
  flat(c, (cc) => rr(cc, 60, 220, 520, 400, 30), "#26262e", 9);
  c.save();
  c.beginPath();
  rr(c, 84, 244, 472, 352, 14);
  c.clip();
  c.fillStyle = "#1f3578";
  c.fillRect(84, 244, 472, 352);
  const fz: Env = { ...e, g: 54.2 };
  c.save();
  c.translate(320, 580);
  c.scale(0.5, 0.5);
  actor({ ...fz, c }, { look: "motiur", x: 0, y: 0, dir: -1, s: 5.6, face: [[0, "angry", 0.65]], gesture: GEST.stop, noShadow: true, steps: false });
  c.restore();
  c.fillStyle = "#c81e2a";
  c.fillRect(84, 520, 472, 76);
  txt(c, "ব্রেকিং নিউজ", 320, 572, 42, "#fff", { sw: 0 });
  c.restore();
  flat(c, (cc) => rr(cc, 300, 620, 40, 120, 6), "#26262e", 6);
  flat(c, (cc) => rr(cc, 160, 740, 320, 40, 8), "#26262e", 6);
  // shelf with the toy goat
  flat(c, (cc) => rr(cc, 640, 520, 380, 26, 6), "#8a5a33", 6);
  drawQuad(c, { x: 840, y: 520, s: 1.7, g, dir: -1, kind: "goat", mode: "stand", seed: 9, light: LIGHT_HAAT, body: "#f3ecda", castLen: 0 });
  // Ifat seated, mouth closed, face arc stunned → sad → crying
  const gest = (tt: number): Gesture => {
    if (tt < 66.2) return { hL: [-8, -40], hR: [8, -40], gL: "open", gR: "open" };
    if (tt < 69.0) return GEST.heart(tt);
    return GEST.cover();
  };
  const r = actor(e, { look: "ifat", x: 620, y: 1780, dir: -1, s: 8.0, face: IFAT_FACE, gesture: gest, seat: 24, sg: -1, lookX: -0.6 });
  void r;
  // cool TV flicker on his face and body
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.restore();
  tint(c, "#8fb8ff", 0.05 + 0.04 * Math.sin(g * 17) * Math.sin(g * 5));
  grade(c, "#b8c8f0", 0.2);
  void t;
  c.restore();
}

/* ═════════ S15 NAMEPLATE COMES DOWN 71 – 75 ═════════ */
export function shotPlate(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1.02, 540, 1000, 0, 0, g > 74.4 && g < 74.6 ? 4 : 0, g);
  c.fillStyle = "#d8cdb0";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#c9bd9a";
  for (let i = 0; i < 7; i++) c.fillRect(i * 170, 0, 6, H);
  // door
  flat(c, (cc) => rr(cc, 190, 260, 700, 1500, 6), "#7b4a2b", 10);
  flat(c, (cc) => rr(cc, 250, 340, 580, 420, 10), "#8e5a38", 5);
  flat(c, (cc) => rr(cc, 250, 1000, 580, 640, 10), "#8e5a38", 5);
  flat(c, (cc) => cc.arc(800, 1150, 24, 0, 7), "#e8c34a", 5);
  // ghost rectangle after removal
  const removed = g > 74.5;
  const px = 540;
  const py = 880;
  const pw = 540;
  const ph = 170;
  const sc: V2[] = [[-pw / 2 + 28, -ph / 2 + 24], [pw / 2 - 28, -ph / 2 + 24], [-pw / 2 + 28, ph / 2 - 24], [pw / 2 - 28, ph / 2 - 24]];
  const times = [71.3, 72.1, 72.9];
  if (removed) {
    c.fillStyle = "#946040";
    c.fillRect(px - pw / 2, py - ph / 2, pw, ph);
    c.fillStyle = INK;
    sc.forEach((s2) => {
      c.beginPath();
      c.arc(px + s2[0], py + s2[1], 6, 0, 7);
      c.fill();
    });
  }
  // plate: after 3 screws out hangs on screw #2 (top-right) and swings (pendulum), then is taken
  if (!removed) {
    const loose = g > 73.7;
    c.save();
    if (loose) {
      const pivot = sc[1];
      c.translate(px + pivot[0], py + pivot[1]);
      c.rotate(damped(g - 73.7, 7.5, 1.0) * 0.6 + (g < 73.9 ? smooth((g - 73.7) / 0.2) * 0.12 : 0));
      c.translate(-pivot[0], -pivot[1]);
      c.translate(-px, -py);
    } else {
      c.translate(0, 0);
    }
    c.save();
    if (!loose) c.translate(0, 0);
    c.translate(loose ? px : 0, loose ? py : 0);
    c.translate(loose ? -px : 0, loose ? -py : 0);
    flat(c, (cc) => rr(cc, px - pw / 2, py - ph / 2, pw, ph, 12), "#f6d86a", 8);
    txt(c, "বড় কর্মকর্তা", px, py - 6, 60, "#241a2e", { sw: 0 });
    txt(c, "রাজস্ব বিভাগ", px, py + 50, 40, "#241a2e", { sw: 0 });
    sc.forEach((s2, i) => {
      const t0 = times[i];
      if (i < 3 && g > t0 + 0.55) return;
      const k = i < 3 ? seg(g, t0, t0 + 0.55) : 0;
      c.save();
      c.translate(px + s2[0], py + s2[1] + 0);
      c.scale(1 + k * 0.5, 1 + k * 0.5);
      c.rotate(k * 14);
      flat(c, (cc) => cc.arc(0, 0, 14, 0, 7), "#aab0bb", 4);
      c.beginPath();
      c.moveTo(-9, 0);
      c.lineTo(9, 0);
      c.lineWidth = 3;
      c.strokeStyle = INK;
      c.stroke();
      c.restore();
    });
    c.restore();
    c.restore();
  }
  // screws falling to floor with gravity + bounce
  times.forEach((t0, i) => {
    const k = g - (t0 + 0.55);
    if (k < 0) return;
    const gy = 1770;
    const x = px + sc[i][0] + (i - 1) * 40 + k * 60;
    const gv = 3200;
    const y0 = py + sc[i][1];
    const t1 = Math.sqrt((2 * (gy - y0)) / gv);
    let y = y0 + 0.5 * gv * k * k;
    if (k > t1) {
      const kk = k - t1;
      y = gy - Math.max(0, gv * t1 * 0.4 * kk - 0.5 * gv * kk * kk);
      if (Math.abs(k - t1) < 0.02) audio.sfx("clink", 0.3);
    }
    c.save();
    c.translate(x, Math.min(y, gy));
    c.rotate(k * 12);
    flat(c, (cc) => cc.arc(0, 0, 12, 0, 7), "#aab0bb", 4);
    c.restore();
  });
  // arm with screwdriver (insert shot)
  const target = (): V2 => {
    if (g < 72.0) return [px + sc[0][0], py + sc[0][1]];
    if (g < 72.8) return [px + sc[2][0], py + sc[2][1]];
    if (g < 73.6) return [px + sc[3][0], py + sc[3][1]];
    if (g < 74.5) return [px + 120, py + 40];
    return [px + 20, py - 40 + (g - 74.5) * 600];
  };
  const tg = target();
  const wob = g < 73.7 ? Math.sin(g * 30) * 5 : 0;
  const a = ik(-120, 1500, tg[0] - 30 + wob * 0.3, tg[1] + 40, 760, 760, 1);
  const sl = "#8b9bb0";
  limb(c, [-120, 1500], a.j, 120, sl, shade(sl, 0.8), LIGHT_OFFICE, 7);
  limb(c, a.j, a.e, 104, sl, shade(sl, 0.8), LIGHT_OFFICE, 7);
  flat(c, (cc) => ell(cc, a.e[0] + 10, a.e[1], 56, 46), "#d9966a", 7);
  limb(c, [a.e[0] + 20, a.e[1]], [tg[0] + 6, tg[1] + 2], 16, "#e8b52c", null, LIGHT_OFFICE, 4);
  // Motiur looks on, defeated
  actor(e, { look: "motiur", x: 930, y: 1840, dir: -1, s: 7.4, face: MOTI_FACE, lookX: -0.9, gesture: { hL: [-12, -42], hR: [12, -42] } });
  void t;
  grade(c, "#d8e4ff", 0.14);
  c.restore();
}

/* ═════════ S16 CORRIDOR + LIFT 75 – 81 ═════════ */
export function shotCorridor(e: Env) {
  const { c, g, t } = e;
  const v = 200;
  const walking = g < 80.15;
  const xm = walking ? 200 + v * t : 200 + v * 5.15 + (g - 80.15) * 40 * (g < 80.7 ? 1 : 0);
  const liftX = 1500;
  const camX = clamp(xm - 380, 0, liftX - 540);
  c.save();
  camera(c, 1, 540, 1000);
  // far wall (0.55)
  c.fillStyle = "#e6dcc2";
  c.fillRect(0, 0, W, H);
  const bg = camX * 0.55;
  for (let i = -1; i < 4; i++) {
    const x = i * 520 - (bg % 520);
    flat(c, (cc) => rr(cc, x + 40, 620, 380, 900, 6), "#b88458", 6);
    flat(c, (cc) => rr(cc, x + 80, 700, 300, 260, 6), "#e0f0f8", 5);
    flat(c, (cc) => rr(cc, x + 450, 760, 60, 90, 4), "#f6f1e4", 4);
  }
  c.fillStyle = "#c2b394";
  c.fillRect(0, 1480, W, 440);
  c.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 3; i++) c.fillRect(0, 1520 + i * 120, W, 12);
  // action layer (1.0)
  c.save();
  c.translate(-camX, 0);
  // colleagues looking away as he passes
  const col = (x: number, n: number, mode: "away" | "wave") => {
    const dxm = xm - x;
    const away = clamp(1 - Math.abs(dxm) / 400);
    actor(e, { look: "colleague", x, y: 1700, dir: n % 2 ? 1 : -1, s: 6.2, face: [[0, mode === "wave" ? "joy" : "worry", 0.6]], gesture: mode === "wave" ? GEST.wave : GEST.cross, lookX: mode === "wave" ? -0.7 : (dxm > 0 ? -1 : 1) * 0.9 * (0.4 + away), noShadow: false, steps: false });
  };
  // door frames
  for (const dx of [650, 1050]) {
    flat(c, (cc) => rr(cc, dx - 130, 560, 260, 1000, 4), "#7b4a2b", 7);
  }
  col(700, 1, "away");
  col(1050, 2, "away");
  // lift
  const open = g < 80.55 ? 1 : 1 - smooth((g - 80.55) / 0.45);
  flat(c, (cc) => rr(cc, liftX - 190, 540, 380, 1020, 6), "#9aa4b4", 8);
  flat(c, (cc) => rr(cc, liftX - 150, 600, 300, 940, 4), "#3c4658", 5);
  c.fillStyle = "#cfd6e0";
  c.fillRect(liftX - 150, 600, 300, 940);
  c.fillStyle = "#aeb8c8";
  c.fillRect(liftX - 150, 1400, 300, 140);
  txt(c, "▲", liftX, 520, 48, "#ffd23f", { sw: 8 });
  col(liftX - 270, 3, "wave");
  // Motiur
  const pose = (tt: number): Pose => {
    if (tt < 80.15) return walkPose(tt, { x: 200 + v * (tt - 75), y: 1700, dir: 1, s: 7.2, v, t0: 75, stride: 9.5, lift: 3.5, slump: 1, carry: true, bounce: 1.2 });
    const px = 200 + v * 5.15 + Math.min(g - 80.15, 0.55) * 40;
    return idlePose(tt, { x: px, y: 1700, dir: 1, s: 7.2, seed: 11 });
  };
  const gest = (tt: number): Gesture => ({ ...GEST.carry(tt), crouch: 1.5 });
  const r = actor(e, { look: "motiur", x: xm, y: 1700, dir: 1, s: 7.2, face: MOTI_FACE, motion: pose, gesture: gest, lookX: g > 80.1 ? -0.7 : 0.1 });
  // box with cactus (droops), mug, pen holder; shaking under weight
  const mid: V2 = [(r.hL[0] + r.hR[0]) / 2 + camX, (r.hL[1] + r.hR[1]) / 2];
  const bounce = Math.sin(t * 9.5) * 2;
  c.save();
  c.translate(mid[0] + 20, mid[1] - 40 + bounce);
  flat(c, (cc) => rr(cc, -150, 0, 300, 200, 6), "#c99a5b", 7);
  c.fillStyle = shade("#c99a5b", 0.8);
  c.fillRect(-146, 100, 292, 6);
  // cactus
  const dr = smooth(seg(g, 76.5, 79.0));
  flat(c, (cc) => rr(cc, 60, -70, 56, 70, 10), "#c0623a", 5);
  flat(c, (cc) => rr(cc, 70, -150, 36, 90, 16), "#4fa35a", 5);
  for (const sx of [-1, 1]) {
    c.save();
    c.translate(88 + sx * 14, -112);
    c.rotate(sx * (-0.2 + dr * 1.5));
    flat(c, (cc) => rr(cc, sx > 0 ? 0 : -42, -9, 42, 18, 9), "#4fa35a", 4);
    c.restore();
  }
  cupProp(c, -70, 10, 1.1, "#f4f1ea", false);
  flat(c, (cc) => rr(cc, -20, -60, 44, 70, 6), "#2f7fd0", 5);
  for (let i = 0; i < 3; i++) limb(c, [-8 + i * 12, -60], [-14 + i * 14, -96], 6, ["#e53935", "#2f9a6a", "#f2b33d"][i], null, [-1, -1], 2);
  c.restore();
  // hands cover box edge
  // lift doors close over him
  if (g > 80.5) {
    const k = 1 - open;
    c.fillStyle = "#b9c2cf";
    c.fillRect(liftX - 150, 600, 150 * k, 940);
    c.fillRect(liftX + 150 - 150 * k, 600, 150 * k, 940);
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.strokeRect(liftX - 150, 600, 150 * k, 940);
    c.strokeRect(liftX + 150 - 150 * k, 600, 150 * k, 940);
  }
  c.restore();
  // foreground (1.6): ceiling lights passing
  for (let i = -1; i < 4; i++) {
    const x = i * 520 - ((camX * 1.6) % 520) + 100;
    flat(c, (cc) => rr(cc, x, 30, 300, 40, 12), "#fffbe0", 6);
    c.fillStyle = "rgba(255,250,200,0.1)";
    c.beginPath();
    c.moveTo(x, 70);
    c.lineTo(x + 300, 70);
    c.lineTo(x + 450, 1500);
    c.lineTo(x - 150, 1500);
    c.fill();
  }
  if (g > 80.15) {
    // 'bye'
    const k = smooth(seg(g, 80.2, 80.5)) * (1 - smooth(seg(g, 80.9, 81.0)));
    if (k > 0.05) {
      c.save();
      c.translate(220, 520);
      c.scale(k, k);
      bubble(c, 0, 0, 260, 110, "বাই! 👋", 140, 170, 54);
      c.restore();
    }
  }
  grade(c, "#d9e2f5", 0.12);
  c.restore();
}

/* ═════════ S17 INVESTIGATION OFFICE 81 – 86 ═════════ */
export function shotInvestigate(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1, 540, 1000);
  c.fillStyle = "#dfe3d3";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#b9bfa8";
  c.fillRect(0, 1450, W, 500);
  ceilingFan(e, 540, 80, 0.8, 1);
  txt(c, "তদন্ত শাখা", 540, 260, 80, "#33415c", { sw: 0 });
  // file towers
  const tower = (x: number, w: number, top: number, seed: number, wob: number) => {
    for (let y = 1650; y > top; y -= 44) {
      const row = (1650 - y) / 44;
      const sx = Math.sin(row * 0.7 + seed) * 8 + wob * row * 0.6;
      const cols = ["#e8d49a", "#c9d4e8", "#e8b0a0", "#b8d8b0", "#f0e8cc"];
      flat(c, (cc) => rr(cc, x - w / 2 + sx, y - 40, w, 42, 4), cols[Math.floor(hash(row + seed) * 5)], 4);
    }
  };
  const wobR = g > 85.3 ? damped(g - 85.3, 14, 1.6) * 14 : 0;
  tower(120, 220, 760, 1, 0);
  tower(900, 240, 380, 7, wobR);
  // ladder
  ladderDraw(c, 780, 1700, 420, 190);
  // officer: pens/marks then walks to the ladder, climbs rung by rung
  const w0 = 83.2;
  const climb0 = 84.0;
  const pose = (tt: number): Pose => {
    if (tt < w0) {
      return idlePose(tt, { x: 400, y: 1700, dir: 1, s: 6.2, seed: 47 });
    }
    if (tt < climb0) {
      const k = (tt - w0) / (climb0 - w0);
      return walkPose(tt, { x: lerp(400, 800, k), y: 1700, dir: 1, s: 6.2, v: 480, t0: w0, stride: 10, lift: 4 });
    }
    const k = tt - climb0;
    const ph = k * 2.3;
    const sn = Math.sin(ph * Math.PI);
    const p = idlePose(tt, { x: 800, y: 1700, dir: 1, s: 6.2, seed: 47 });
    return {
      ...p, air: Math.min(k, 1.5) * 62, crouch: 0, lean: 0, fL: [-6, -3 - Math.max(0, sn) * 5], fR: [6, -3 - Math.max(0, -sn) * 5],
      hL: [-8, -98 + sn * 6], hR: [8, -98 - sn * 6], gL: "grip", gR: "grip", plantL: 0, plantR: 0,
    };
  };
  const gest = (tt: number): Gesture => (tt < w0 ? { hR: [16 + Math.sin(tt * 7) * 3, -52 + Math.abs(Math.sin(tt * 3.5)) * 2], gR: "grip", hL: [-10, -52], gL: "flat", lean: 2 } : {});
  const r = actor(e, { look: "officer", x: 400, y: 1700, dir: 1, s: 6.2, face: [[0, "calc", 0.6, 0.3], [83.6, "grim", 1, 0.4], [85.3, "stunned", 0.8, 0.15]], motion: pose, gesture: gest, lookX: g > 84 ? 0.1 : 0.5 });
  // pen
  if (g < w0) {
    limb(c, [r.hR[0], r.hR[1]], [r.hR[0] + 14, r.hR[1] + 40], 8, "#e53935", null, [-1, -1], 3);
  }
  // desk + red-marked file in front
  if (g < w0 + 0.3) {
    flat(c, (cc) => rr(cc, 150, 1480, 540, 230, 10), "#8a5a33", 7);
    flat(c, (cc) => rr(cc, 260, 1470, 200, 14, 3), "#fffbe8", 4);
    c.beginPath();
    c.moveTo(280, 1470);
    c.lineTo(300 + Math.sin(g * 7) * 10 + 60, 1468);
    c.lineWidth = 5;
    c.strokeStyle = "#e53935";
    c.stroke();
  }
  // papers floating down after pulling a file
  if (g > 85.3) {
    for (let i = 0; i < 7; i++) {
      const k = g - 85.3 + i * 0.05;
      const y = 560 + k * k * 160 + k * 120 + i * 20;
      const x = 900 - k * 40 * (i % 3) + Math.sin(k * 5 + i) * 70 * (i % 2 ? 1 : -1);
      if (y > 1700) continue;
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(k * 6 + i) * 0.8);
      flat(c, (cc) => rr(cc, -30, -20, 60, 40, 3), "#fffbe8", 4);
      c.restore();
    }
  }
  if (g > 85.3 && g < 85.8) tint(c, "#fff", 0.0);
  grade(c, "#eef3e0", 0.1);
  void t;
  c.restore();
}
function ladderDraw(c: Ctx, x: number, y0: number, y1: number, w: number) {
  for (const sx of [-1, 1]) {
    c.fillStyle = "#b77b3f";
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.fillRect(x + (sx * w) / 2 - 8, y1, 16, y0 - y1);
    c.strokeRect(x + (sx * w) / 2 - 8, y1, 16, y0 - y1);
  }
  for (let y = y0 - 60; y > y1; y -= 62) {
    c.fillStyle = "#d29a58";
    c.fillRect(x - w / 2, y - 8, w, 16);
    c.strokeRect(x - w / 2, y - 8, w, 16);
  }
}

/* ═════════ S18 HEADLINES + GOAT ALONE 86 – 91 ═════════ */
export function shotHeadlines(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1 + 0.04 * smooth(t / 5), 540, 1100);
  haatBack(e, 1300 + t * 5, { goats: true, banner: true });
  // empty haat: only a couple of distant walkers
  extra(e, 120, 100, 1320, 3.2, "walk", { v: 40, dir: 1 });
  const gs = goatAt(g);
  const chewTag = seg(g, 88.9, 89.4) * (1 - seg(g, 90.3, 90.6));
  drawGoatFront(c, {
    x: 540, y: 1700, s: 9.2, g, light: LIGHT_HAAT, ...gs, headDip: chewTag * 0.9, turn: chewTag * 0.2, chew: chewTag > 0.5 ? 1 : 0,
    tagSwing: g > 90.4 ? damped(g - 90.4, 16, 1.7) * 0.7 : Math.sin(g * 1.4) * 0.06, eye: 0.5 - chewTag * 0.2,
  });
  const heads = ["ছাগল কাণ্ডে তোলপাড়", "তদন্ত শুরু", "পদ থেকে প্রত্যাহার", "অভিযোগ তদন্তাধীন", "সম্পদের হিসাব চাই"];
  for (let i = 0; i < 5; i++) {
    const k = g - (86.2 + i * 0.85);
    if (k < 0 || k > 2.4) continue;
    const u = k / 2.4;
    const x = -300 + u * 1700;
    const y = 700 + Math.sin(u * 6 + i) * 140 + i * 90;
    c.save();
    c.translate(x, y);
    c.rotate(u * 7 + i);
    const sc = 1 + 0.3 * Math.sin(u * Math.PI);
    c.scale(sc, sc);
    flat(c, (cc) => rr(cc, -190, -130, 380, 260, 6), "#f2ecd8", 6);
    c.fillStyle = "#cfc8b0";
    for (let l = 0; l < 6; l++) c.fillRect(-170, 10 + l * 18, l % 2 ? 250 : 340, 8);
    txt(c, "দৈনিক সমাচার", 0, -84, 34, "#241a2e", { sw: 0 });
    txt(c, heads[i], 0, -22, 40, "#b01e24", { sw: 0 });
    c.restore();
  }
  haatFront(e, 1300 + t * 5);
  grade(c, "#e6e0ff", 0.22);
  c.restore();
}

/* ═════════ S19 DARK ROOM 91 – 98.5 ═════════ */
export function shotDark(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1 + 0.06 * smooth(t / 7.5), 560, 1200);
  c.fillStyle = "#0f1a33";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#16264a";
  c.fillRect(0, 1480, W, 440);
  // window with moon, silver shaft across floor
  flat(c, (cc) => rr(cc, 90, 320, 360, 560, 8), "#2a3f78", 10);
  sunMoon(c, 290, 520, g);
  c.strokeStyle = INK;
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(270, 330);
  c.lineTo(270, 870);
  c.moveTo(100, 600);
  c.lineTo(440, 600);
  c.stroke();
  c.fillStyle = "rgba(170,200,255,0.09)";
  c.beginPath();
  c.moveTo(110, 880);
  c.lineTo(430, 880);
  c.lineTo(900, 1760);
  c.lineTo(470, 1760);
  c.fill();
  // bed silhouette
  flat(c, (cc) => rr(cc, 620, 1160, 460, 330, 16), "#1b2c55", 7);
  // phone glow
  const flip = smooth(seg(g, 95.5, 96.3));
  const glow = 1 - flip;
  const phx = 400;
  const phy = 1745;
  if (glow > 0.02) {
    const gr = c.createRadialGradient(phx, phy - 40, 10, phx, phy - 40, 900);
    gr.addColorStop(0, `rgba(160,210,255,${0.5 * glow * (0.9 + 0.1 * Math.sin(g * 20))})`);
    gr.addColorStop(1, "rgba(160,210,255,0)");
    c.fillStyle = gr;
    c.fillRect(0, 700, W, 1220);
  }
  // Ifat sits on the floor, face lit from below by the phone
  const reach = smooth(seg(g, 94.9, 95.6)) * (1 - smooth(seg(g, 96.1, 96.7)));
  const gest = (tt: number): Gesture => ({ hL: [-4, -20], hR: [lerp(8, 30, reach), lerp(-22, -12, reach)], gL: "open", gR: "grip", lean: 2 + reach * 2, headFwd: 1 + reach });
  actor({ ...e, light: LIGHT_DARK }, { look: "ifat", x: 650, y: 1830, dir: -1, s: 7.6, face: IFAT_FACE, gesture: gest, seat: 11, sg: -1, lookX: -0.4 });
  // phone (flips face-down)
  c.save();
  c.translate(phx + reach * 20, phy + (1 - Math.abs(Math.cos(flip * Math.PI))) * -20);
  c.scale(1, Math.cos(flip * Math.PI));
  flat(c, (cc) => rr(cc, -80, -40, 160, 80, 10), flip < 0.5 ? "#e8f4ff" : "#3a3550", 6);
  if (flip < 0.5) {
    c.save();
    c.beginPath();
    rr(c, -70, -32, 140, 64, 6);
    c.clip();
    c.fillStyle = "#8fd3ff";
    c.fillRect(-70, -32, 140, 30);
    c.fillStyle = "#d7b27a";
    c.fillRect(-70, -2, 140, 34);
    drawGoatFront(c, { x: -26, y: 30, s: 0.55, g, light: LIGHT_HAAT, eye: 0.5, tag: true, castLen: 0 });
    c.restore();
  }
  c.restore();
  // dark vignette (readable, never pure black)
  tint(c, "#0b1430", 0.15);
  grade(c, "#90a8e0", 0.25);
  c.restore();
}
function sunMoon(c: Ctx, x: number, y: number, g: number) {
  c.fillStyle = "#fff6d0";
  c.beginPath();
  c.arc(x, y, 60, 0, 7);
  c.fill();
  c.fillStyle = "#2a3f78";
  c.beginPath();
  c.arc(x + 24, y - 10, 52, 0, 7);
  c.fill();
  c.fillStyle = "#fff";
  for (let i = 0; i < 7; i++) {
    c.globalAlpha = 0.5 + 0.5 * Math.sin(g * 2 + i);
    c.fillRect(130 + ((i * 53) % 280), 360 + ((i * 71) % 180), 5, 5);
  }
  c.globalAlpha = 1;
}

/* ═════════ S20 ENDING 98.5 – 119.8 ═════════ */
export function shotEnding(e: Env) {
  const { c, g, t } = e;
  c.save();
  const k = smooth(seg(g, 101.5, 111.5));
  const z = 1 + 1.45 * k;
  const back = smooth(seg(g, 120.2, 121.8));
  camera(c, lerp(z, 1.0, back), lerp(540, 540, k), lerp(1000, 960, k - back));
  const camX = t * 5;
  haatBack(e, camX, { goats: true });
  crowdRow(e, 10, 0.3, 540);
  extra(e, 40, -100, 1310, 3.3, "walk", { v: 70, dir: 1 });
  extra(e, 41, 1200, 1300, 3.2, "walk", { v: 60, dir: -1 });
  actor(e, { look: "vendor", x: 585, y: 1395, dir: -1, s: 4, face: [[0, "grin", 0.8]], gesture: GEST.wave });
  const gs = goatAt(g);
  drawGoatFront(c, { x: 430, y: 1570, s: 8.6, g, light: LIGHT_HAAT, castLen: 50, ...gs, blinkExtra: [99.6, 104.4, 110.0], shock: 0 });
  haatFront(e, camX);
  dustMotes(e, 26, 1150, 1750);
  // sunglasses pop (nobody knows where from) + glint
  if (g > 112.1 && g < 112.9) {
    const kk = (g - 112.1) / 0.8;
    c.save();
    c.translate(430 + 40 * 0.0, 960 - 0);
    c.globalAlpha = Math.sin(kk * Math.PI);
    c.restore();
  }
  c.restore();
}
void [walkPose, idlePose, bulb, wallClock, steam, phoneProp, birds, tree, FONT, gust, officeRoom, phoneBack, toBn, frac, cel, W, H, LIGHT_STUDIO, IFAT_FACE, LIGHT_OFFICE, ell, lerp, extra, haatBack, haatFront, dustMotes, drawQuad, drawGoatFront, ceilingFan, cupProp, LIGHT_HAAT];
export type { Ctx };
