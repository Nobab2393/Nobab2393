import { Ctx, cel, ell, poly, rrect, setLight, INK, contactShadow } from "./draw";
import { clamp, lerp, smooth, hash, shadeOf, frac, easeOut } from "./math";
import { Design } from "./designs";
import { actor, drawClouds, drawTree } from "./scenelib";
import { GAITS, gaitPose, idlePose, ik, hipOffsets } from "./locomotion";
import { arm, basePose, LEG_LEN, Pose } from "./rig";
import { emotion } from "./face";
import { faceLife } from "./acting";

export type MoveMode = "walk" | "proud" | "sad" | "sneak" | "angry" | "run" | "jump" | "dance" | "idle";
export const MOVE_MODES: { id: MoveMode; label: string }[] = [
  { id: "walk", label: "Walk" },
  { id: "proud", label: "Proud strut" },
  { id: "sad", label: "Sad walk" },
  { id: "sneak", label: "Sneaky tiptoe" },
  { id: "angry", label: "Angry stomp" },
  { id: "run", label: "Run" },
  { id: "jump", label: "Jump" },
  { id: "dance", label: "Dance" },
  { id: "idle", label: "Idle + breathe" },
];
const CPS: Record<string, number> = { walk: 1.15, proud: 1.1, sad: 0.75, sneak: 0.8, angry: 1.5, run: 2.3 };
const EMO: Record<MoveMode, [string, number]> = {
  walk: ["joy", 4], proud: ["smug", 6], sad: ["sad", 6], sneak: ["sly", 6], angry: ["angry", 7], run: ["excited", 8], jump: ["joy", 8], dance: ["joy", 7], idle: ["smirk", 5],
};
const GY = 1500;

export function drawMoveTest(ctx: Ctx, t: number, mode: MoveMode, d0: Design, W = 1080, H = 1920) {
  const d: Design = { ...d0, sc: 1.55 };
  setLight(-0.55, -0.83);
  const g = GAITS[mode];
  const travelling = !!g;
  const speed = travelling ? g.stride * CPS[mode] : 0;
  const worldX = speed * t;
  ctx.fillStyle = "#8fd0fb";
  ctx.fillRect(0, 0, W, 700);
  ctx.fillStyle = "#b6e3fd";
  ctx.fillRect(0, 700, W, 560);
  ctx.fillStyle = "#ffe27a";
  ctx.beginPath();
  ctx.arc(230, 240, 80, 0, Math.PI * 2);
  ctx.fill();
  drawClouds(ctx, t - worldX * 0.0002, W, 100, 10, 5, "rgba(255,255,255,0.95)", 3, 0.8);
  const layer = (f: number, fn: (off: number) => void) => fn(-((worldX * f) % 1200));
  layer(0.1, (o) => {
    for (let k = 0; k < 3; k++) {
      cel(ctx, (c) => {
        c.moveTo(o + k * 1200 - 50, 1180);
        for (let x = 0; x <= 1300; x += 50) c.lineTo(o + k * 1200 + x - 50, 1030 + Math.sin(x * 0.008) * 50);
        c.lineTo(o + k * 1200 + 1300, 1180);
        c.closePath();
      }, "#92d093", "#72b577", 0, 20);
    }
  });
  layer(0.3, (o) => {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) drawTree(ctx, o + k * 1200 + i * 220 + 40, 1240, 230 + (i % 3) * 30, t, i, 1);
  });
  ctx.fillStyle = "#6fb84e";
  ctx.fillRect(0, 1240, W, H - 1240);
  cel(ctx, (c) => poly(c, [[0, 1380], [W, 1380], [W, 1640], [0, 1640]]), "#cfa86d", "#a98650", 0, 18);
  // ground ticks scroll at ground speed (proves feet don't skate)
  ctx.fillStyle = "rgba(120,90,50,0.45)";
  for (let i = -1; i < 14; i++) {
    const x = i * 110 - (worldX % 110);
    ctx.fillRect(x, 1560, 50, 8);
  }
  const SX = 440;
  const face = (extraBlink: number[] = []) => {
    const [e, k] = EMO[mode];
    const f = emotion(e, k);
    const run = mode === "run";
    return faceLife(f, t, 5, {
      blinkExtra: extraBlink,
      viseme: run ? { open: 0.4 + 0.4 * Math.abs(Math.sin(t * 9)), wide: 0.5, closed: false } : null,
      speak: run ? 1 : 0,
    });
  };
  const poseAt = (tt: number): Pose => {
    if (travelling) {
      const x = speed * tt;
      const stride = g.stride;
      const phi = x / stride;
      return gaitPose(d, { phi, x: SX, L: g.beta * stride, ground: GY, facing: 1, g, t: tt, seed: 3 });
    }
    if (mode === "jump") return jumpPose(d, tt, SX);
    if (mode === "dance") return dancePose(d, tt, SX);
    const p = idlePose(d, { x: SX, ground: GY, facing: 1, t: tt, seed: 3, energy: 1.3 });
    p.turn = 0.4;
    return p;
  };
  actor(ctx, d, poseAt, face(), t, { ground: GY, seed: 3, cast: true, castH: 520, wind: travelling ? speed * 0.004 : 0 });
  // speed lines at run
  if (mode === "run") {
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 6;
    for (let i = 0; i < 10; i++) {
      const y = 900 + hash(i) * 600;
      const x = ((hash(i * 3) * W - t * 1400) % (W + 300) + W + 300) % (W + 300) - 150;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 140, y);
      ctx.stroke();
    }
  }
  // foreground grass: fastest parallax
  layer(1.5, (o) => {
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 14; i++) {
        const x = o + k * 1200 + i * 90;
        const sw = Math.sin(t * 2 + i) * 10;
        cel(ctx, (c) => {
          c.moveTo(x - 14, H + 10);
          c.quadraticCurveTo(x + sw * 0.3, H - 70, x + sw, H - 140 - (i % 3) * 30);
          c.quadraticCurveTo(x + 8, H - 70, x + 16, H + 10);
          c.closePath();
        }, i % 2 ? "#4f9a3b" : "#3f8a35", "#2c6a2a", 3, 6);
      }
  });
  void [clamp, lerp, shadeOf, frac, ell, rrect, INK, contactShadow];
}

function jumpPose(d: Design, t: number, x: number): Pose {
  const T = 2.6;
  const tau = t % T;
  const p = basePose();
  p.view = "side";
  p.facing = 1;
  p.turn = 0.4;
  let hh = 0.925;
  let air = 0;
  let squash = 0;
  let tuck = 0;
  let lean = 0;
  let sh = 0.1;
  let el = 0.3;
  if (tau < 0.45) {
    const c = smooth(tau / 0.45); // anticipation: crouch, arms swing back
    hh = lerp(0.925, 0.6, c);
    squash = 0.1 * c;
    lean = 0.3 * c;
    sh = lerp(0.1, -0.9, c);
    el = 0.3;
  } else if (tau < 1.25) {
    const u = (tau - 0.45) / 0.8;
    air = 300 * 4 * u * (1 - u);
    hh = 0.97;
    squash = -0.09 * Math.sin(Math.PI * Math.min(1, u * 3)) * (1 - u);
    tuck = 80 * Math.sin(Math.PI * clamp(u * 1.1));
    lean = lerp(0.1, -0.05, u);
    sh = lerp(-0.2, 2.6, smooth(u * 1.6));
    el = 0.2;
  } else if (tau < 1.75) {
    const c = (tau - 1.25) / 0.5;
    hh = lerp(0.58, 0.925, smooth(c));
    squash = 0.16 * Math.exp(-c * 5);
    lean = 0.2 * (1 - c);
    sh = lerp(1.2, 0.1, smooth(c));
  }
  const sc = d.sc;
  p.hx = x;
  const hip = hh * LEG_LEN;
  p.hy = GY - hip * sc - air;
  const hw = hipOffsets(d, "side");
  const ay = hip - 17 - tuck;
  const l1 = ik(14 - hw, ay);
  const l2 = ik(-14 - hw + 0, ay - tuck * 0.15);
  p.legN = { ...l1, foot: air > 0 ? 0.5 : 0 };
  p.legF = { ...l2, foot: air > 0 ? 0.4 : 0 };
  p.lean = lean;
  p.headTilt = -lean * 0.7;
  p.near = arm(sh, el, "fist");
  p.far = arm(sh * 0.9, el, "fist");
  p.squash = squash;
  return p;
}

function dancePose(d: Design, t: number, x: number): Pose {
  const beat = t / 0.5;
  const s = Math.sin(Math.PI * beat);
  const p = basePose();
  p.view = "side";
  p.facing = 1;
  p.turn = 0.3;
  const bounce = Math.abs(s) * 14;
  const hip = 0.9 * LEG_LEN;
  const sc = d.sc;
  p.hx = x + s * 12;
  p.hy = GY - hip * sc - bounce * sc;
  const hw = hipOffsets(d, "side");
  const lift = (v: number) => Math.max(0, v) * 34;
  p.legN = { ...ik(14 - hw - s * 12, hip - 17 - lift(s)), foot: 0.2 * Math.max(0, s) };
  p.legF = { ...ik(-14 - hw - s * 12, hip - 17 - lift(-s)), foot: 0.2 * Math.max(0, -s) };
  p.near = arm(1.5 + 0.9 * Math.sin(Math.PI * beat + 1), 0.6, "open");
  p.far = arm(1.5 - 0.9 * Math.sin(Math.PI * beat + 1), 0.6, "open");
  p.lean = 0.08 * s;
  p.headTilt = -0.12 * s;
  p.shrug = 0.3 * Math.abs(s);
  p.squash = 0.03 * (1 - Math.abs(s));
  void easeOut;
  return p;
}
