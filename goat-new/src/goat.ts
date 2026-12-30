import { Ctx, V2, INK, clamp, smooth, shade, cel, limb, ell, rr, hash } from "./util";
import { blinkAmt } from "./character";

export interface GoatFront {
  x: number; y: number; s: number; g: number;
  light: V2;
  eye?: number; // 0..1.3 openness (0.5 disdain)
  shock?: number; // 0..1
  chew?: number; // 0..1
  turn?: number; // -1..1 head turn
  smirk?: number; // 0..1
  sg?: boolean;
  tag?: boolean;
  cuff?: boolean;
  tagText?: string;
  bell?: number; // swing angle (rad)
  tagSwing?: number;
  ear?: number; // flick
  headDip?: number; // head lowered (graze)
  castLen?: number;
  blinkExtra?: number[];
  shake?: number; // head shake angle
  body?: boolean;
  alpha?: number;
}

const WOOL = "#f3eee2";
const WOOL_S = "#c9c2b4";
const HORN = "#d9c08a";
const MUZ = "#e6d7bd";

export function drawGoatFront(c: Ctx, o: GoatFront): { head: V2; tag: V2 } {
  const { x, y, s, g } = o;
  const L: V2 = [o.light[0], o.light[1]];
  const eye = o.eye ?? 0.55;
  const turn = o.turn ?? 0;
  const bl = blinkAmt(77, g, o.blinkExtra, 2.4);
  c.save();
  if (o.alpha !== undefined) c.globalAlpha = o.alpha;
  // shadows
  c.fillStyle = "rgba(30,20,50,0.22)";
  c.beginPath();
  c.ellipse(x - L[0] * (o.castLen ?? 50) * 0.5, y + 3, 40 * s + (o.castLen ?? 50) * 0.5, 9 * s, 0, 0, 7);
  c.fill();
  c.fillStyle = "rgba(20,10,35,0.4)";
  for (const lx of [-13, 13]) {
    c.beginPath();
    c.ellipse(x + lx * s, y + 1, 8 * s, 1.9 * s, 0, 0, 7);
    c.fill();
  }
  c.translate(x, y);
  c.scale(s, s);
  const breathe = Math.sin(g * 2) * 0.5;
  // tail
  cel(c, (cc) => {
    cc.moveTo(30, -44);
    cc.quadraticCurveTo(38 + Math.sin(g * 5) * 2.5, -58, 33, -64);
    cc.quadraticCurveTo(29, -56, 27, -46);
    cc.closePath();
  }, WOOL, WOOL_S, L, 2, 0.9);
  // back legs (behind)
  for (const lx of [-24, 24]) {
    cel(c, (cc) => rr(cc, lx - 5, -26, 10, 25, 4), WOOL, WOOL_S, L, 2.4, 0.9);
    cel(c, (cc) => rr(cc, lx - 5.4, -5, 10.8, 5, 2), "#4a3a2e", null, L, 1, 0.8);
  }
  // body
  cel(c, (cc) => {
    cc.moveTo(-34, -30);
    cc.bezierCurveTo(-38, -58 + breathe, -22, -66, 0, -66);
    cc.bezierCurveTo(22, -66, 38, -58 + breathe, 34, -30);
    cc.bezierCurveTo(34, -10, 20, -6, 0, -6);
    cc.bezierCurveTo(-20, -6, -34, -10, -34, -30);
    cc.closePath();
  }, WOOL, WOOL_S, L, 6, 1.1);
  // wool tufts
  c.strokeStyle = WOOL_S;
  c.lineWidth = 0.7;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(-22 + i * 11, -32 - (i % 2) * 6);
    c.quadraticCurveTo(-19 + i * 11, -36 - (i % 2) * 6, -16 + i * 11, -32 - (i % 2) * 6);
    c.stroke();
  }
  // front legs
  for (const lx of [-12, 12]) {
    cel(c, (cc) => rr(cc, lx - 5.5, -28, 11, 27, 4.5), WOOL, WOOL_S, L, 2.6, 0.9);
    cel(c, (cc) => rr(cc, lx - 6, -5.5, 12, 5.5, 2.4), "#4a3a2e", null, L, 1, 0.8);
  }
  // neck
  cel(c, (cc) => {
    cc.moveTo(-14, -56);
    cc.quadraticCurveTo(-17, -52, -18, -44);
    cc.lineTo(18, -44);
    cc.quadraticCurveTo(17, -52, 14, -56);
    cc.closePath();
  }, WOOL, WOOL_S, L, 3, 0.9);
  // collar cord + bell + tag
  const bellA = o.bell ?? Math.sin(g * 1.7) * 0.05;
  c.beginPath();
  c.moveTo(-14, -53);
  c.quadraticCurveTo(0, -46, 14, -53);
  c.lineWidth = 1.8;
  c.strokeStyle = "#c0262d";
  c.stroke();
  // bell (gold, physics pendulum)
  c.save();
  c.translate(0, -48.5);
  c.rotate(bellA);
  cel(c, (cc) => ell(cc, 0, 6, 4.6, 4.8), "#ffc933", "#d99a12", L, 1.6, 0.8);
  c.beginPath();
  c.moveTo(-3.8, 7.5);
  c.lineTo(3.8, 7.5);
  c.lineWidth = 0.7;
  c.strokeStyle = INK;
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(0, 9.6, 0.9, 0, 7);
  c.fill();
  c.restore();
  // tag / cuffs
  const ta = o.tagSwing ?? Math.sin(g * 1.4 + 1) * 0.06;
  const tagPos: V2 = [x + Math.sin(ta) * 14 * s, y - 44 * s];
  if (o.tag || o.cuff) {
    c.save();
    c.translate(6, -48);
    c.rotate(ta);
    if (o.tag) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 4);
      c.lineWidth = 0.9;
      c.strokeStyle = INK;
      c.stroke();
      cel(c, (cc) => rr(cc, -13, 4, 27, 12.5, 2), "#e53935", "#b2211f", L, 1.8, 0.9);
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(0.5, 6.6, 0.9, 0, 7);
      c.fill();
      c.font = "700 4.6px 'Hind Siliguri','Noto Sans Bengali','Nirmala UI',sans-serif";
      c.textAlign = "center";
      c.fillStyle = "#fff";
      c.fillText(o.tagText ?? "১৫,০০,০০০ টাকা", 0.5, 12.3);
      // tiny EMI note
      c.fillStyle = "#fff6c9";
      cel(c, (cc) => rr(cc, 5, 14, 20, 5.4, 1), "#fff6c9", null, L, 1, 0.5);
      c.font = "600 3.2px 'Hind Siliguri','Noto Sans Bengali','Nirmala UI',sans-serif";
      c.fillStyle = "#4a2a2a";
      c.fillText("EMI সুবিধা নেই", 15, 18);
    } else {
      for (const k of [-1, 1]) {
        c.beginPath();
        c.arc(k * 5.2, 10 + Math.abs(k) * 0, 4.4, 0, 7);
        c.lineWidth = 2;
        c.strokeStyle = "#aeb4c0";
        c.stroke();
        c.lineWidth = 0.6;
        c.strokeStyle = INK;
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-1, 8);
      c.lineTo(1, 8);
      c.lineWidth = 1.6;
      c.strokeStyle = "#aeb4c0";
      c.stroke();
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 7);
      c.lineWidth = 1;
      c.strokeStyle = INK;
      c.stroke();
    }
    c.restore();
  }
  // ───── HEAD
  const dip = o.headDip ?? 0;
  const shake = o.shake ?? 0;
  const hx = turn * 7;
  const hy = -70 + dip * 22;
  c.save();
  c.translate(hx * 0.4, hy + 18);
  c.rotate(shake + turn * 0.08);
  c.translate(0, -18);
  const flick = o.ear ?? Math.max(0, Math.sin(g * 0.9 + 1)) ** 12 * 0.5;
  // horns
  for (const sx of [-1, 1]) {
    const hp: V2[] = [[sx * 6, -17], [sx * 10, -26], [sx * 15 + turn * 1, -31], [sx * 20, -28]];
    c.lineCap = "round";
    for (let i = 0; i < 3; i++) limb(c, hp[i], hp[i + 1], 6 - i * 1.6, HORN, null, L, 0.8);
    c.beginPath();
    c.moveTo(hp[0][0] + sx * 1, hp[0][1] - 1);
    c.lineTo(hp[1][0] + sx * 1.4, hp[1][1] + 1);
    c.lineWidth = 0.6;
    c.strokeStyle = "#a98d52";
    c.stroke();
  }
  // ears
  for (const sx of [-1, 1]) {
    c.save();
    c.translate(sx * 12, -4);
    c.rotate(sx * (0.35 + flick * (sx > 0 ? 1 : 0.2)) + Math.sin(g * 1.6 + sx) * 0.03);
    cel(c, (cc) => ell(cc, sx * 10, 0, 12, 4.4), WOOL, WOOL_S, [0, -1], 2, 0.9);
    cel(c, (cc) => ell(cc, sx * 10, 0.4, 8.6, 2.4), "#f1b8b2", null, L, 1, 0.5, false);
    c.restore();
  }
  // head shape
  cel(c, (cc) => {
    cc.moveTo(-14, -6);
    cc.bezierCurveTo(-14, -24, 14, -24, 14, -6);
    cc.bezierCurveTo(14, 8, 10, 18, 0, 20);
    cc.bezierCurveTo(-10, 18, -14, 8, -14, -6);
    cc.closePath();
  }, WOOL, WOOL_S, L, 4, 1.1);
  // forelock
  cel(c, (cc) => {
    cc.moveTo(-6, -19);
    cc.quadraticCurveTo(0, -27 + Math.sin(g * 3) * 0.5, 6, -19);
    cc.quadraticCurveTo(0, -15, -6, -19);
  }, WOOL, WOOL_S, L, 1, 0.8);
  // muzzle
  const jaw = (o.chew ?? 0) * (0.5 + 0.5 * Math.sin(g * 11)) * 2.2 + (o.shock ?? 0) * 3;
  cel(c, (cc) => ell(cc, turn * 1.5, 11 + jaw * 0.2, 9.2, 8), MUZ, shade(MUZ, 0.82), L, 2, 0.9);
  // nostrils
  c.fillStyle = "#3a2430";
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.ellipse(turn * 1.5 + sx * 3.3, 6.8, 1.3, 0.9, sx * 0.4, 0, 7);
    c.fill();
  }
  // mouth + jaw
  const smirk = o.smirk ?? 0;
  c.beginPath();
  c.moveTo(turn * 1.5 - 6, 13.4);
  c.quadraticCurveTo(turn * 1.5, 13.8 + jaw + 1, turn * 1.5 + 6, 13.4 - smirk * 2.6);
  c.lineWidth = 0.9;
  c.strokeStyle = INK;
  c.stroke();
  if (jaw > 0.8) {
    cel(c, (cc) => ell(cc, turn * 1.5, 14 + jaw, 4.2, 1.6 + jaw * 0.3), "#6e2b3a", null, L, 1, 0.6);
  }
  // chin beard (wags on chew)
  cel(c, (cc) => {
    cc.moveTo(-3.4, 18 + jaw);
    cc.quadraticCurveTo(Math.sin(g * 11) * (o.chew ? 1.2 : 0.3), 31 + jaw, 3.4, 18 + jaw);
    cc.closePath();
  }, "#e6dfd0", "#bdb5a2", L, 1, 0.8);
  // eyes (horizontal slit pupils)
  const open = clamp(eye * (1 - bl), 0, 1.4);
  const shock = o.shock ?? 0;
  for (const sx of [-1, 1]) {
    const ex = sx * 8.2 + turn * 3;
    const ey = -2 + (sx > 0 ? 0 : 0.4);
    if (o.sg) continue;
    if (open < 0.1) {
      c.beginPath();
      c.moveTo(ex - 4.2, ey + 0.6);
      c.quadraticCurveTo(ex, ey + 1.8, ex + 4.2, ey + 0.6);
      c.lineWidth = 1.1;
      c.strokeStyle = INK;
      c.stroke();
      continue;
    }
    const rxE = 4.6 + shock * 1.2;
    const ryE = 3.4 + shock * 2.2;
    c.save();
    c.beginPath();
    ell(c, ex, ey, rxE, ryE);
    c.clip();
    c.fillStyle = "#ffe08a";
    c.fillRect(ex - 8, ey - 8, 16, 16);
    c.fillStyle = INK;
    const pw = 3.4 - shock * 1.4;
    const ph = 1.3 + shock * 0.5;
    c.beginPath();
    rr(c, ex - pw + turn * 0.8 - shock * 0.1, ey - ph, pw * 2, ph * 2, 0.8);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(ex - 1.2 + L[0] * 1, ey - 1.2, 0.7, 0, 7);
    c.fill();
    // heavy lid (disdain)
    const cover = clamp(1 - open, 0, 1) * (ryE * 2);
    c.fillStyle = WOOL;
    c.fillRect(ex - 8, ey - ryE - 1, 16, 1 + cover + (sx > 0 ? smirk * 1.2 : 0));
    c.beginPath();
    c.moveTo(ex - 6, ey - ryE + cover + (sx > 0 ? smirk * 1.2 : 0));
    c.lineTo(ex + 6, ey - ryE + cover + (sx > 0 ? smirk * 1.2 : 0));
    c.lineWidth = 1;
    c.strokeStyle = INK;
    c.stroke();
    c.restore();
    c.beginPath();
    ell(c, ex, ey, rxE, ryE);
    c.lineWidth = 0.9;
    c.strokeStyle = INK;
    c.stroke();
    // brow ridge (judging)
    c.beginPath();
    c.moveTo(ex - 5, ey - ryE - 1.6 - shock * 2 + (sx > 0 ? 0 : 0.8));
    c.lineTo(ex + 5, ey - ryE - 1.9 - shock * 2 - (sx > 0 ? smirk * 1 : 0));
    c.lineWidth = 1.1;
    c.strokeStyle = WOOL_S;
    c.stroke();
  }
  if (o.sg) {
    for (const sx of [-1, 1]) {
      const ex = sx * 8.2 + turn * 3;
      cel(c, (cc) => rr(cc, ex - 6.4, -6.2, 12.8, 9, 3.6), "#15121c", "#15121c", L, 1, 0.9);
      c.beginPath();
      c.moveTo(ex - 4, -3.5);
      c.lineTo(ex - 1.2, -5);
      c.lineWidth = 1.1;
      c.strokeStyle = "rgba(255,255,255,0.85)";
      c.stroke();
    }
    c.beginPath();
    c.moveTo(turn * 3 - 2, -4);
    c.lineTo(turn * 3 + 2, -4);
    c.lineWidth = 1.3;
    c.strokeStyle = INK;
    c.stroke();
  }
  c.restore();
  c.restore();
  return { head: [x + hx * 0.4 * s, y + (hy + 8) * s], tag: tagPos };
}

/* ─────────── side view quadrupeds (goat / cow) ─────────── */
export interface Quad {
  x: number; y: number; s: number; g: number; dir: 1 | -1;
  kind: "goat" | "cow";
  mode: "stand" | "walk" | "graze";
  seed: number;
  light: V2;
  body?: string;
  patch?: string;
  v?: number; // px/s when walking
  startle?: number; // 0..1 head up/ear back
  t0?: number;
  castLen?: number;
}
export function drawQuad(c: Ctx, o: Quad) {
  const { x, y, s, g, dir, kind, seed } = o;
  const L: V2 = [o.light[0] * dir, o.light[1]];
  const cow = kind === "cow";
  const body = o.body ?? (cow ? "#c8935a" : "#efe7d6");
  const bodyS = shade(body, 0.76);
  const sc = cow ? 1.55 : 1;
  const walking = o.mode === "walk";
  const stride = 8 * sc;
  const duty = 0.6;
  const T = walking ? (2 * stride * s) / (duty * Math.max(10, o.v ?? 40)) : 1;
  const ph = walking ? (g - (o.t0 ?? 0)) / T : 0;
  const foot = (off: number): [number, number, number] => {
    if (!walking) return [0, 0, 1];
    const u = ph + off - Math.floor(ph + off);
    if (u < duty) return [stride * (1 - (2 * u) / duty), 0, 1];
    const k = (u - duty) / (1 - duty);
    return [-stride + 2 * stride * smooth(k), -Math.sin(Math.PI * k) * 4 * sc, 0.2];
  };
  const fr = foot(0);
  const fl = foot(0.5);
  const br = foot(0.5);
  const bl = foot(0);
  // shadows
  c.save();
  c.fillStyle = "rgba(30,20,50,0.2)";
  c.beginPath();
  c.ellipse(x - o.light[0] * (o.castLen ?? 50) * 0.4, y + 2, (26 * sc * s) + 20, 6 * s * sc, 0, 0, 7);
  c.fill();
  c.restore();
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  const bob = walking ? Math.cos(ph * Math.PI * 4) * 0.5 : Math.sin(g * 1.8 + seed) * 0.3;
  const bodyY = -(cow ? 34 : 22) + bob;
  const legL = cow ? 25 : 17;
  const graze = o.mode === "graze";
  const sleg = (hx: number, f2: [number, number, number], back: boolean) => {
    const top: V2 = [hx, bodyY + 6];
    const foot2: V2 = [hx + f2[0] * 0.9, -f2[1] * -1 + f2[1] * 0];
    const hoofY = f2[1];
    const mid: V2 = [(top[0] + foot2[0]) / 2 + (back ? -1.5 : 1.5), -legL * 0.45 + hoofY * 0.3];
    limb(c, top, mid, 4.6 * sc, back ? shade(body, 0.9) : body, null, L, 0.8);
    limb(c, mid, [foot2[0], hoofY - 3], 3.8 * sc, back ? shade(body, 0.9) : body, null, L, 0.8);
    cel(c, (cc) => rr(cc, foot2[0] - 2.6, hoofY - 3.4, 5.2, 3.4, 1.2), "#3a2a24", null, L, 1, 0.7);
    c.fillStyle = `rgba(20,10,35,${0.15 + 0.3 * f2[2]})`;
    c.beginPath();
    c.ellipse(foot2[0], 0.6, 3.8, 0.9, 0, 0, 7);
    c.fill();
  };
  const bx = 12 * sc;
  sleg(-bx, bl, true);
  sleg(bx - 1, fl, true);
  // tail
  const tailW = Math.sin(g * (cow ? 2.2 : 5) + seed) * (cow ? 4 : 2);
  c.beginPath();
  c.moveTo(-17 * sc, bodyY - 2);
  c.quadraticCurveTo(-22 * sc - tailW, bodyY + (cow ? 8 : -6), -20 * sc - tailW * 1.4, bodyY + (cow ? 18 : -9));
  c.lineWidth = cow ? 2 : 3;
  c.strokeStyle = cow ? shade(body, 0.7) : body;
  c.lineCap = "round";
  c.stroke();
  // body
  cel(c, (cc) => ell(cc, 0, bodyY, 19 * sc, 11 * sc), body, bodyS, L, 4, 1);
  if (cow) {
    c.save();
    c.beginPath();
    ell(c, 0, bodyY, 19 * sc, 11 * sc);
    c.clip();
    c.fillStyle = o.patch ?? "#f6efe2";
    c.beginPath();
    ell(c, -6 * sc, bodyY - 2, 7 * sc, 6 * sc, 0.4);
    ell(c, 9 * sc, bodyY + 4, 5 * sc, 5 * sc, -0.2);
    c.fill();
    c.restore();
  }
  // neck + head
  const headDown = graze ? 1 - (o.startle ?? 0) : 0;
  const hxn = 17 * sc;
  const hAng = graze ? 0.9 * headDown + Math.sin(g * 3 + seed) * 0.06 * headDown : -0.55 - 0.25 * (o.startle ?? 0) + Math.sin(g * 0.7 + seed) * 0.06;
  c.save();
  c.translate(hxn, bodyY - 3);
  c.rotate(hAng);
  const nl = cow ? 13 : 10;
  cel(c, (cc) => {
    cc.moveTo(-4, -5 * sc);
    cc.lineTo(nl, -4 * sc);
    cc.lineTo(nl + 1, 5 * sc);
    cc.lineTo(-4, 8 * sc);
    cc.closePath();
  }, body, bodyS, L, 3, 0.9);
  // head
  const hh = cow ? 8 : 6;
  c.save();
  c.translate(nl + 3, 0);
  const chew = graze ? Math.sin(g * 9 + seed) * 0.8 : Math.sin(g * 2 + seed) > 0.8 ? Math.sin(g * 14) * 0.5 : 0;
  // ears
  const eflick = Math.max(0, Math.sin(g * 1.3 + seed * 2)) ** 20 * 0.7;
  c.save();
  c.translate(-3, -hh + 1);
  c.rotate(-0.5 - eflick - (o.startle ?? 0) * 0.5);
  cel(c, (cc) => ell(cc, -3, 0, cow ? 6 : 6.5, cow ? 2.4 : 2.1), body, bodyS, L, 1.4, 0.8);
  c.restore();
  // horns
  if (cow) {
    limb(c, [-1, -hh], [-3, -hh - 5], 2.2, "#f1ead2", null, L, 0.7);
    limb(c, [-3, -hh - 5], [0, -hh - 8], 1.6, "#f1ead2", null, L, 0.7);
  } else {
    limb(c, [-2, -hh], [-6, -hh - 6], 2.4, HORN, null, L, 0.7);
    limb(c, [-6, -hh - 6], [-9, -hh - 7], 1.6, HORN, null, L, 0.7);
  }
  cel(c, (cc) => {
    cc.moveTo(-5, -hh);
    cc.quadraticCurveTo(4, -hh - 2, 9 * (cow ? 1.2 : 1), -2);
    cc.lineTo(9.4 * (cow ? 1.2 : 1), 3 + chew);
    cc.quadraticCurveTo(0, hh + 2 + chew, -5, hh * 0.7);
    cc.closePath();
  }, body, bodyS, L, 2.4, 0.9);
  cel(c, (cc) => ell(cc, 6.8 * (cow ? 1.2 : 1), 0.6 + chew * 0.5, 3.6, 3.4), cow ? "#f0b9b0" : MUZ, null, L, 1, 0.7);
  c.fillStyle = INK;
  c.beginPath();
  c.arc(2, -2.2, 1, 0, 7);
  c.fill();
  c.beginPath();
  c.arc(9.2 * (cow ? 1.2 : 1), 0, 0.7, 0, 7);
  c.fill();
  if (!cow) {
    cel(c, (cc) => {
      cc.moveTo(5, hh - 1 + chew);
      cc.quadraticCurveTo(4, hh + 7, 7, hh - 0.5 + chew);
    }, "#e6dfd0", null, L, 1, 0.7);
  }
  c.restore();
  c.restore();
  sleg(bx + 3, fr, false);
  sleg(-bx + 3, br, false);
  c.restore();
}
export const goatBell = (t: number, kick = 0) => Math.sin(t * 1.7) * 0.05 + kick;
export { hash };
