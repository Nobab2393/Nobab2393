// "বাঁশের থিওরি" – 31 second episode + the 9 second movement test.
// Every beat: body action + gesture timed to the words + blink + lip sync.

import { BABLU, CROWD, HOST, MITU } from "./designs";
import { G, expr, rest } from "./engine";
import type { ActorDef, ActorFrame, Episode, GK, SceneDef } from "./engine";
import { EPISODE_LINES } from "./script";
import type { Line } from "./script";
import { TAU, clamp, easeIn, easeOut, easeOutBack, kf, kfLinear, pulse, rand, smooth } from "./util";
import { FONT, bgMarket, bgNight, bgParis, bgTwist, drawRain } from "./world";

const GH = (s: number, keys: GK[]) => (s < keys[0][0] ? null : G(Math.min(s, keys[keys.length - 1][0]), keys));
const MIC: GK = [0, 28, -4, "fist"];

// ---------------------------------------------------------------- drawing helpers
function bigText(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  rot = 0,
  scale = 1,
  stroke = "#120c1c",
  lw = 18,
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);
  c.font = `900 ${size}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = lw;
  c.strokeStyle = stroke;
  c.strokeText(text, 0, 0);
  c.fillStyle = fill;
  c.fillText(text, 0, 0);
  c.restore();
}

function heart(c: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  c.moveTo(cx, cy + s);
  c.bezierCurveTo(cx - s * 1.6, cy - s * 0.2, cx - s * 0.7, cy - s * 1.2, cx, cy - s * 0.4);
  c.bezierCurveTo(cx + s * 0.7, cy - s * 1.2, cx + s * 1.6, cy - s * 0.2, cx, cy + s);
  c.closePath();
}

function brokenHeart(c: CanvasRenderingContext2D, cx: number, cy: number, s: number, split: number) {
  const zig: [number, number][] = [
    [cx, cy - s * 1.3],
    [cx + s * 0.22, cy - s * 0.55],
    [cx - s * 0.2, cy - s * 0.05],
    [cx + s * 0.2, cy + s * 0.4],
    [cx, cy + s * 1.2],
  ];
  for (const side of [-1, 1]) {
    c.save();
    c.translate(cx + side * split, cy + side * split * 0.2);
    c.rotate(side * split * 0.006);
    c.translate(-cx, -cy);
    c.beginPath();
    c.moveTo(zig[0][0], zig[0][1]);
    for (let i = 1; i < zig.length; i++) c.lineTo(zig[i][0], zig[i][1]);
    c.lineTo(cx + side * s * 3, cy + s * 1.2);
    c.lineTo(cx + side * s * 3, cy - s * 1.3);
    c.closePath();
    c.clip();
    c.beginPath();
    heart(c, cx, cy, s);
    c.fillStyle = "#ff3b5c";
    c.fill();
    c.save();
    c.clip();
    c.beginPath();
    heart(c, cx + s * 0.18, cy - s * 0.18, s);
    c.fillStyle = "#ff6d85";
    c.fill();
    c.restore();
    c.lineWidth = 12;
    c.strokeStyle = "#120c1c";
    c.lineJoin = "round";
    c.beginPath();
    heart(c, cx, cy, s);
    c.stroke();
    c.restore();
  }
}

function flash(c: CanvasRenderingContext2D, a: number, col = "255,255,255") {
  if (a <= 0.01) return;
  c.fillStyle = `rgba(${col},${clamp(a)})`;
  c.fillRect(0, 0, 1080, 1920);
}

// ================================================================= SCENE 1 – the hook (0 – 5 s)
const s1Host = (s: number): ActorFrame => ({
  x: kfLinear([[0, -560], [1.4, -200], [2.0, -150]], s),
  facing: 1,
  headTilt: kf([[0, 0], [1.9, 0], [2.2, -9], [2.9, -9], [3.2, 0]], s),
  armN: GH(s, [[1.2, 15, 98, "fist"], [1.9, 28, -4, "fist"]]),
  armF: G(s, [
    rest(1.8),
    [2.1, 34, -66], // "কল্পনা করো" – hand by the head
    [2.35, 40, -76],
    [2.6, 34, -66],
    [2.9, 30, 40],
    [3.15, 66, 18], // "সব বাঁশ" – wide sweep
    [3.75, 66, 18],
    [3.95, 82, -4, "point"], // "একাই কিনে নিলে" – point at him
    [4.9, 82, -4, "point"],
    [5.3, 15, 98],
  ]),
  propN: "mic",
  expr: expr(s, [[0, "normal"], [3.0, "smug"]]),
  eyeX: 0.7,
});

const s1Bablu = (s: number): ActorFrame => {
  const bounce = s > 3.0 && s < 3.85 ? 5 * (0.5 + 0.5 * Math.sin((s - 3) * 16)) : 4;
  const jumpK = s >= 4.1 && s <= 4.65 ? Math.sin((Math.PI * (s - 4.1)) / 0.55) : 0;
  const crouch =
    s < 3.8 ? bounce : s < 4.1 ? kf([[3.8, 4], [4.08, 24]], s) : s < 4.65 ? 0 : kf([[4.65, 24], [4.95, 4]], s);
  return {
    x: 190,
    facing: -1,
    crouch,
    lift: 78 * jumpK,
    tuck: 24 * jumpK,
    squash: s > 4.65 && s < 5 ? 0.07 * (1 - (s - 4.65) / 0.35) : 0,
    headTilt: kf([[1.0, 0], [1.2, 7], [1.4, 0], [2.0, -6], [2.8, -6], [3.0, 0]], s),
    expr: expr(s, [[0, "normal"], [1.9, "thinking"], [2.95, "happy"]]),
    eyeY: s > 2.0 && s < 2.9 ? -0.8 : undefined,
    eyeX: s > 2.0 && s < 2.9 ? 0.2 : undefined,
    mouthOpen: s > 4.3 ? 0.6 * Math.abs(Math.sin(s * 12)) : undefined,
    armN: G(s, [
      rest(2.9),
      [3.15, 38, 52],
      [3.3, 30, 57],
      [3.45, 40, 52],
      [3.6, 30, 57],
      [3.75, 40, 52], // greedy hand-rubbing
      [3.9, 36, 58],
      [4.3, 72, -24],
      [5.4, 72, -24],
    ]),
    armF: G(s, [
      rest(2.9),
      [3.15, 40, 50],
      [3.3, 32, 55],
      [3.45, 42, 50],
      [3.6, 32, 55],
      [3.75, 42, 50],
      [3.9, 38, 56],
      [4.3, 74, -8],
      [5.4, 74, -8],
    ]),
  };
};

const scene1: SceneDef = {
  name: "Hook – বাঁশের হাট",
  t0: 0,
  t1: 5.0,
  bg: bgMarket,
  cam: (s) => ({
    x: kf([[0, -420], [1.8, 20], [5, 30]], s),
    y: kf([[0, -300], [1.0, -330], [5, -335]], s),
    zoom: kf([[0, 0.8], [0.9, 1.42], [5, 1.5]], s),
  }),
  actors: [
    { id: "host", design: HOST, frame: s1Host, extraBlinks: [2.1] },
    { id: "bablu", design: BABLU, frame: s1Bablu, extraBlinks: [2.95, 4.3] },
  ],
  overlay: (c, s) => {
    flash(c, 0.9 * (1 - s / 0.18));
    if (s > 0.15) {
      const k = easeOutBack((s - 0.15) / 0.35);
      const wob = Math.sin(s * 9) * 0.012;
      c.save();
      c.translate(540, 300);
      c.rotate(-0.05 + wob);
      c.scale(k, k);
      c.fillStyle = "#d92b3a";
      c.beginPath();
      c.roundRect(-470, -150, 940, 300, 28);
      c.fill();
      c.lineWidth = 12;
      c.strokeStyle = "#120c1c";
      c.stroke();
      c.restore();
      bigText(c, "পৃথিবীর সবচেয়ে", 540, 245, 104, "#ffffff", -0.05 + wob, k);
      bigText(c, "বড় বাঁশ!", 540, 355, 124, "#ffe14d", -0.05 + wob, k);
    }
  },
};

// ================================================================= SCENE 2 – the build-up (5 – 14.2 s)
const crowdPos = { c1: -140, c2: -20, c3: 100, c4: 215 };

const s2Host = (s: number): ActorFrame => ({
  x: -300,
  facing: 1,
  headTilt: kf([[2.3, 0], [2.7, -10], [4.2, -10], [4.8, 0]], s),
  armN: GH(s, [MIC]),
  armF: G(s, [
    [0, 82, -4, "point"],
    [0.3, 15, 98],
    [0.7, 55, 25], // "তারপর সেই সব বাঁশ জোড়া দিয়ে"
    [1.2, 30, 20],
    [1.6, 55, 25],
    [2.1, 25, 60],
    [2.5, 72, -96, "point"], // "দানবীয় টাওয়ার" – up at the tower
    [4.3, 72, -96, "point"],
    [4.9, 50, -70], // "তিন গুণ লম্বা"
    [5.4, 52, -86],
    [5.7, 46, 18], // "দশ গুণ বেশি মোটা" – wide
    [6.6, 70, 14],
    [7.2, 15, 98],
  ]),
  propN: "mic",
  expr: expr(s, [[0, "normal"], [6.0, "smug"]]),
});

const s2Bablu = (s: number): ActorFrame => {
  const hip: GK = [2.1, 22, 68, "fist"];
  return {
    x: kfLinear([[0, 640], [1.7, 400]], s),
    facing: -1,
    gait: "strut",
    lean: kf([[1.7, 0], [2.2, -6]], s),
    headTilt: kf([[1.7, 0], [2.2, -8]], s),
    armN: GH(s, [rest(1.5), hip, [7.0, 22, 68, "fist"], [7.4, 46, -70], [7.7, 58, -78], [8.0, 46, -70], [8.3, 58, -78], [8.6, 46, -70], [9.0, 58, -78]]),
    armF: G(s, [rest(1.5), hip, [3.4, 22, 68, "fist"], [3.9, 34, -92, "fist"], [7.0, 34, -92, "fist"], [7.4, 15, 98]]),
    expr: expr(s, [[0, "normal"], [2.0, "smug"], [7.0, "happy"]]),
  };
};

function crowdFrame(id: string, s: number): ActorFrame {
  const base: ActorFrame = { x: 0, facing: 1 };
  const lookUp = kf([[0.7, 0], [1.6, -26]], s);
  const react = expr(s, [[0, "normal"], [0.5, "scared"], [1.0, "shocked"]]);
  switch (id) {
    case "c1":
      return {
        ...base,
        x: kfLinear([[0, -140], [0.9, -140], [1.5, -176]], s),
        expr: s < 0.5 ? "happy" : react,
        headTilt: lookUp,
        eyeY: s > 0.9 ? -1 : undefined,
        armN: G(s, [rest(0.8), [1.2, 22, -52], [9.5, 22, -52]]),
        armF: G(s, [rest(0.8), [1.25, 22, -50], [9.5, 22, -50]]),
        sweat: s > 2 ? 1 : 0,
      };
    case "c2":
      return {
        ...base,
        x: -20,
        expr: react,
        headTilt: lookUp,
        eyeY: s > 0.9 ? -1 : undefined,
        armN: G(s, [rest(0.9), [1.3, 46, -96, "point"], [9.5, 46, -96, "point"]]),
        armF: G(s, [rest(1.0), [1.5, 26, -36], [9.5, 26, -36]]),
      };
    case "c3":
      return {
        ...base,
        x: 100,
        expr: s < 2.3 ? react : "sad",
        headTilt: s < 3 ? lookUp : kf([[3, -26], [3.6, 8]], s),
        eyeY: s > 0.9 && s < 3 ? -1 : undefined,
        propN: s < 1.4 ? "icecream" : null,
        armN: G(s, [[0, 40, 45], [1.35, 40, 45], [1.7, 34, -60], [9.5, 34, -66]]),
        armF: G(s, [rest(1.5), [1.9, 34, -62], [9.5, 34, -68]]),
      };
    default:
      return {
        ...base,
        x: 215,
        expr: expr(s, [[0, "happy"], [0.6, "scared"], [1.0, "shocked"], [3, "happy"]]),
        headTilt: lookUp,
        eyeY: s > 0.9 ? -1 : undefined,
        propN: s > 1.3 ? "phone" : null,
        armN: G(s, [rest(0.9), [1.4, 40, -62], [9.5, 40, -62]]),
        mouthOpen: s > 3 ? 0.5 : undefined,
      };
  }
}

const scene2: SceneDef = {
  name: "Build-up – Paris & the bamboo tower",
  t0: 5.0,
  t1: 14.2,
  bg: bgParis(0.4, 3.4),
  cam: (s) => ({
    x: kf([[0, 60], [2.8, 60], [5.0, -70], [6.2, -70], [7.6, 0]], s),
    y: kf([[0, -320], [2.6, -320], [5.0, -1900], [6.2, -1900], [7.6, -300]], s),
    zoom: kf([[0, 1.15], [2.6, 1.15], [5.0, 0.3], [6.2, 0.3], [7.6, 1.0]], s),
    shake: s > 0.4 && s < 3.4 ? 7 * pulse(s, 0.4, 3.4) ** 0.5 : 0,
  }),
  actors: [
    { id: "host", design: HOST, frame: s2Host },
    ...(["c1", "c2", "c3", "c4"] as const).map((id, i): ActorDef => ({
      id,
      design: CROWD[i],
      frame: (s) => crowdFrame(id, s),
      extraBlinks: [3.2 + i * 0.4],
    })),
    { id: "bablu", design: BABLU, frame: s2Bablu, extraBlinks: [3.6] },
  ],
  worldFx: (c, s) => {
    // dropped ice-cream: gravity, bounce, splat
    if (s < 1.4) return;
    const dt = s - 1.4;
    const x0 = crowdPos.c3 + 38;
    const y0 = -206;
    const g = 2600;
    const fall = y0 + 0.5 * g * dt * dt;
    if (fall < -10) {
      c.save();
      c.translate(x0 + dt * 22, fall);
      c.rotate(dt * 5);
      c.beginPath();
      c.moveTo(-9, -2);
      c.lineTo(9, -2);
      c.lineTo(0, 36);
      c.closePath();
      c.fillStyle = "#e8b05f";
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = "#1c1424";
      c.stroke();
      c.beginPath();
      c.ellipse(0, -12, 13, 12, 0, 0, TAU);
      c.fillStyle = "#ff8fb8";
      c.fill();
      c.stroke();
      c.restore();
    } else {
      c.save();
      c.translate(x0 + 12, 0);
      c.beginPath();
      c.ellipse(0, -5, 34, 9, 0, 0, TAU);
      c.fillStyle = "#ff8fb8";
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = "#1c1424";
      c.stroke();
      c.beginPath();
      c.moveTo(30, -4);
      c.lineTo(66, 0);
      c.lineTo(32, 8);
      c.closePath();
      c.fillStyle = "#e8b05f";
      c.fill();
      c.stroke();
      c.restore();
    }
  },
  overlay: (c, s) => {
    // speed lines on the vertical tilt-up
    const a = pulse(s, 2.6, 5.0);
    if (a > 0.05) {
      c.strokeStyle = `rgba(255,255,255,${0.35 * a})`;
      c.lineWidth = 5;
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        const x = rand(i * 1.9) * 1080;
        const y0 = ((s * 1900 + rand(i) * 1900) % 2200) - 200;
        c.moveTo(x, y0);
        c.lineTo(x, y0 + 220);
      }
      c.stroke();
    }
    // "গোটা দুনিয়া" – little tag
    if (s > 6.6) {
      const k = easeOutBack((s - 6.6) / 0.3);
      bigText(c, "গোটা দুনিয়া!", 540, 260, 92, "#ffe14d", -0.04, k);
    }
  },
};

// ================================================================= SCENE 3 – the twist (14.2 – 22 s)
const s3Host = (s: number): ActorFrame => ({
  x: -330,
  facing: 1,
  armN: GH(s, [MIC]),
  armF: GH(s, [
    [0, -18, 86, "fist"],
    [4.1, -18, 86, "fist"],
    [4.5, 50, -62, "point"], // "ধারালো" – warning finger
    [6.0, 50, -62, "point"],
    [6.6, -18, 86, "fist"],
  ]),
  propN: "mic",
  expr: expr(s, [[0, "normal"], [5.0, "smug"]]),
  headTilt: kf([[0, 0], [2, 4], [5, -3]], s),
});

const s3Bablu = (s: number): ActorFrame => ({
  x: kfLinear([[0, -20], [5.2, -20], [7.0, -150]], s),
  facing: 1,
  gait: "walk",
  lean: s > 5.2 ? -8 : 0,
  crouch: kf([[4.8, 0], [5.4, 14]], s),
  headTilt: kf([[0, 0], [2.2, -6], [2.8, -22], [4.4, -22], [5.0, -4]], s),
  eyeY: s > 2.4 && s < 4.6 ? -0.9 : undefined,
  eyeX: s > 2.4 && s < 4.6 ? 0.6 : undefined,
  expr: expr(s, [[0, "normal"], [0.4, "thinking"], [3.6, "shocked"], [5.0, "scared"]]),
  sweat: s > 4.6 ? 1 : 0,
  shake: s > 5.0 ? 1.6 : 0,
  armN: GH(s, [
    rest(0.2),
    [0.7, 26, -36, "point"], // finger on chin – "ঠান্ডা মাথায় ভাবো"
    [2.0, 26, -36, "point"],
    [2.6, 15, 98],
    [3.5, 15, 98],
    [3.8, 46, -34], // hands freeze mid-air…
    [4.5, 46, -34],
    [4.9, 15, 98], // …then drop
    [5.3, -24, 88, "fist"], // "তোমার পেছন…" – both hands cover behind
  ]),
  armF: GH(s, [
    rest(0.2),
    [0.6, 18, 52, "fist"],
    [2.3, 18, 52, "fist"],
    [2.8, 15, 98],
    [3.5, 15, 98],
    [3.8, 50, -26],
    [4.5, 50, -26],
    [4.9, 15, 98],
    [5.3, -26, 86, "fist"],
  ]),
});

const scene3: SceneDef = {
  name: "Twist – red glitch",
  t0: 14.2,
  t1: 22.0,
  bg: bgTwist,
  cam: (s) => ({
    x: kf([[0, 0], [3, -40], [7.8, -85]], s),
    y: kf([[0, -1700], [3.2, -300], [7.8, -265]], s),
    zoom: kf([[0, 0.55], [3.2, 1.1], [7.8, 1.7]], s),
    shake: (s < 1 ? 3 : 0) + (s > 6.4 ? 5 * smooth((s - 6.4) / 1.2) : 0),
  }),
  actors: [
    { id: "host", design: HOST, frame: s3Host, extraBlinks: [4.4] },
    { id: "bablu", design: BABLU, frame: s3Bablu, extraBlinks: [3.65, 4.95] },
  ],
  glitch: (s) => {
    const spikes = Math.max(pulse(s, 2.1, 2.6) * 0.5, pulse(s, 4.3, 4.9) * 0.7, pulse(s, 5.9, 6.3) * 0.6);
    const ramp = s > 6.4 ? 0.3 + 0.7 * smooth((s - 6.4) / 1.4) : 0;
    return Math.max(s < 0.7 ? 1 - s / 0.7 : 0.1, spikes, ramp);
  },
  overlay: (c, s) => {
    c.fillStyle = `rgba(255,0,40,${0.12 + 0.05 * Math.sin(s * 6)})`;
    c.fillRect(0, 0, 1080, 1920);
    // the giant sharp bamboo tip looms down over him
    if (s > 3.8) {
      const d = easeIn(clamp((s - 3.8) / 3.5)) * 0.35 + smooth(clamp((s - 3.8) / 3.5)) * 0.65;
      const tipBase = -1700 + d * 1190;
      const cx = 430;
      c.fillStyle = `rgba(20,0,10,${0.55 * d})`;
      c.fillRect(0, 0, 1080, 1100 * d);
      c.save();
      c.translate(cx, tipBase);
      c.beginPath();
      c.moveTo(-340, 0);
      c.lineTo(0, 1150);
      c.lineTo(340, 0);
      c.closePath();
      c.fillStyle = "#5e8f3a";
      c.fill();
      c.beginPath();
      c.moveTo(0, 1150);
      c.lineTo(340, 0);
      c.lineTo(40, 0);
      c.closePath();
      c.fillStyle = "#3b6527";
      c.fill();
      c.beginPath();
      c.moveTo(-340, 0);
      c.lineTo(0, 1150);
      c.lineTo(340, 0);
      c.closePath();
      c.lineWidth = 12;
      c.strokeStyle = "#1c1424";
      c.stroke();
      c.fillStyle = "#3b6527";
      c.fillRect(-350, -80, 700, 80);
      c.strokeRect(-350, -80, 700, 80);
      c.restore();
    }
    // cut to white on the last beat
    if (s > 7.4) flash(c, (s - 7.4) / 0.4);
  },
};

// ================================================================= SCENE 4 – the punchline (22 – 28.6 s)
const s4Mitu = (s: number): ActorFrame => ({
  x: kfLinear([[0, -40], [0.5, -40], [1.0, -120], [3.5, -900]], s),
  facing: -1,
  gait: "strut",
  propN: "suitcase",
  expr: expr(s, [[0, "smug"], [1.0, "normal"]]),
  eyeX: 1,
  headTilt: -3,
});

const s4Bablu = (s: number): ActorFrame => ({
  x: kfLinear([[0, 150], [1.4, 150], [2.0, 100]], s),
  facing: -1,
  gait: "sad",
  crouch: kf([[0, 14], [0.8, 0]], s),
  kneel: kf([[2.3, 0], [3.1, 1]], s),
  lean: kf([[2.4, 0], [3.6, 14]], s),
  headTilt: kf([[0, 0], [1.0, 10], [2.6, 22], [3.6, 32]], s),
  expr: expr(s, [[0, "scared"], [0.6, "shocked"], [1.1, "sad"]]),
  sweat: s < 1.3 ? 1 : 0,
  tear: s > 3.0 ? 1 : 0,
  eyeX: 1,
  armN: GH(s, [
    [0, -24, 88, "fist"],
    [0.5, -24, 88, "fist"],
    [1.0, 80, -6], // reaching after her
    [2.5, 84, -4],
    [3.1, 84, -4],
    [3.9, 18, 28, "fist"], // hand on heart
  ]),
  armF: GH(s, [
    [0, -26, 86, "fist"],
    [0.5, -26, 86, "fist"],
    [1.2, 60, 10],
    [3.0, 40, 40],
    [3.9, 22, 44, "fist"],
  ]),
});

const s4Host = (s: number): ActorFrame => ({
  x: 430,
  facing: -1,
  armN: GH(s, [MIC]),
  armF: G(s, [
    [0, 15, 98],
    [2.2, 15, 98],
    [2.6, 50, 40], // "ভাইরে ভাই" – palms up
    [3.5, 50, 40],
    [3.9, 15, 98],
    [4.1, 15, 98],
    [4.3, 86, -6, "point"], // "তোমার ওই এক্স" – point at Bablu
    [5.0, 86, -6, "point"],
    [5.4, 46, 36], // shrug
    [6.4, 46, 36],
    [6.8, 15, 98],
  ]),
  propN: "mic",
  expr: expr(s, [[0, "normal"], [2.2, "smug"], [5.9, "happy"]]),
  headTilt: kf([[2.2, 0], [2.6, 6], [3.4, -4], [4.0, 0]], s),
  eyeX: 1,
});

const scene4: SceneDef = {
  name: "Punchline – ex walks away",
  t0: 22.0,
  t1: 28.6,
  bg: bgNight(true),
  cam: (s) => ({
    x: kf([[0, 190], [1.0, 190], [2.4, 70], [3.6, 90], [4.4, 190], [6.6, 200]], s),
    y: -300,
    zoom: kf([[0, 1.35], [3.6, 1.35], [6.6, 1.6]], s),
    shake: s > 3.1 && s < 3.4 ? 8 : 0,
  }),
  actors: [
    { id: "mitu", design: MITU, frame: s4Mitu },
    { id: "bablu", design: BABLU, frame: s4Bablu, extraBlinks: [1.1, 3.1] },
    { id: "host", design: HOST, frame: s4Host, extraBlinks: [4.2] },
  ],
  overlay: (c, s, t) => {
    c.fillStyle = "rgba(20,30,90,0.12)";
    c.fillRect(0, 0, 1080, 1920);
    drawRain(c, 1080, 1920, t, 1);
    if (s > 3.2) {
      const a = s - 3.2;
      const k = easeOutBack(a / 0.3);
      const shake = a < 0.5 ? (rand(Math.floor(t * 40)) - 0.5) * 16 : 0;
      c.save();
      c.translate(shake, shake * 0.5);
      brokenHeart(c, 540, 280, 120 * k, 10 + Math.min(a, 1.2) * 22);
      bigText(c, "EMOTIONAL", 540, 520, 128, "#ffffff", -0.05, k, "#120c1c", 22);
      bigText(c, "DAMAGE", 540, 650, 150, "#ffe14d", -0.05, k, "#120c1c", 24);
      c.restore();
    }
  },
};

// ================================================================= SCENE 5 – whisper to camera (28.6 – 31.6 s)
const s5Host = (s: number): ActorFrame => ({
  x: 0,
  facing: 1,
  view: "front",
  armN: GH(s, [
    [0, 15, 98],
    [0.15, -33, -42, "point"], // finger to lips: "shhh"
    [1.2, -33, -42, "point"],
    [1.6, 58, -72, "point"], // "মেনশন করো"
    [2.0, 54, -78, "point"],
    [2.3, 58, -72, "point"],
  ]),
  armF: GH(s, [[0, 30, 56, "fist"]]),
  propF: "mic",
  expr: expr(s, [[0, "smug"], [2.1, "happy"]]),
  headTilt: kf([[0, 0], [1.9, 0], [2.3, 7]], s),
  eyesShut: s > 2.25 && s < 2.5,
  eyeX: 0,
  eyeY: 0,
  scale: 1,
});

const s5Bablu = (s: number): ActorFrame => ({
  x: -225,
  facing: 1,
  scale: 0.7,
  kneel: 1,
  lean: 14 + Math.sin(s * 9) * 2.5,
  headTilt: 32,
  expr: "sad",
  tear: 1,
  armN: GH(s, [[0, 18, 28, "fist"]]),
  armF: GH(s, [[0, 22, 44, "fist"]]),
});

const scene5: SceneDef = {
  name: "Whisper to the viewer",
  t0: 28.6,
  t1: 31.6,
  bg: bgNight(true),
  cam: (s) => ({ x: -40, y: -250, zoom: kf([[0, 2.0], [3, 2.35]], s) }),
  actors: [
    { id: "bablu", design: BABLU, frame: s5Bablu },
    { id: "host", design: HOST, frame: s5Host, extraBlinks: [1.3] },
  ],
  overlay: (c, s, t) => {
    c.fillStyle = "rgba(20,30,90,0.12)";
    c.fillRect(0, 0, 1080, 1920);
    drawRain(c, 1080, 1920, t, 0.45);
    if (s > 1.2) {
      const k = easeOutBack((s - 1.2) / 0.3);
      bigText(c, "কমেন্টে মেনশন করো!", 540, 300, 96, "#ffe14d", -0.03, k, "#120c1c", 20);
    }
  },
};

// ================================================================= episode
export const EPISODE: Episode = {
  title: "বাঁশের থিওরি",
  duration: 31.6,
  lines: EPISODE_LINES,
  scenes: [scene1, scene2, scene3, scene4, scene5],
  sfx: [
    { t: 0.02, kind: "whoosh" },
    { t: 0.16, kind: "pop" },
    { t: 4.1, kind: "whoosh" },
    { t: 4.66, kind: "thud", vol: 1.2 },
    { t: 5.4, kind: "rumble" },
    { t: 6.1, kind: "gasp" },
    { t: 6.4, kind: "click" },
    { t: 6.8, kind: "splat" },
    { t: 10.2, kind: "whoosh" },
    { t: 11.6, kind: "pop" },
    { t: 14.2, kind: "glitch" },
    { t: 16.3, kind: "glitch" },
    { t: 18.5, kind: "riser" },
    { t: 18.6, kind: "glitch" },
    { t: 20.0, kind: "glitch" },
    { t: 22.0, kind: "impact", vol: 1.3 },
    { t: 22.5, kind: "wheels" },
    { t: 25.2, kind: "crack", vol: 1.2 },
    { t: 25.0, kind: "thud" },
    { t: 30.9, kind: "ding" },
  ],
};

// ================================================================= 9 s movement test (one character)
const testLines: Line[] = [
  { id: "T1", actor: "voice", t0: 3.2, t1: 5.0, text: "ধরো, পৃথিবীর *সব বাঁশ* এখন তোমার!", pitch: 0.8 },
  { id: "T2", actor: "bablu", t0: 7.6, t1: 9.0, text: "*আমার!* সব বাঁশ *আমার!*", pitch: 1.1, amp: 1.2 },
];

const testBablu = (s: number): ActorFrame => {
  const x = kfLinear([[0, -470], [1.3, -470], [3.0, -80], [3.7, -80], [4.3, -135], [4.9, -135], [5.0, -130], [5.9, 380], [6.1, 400]], s);
  const run = s > 5.0 && s < 6.0;
  const jumpK = s >= 6.2 && s <= 6.8 ? Math.sin((Math.PI * (s - 6.2)) / 0.6) : 0;
  const crouch = s < 5.9 ? 0 : s < 6.2 ? kf([[5.9, 0], [6.18, 26]], s) : s < 6.8 ? 0 : kf([[6.8, 24], [7.1, 0]], s);
  return {
    x: x > 400 ? 400 : x,
    facing: 1,
    gait: run ? "run" : "walk",
    crouch,
    lift: 82 * jumpK,
    tuck: 26 * jumpK,
    squash: s > 6.8 && s < 7.1 ? 0.08 * (1 - (s - 6.8) / 0.3) : 0,
    expr: expr(s, [[0, "normal"], [3.25, "shocked"], [4.9, "angry"], [6.1, "happy"], [7.0, "happy"]]),
    sweat: s > 3.4 && s < 4.9 ? 1 : 0,
    mouthOpen: s > 6.9 && s < 7.55 ? 0.35 + 0.25 * Math.sin(s * 14) : undefined,
    headTilt: s > 3.3 && s < 4.4 ? -8 : s > 3.3 ? 0 : 0,
    lean: s > 3.3 && s < 4.4 ? -9 : 0,
    armN: G(s, [
      rest(3.2),
      [3.55, 44, -26],
      [4.4, 44, -26],
      [4.8, 15, 98],
      [7.55, 15, 98],
      [7.9, 62, -74, "fist"], // "আমার!" fist pump
      [8.2, 40, -40, "fist"],
      [8.5, 62, -74, "fist"],
      [9.2, 30, 10, "fist"],
    ]),
    armF: G(s, [rest(3.2), [3.5, 48, -18], [4.4, 48, -18], [4.8, 15, 98]]),
  };
};

export const MOVEMENT_TEST: Episode = {
  title: "Movement test",
  duration: 9.4,
  lines: testLines,
  scenes: [
    {
      name: "Movement test – idle → walk → shock → run → jump → speak",
      t0: 0,
      t1: 9.4,
      bg: bgMarket,
      cam: (s) => {
        const f = testBablu(s - 0.06);
        return { x: f.x + 70, y: -320, zoom: kf([[0, 1.2], [4.8, 1.15], [6.0, 1.05], [7.6, 1.3], [9.4, 1.5]], s) };
      },
      actors: [{ id: "bablu", design: BABLU, frame: testBablu, extraBlinks: [3.3] }],
    },
  ],
  sfx: [
    { t: 3.2, kind: "gasp" },
    { t: 5.0, kind: "whoosh" },
    { t: 6.2, kind: "whoosh" },
    { t: 6.8, kind: "thud" },
  ],
};

export { easeOut };
