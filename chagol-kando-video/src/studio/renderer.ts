import type { CharacterId, MotionType, Scene } from "../data/project";

type Ctx = CanvasRenderingContext2D;
const INK = "#352a25";
const CREAM = "#f3e5c8";
const SHADOW = "#cbb486";

function path(c: Ctx, d: string, fill: string, stroke = INK, width = 3) {
  const p = new Path2D(d);
  c.fillStyle = fill;
  c.fill(p);
  if (width) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke(p);
  }
}

function ellipse(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  stroke = "",
  width = 2.5,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}

function line(c: Ctx, points: number[], color = INK, width = 3) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}

function rect(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke = "",
  sw = 2,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = sw;
    c.stroke();
  }
}

function text(
  c: Ctx,
  content: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  options: { outline?: boolean; align?: CanvasTextAlign; weight?: number } = {},
) {
  c.font = `${options.weight ?? 800} ${size}px "Noto Sans Bengali", "Inter", sans-serif`;
  c.textAlign = options.align ?? "center";
  c.textBaseline = "middle";
  if (options.outline) {
    c.lineWidth = size * 0.17;
    c.strokeStyle = "#302920";
    c.lineJoin = "round";
    c.strokeText(content, x, y);
  }
  c.fillStyle = fill;
  c.fillText(content, x, y);
}

function jointedLimb(
  c: Ctx,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  color: string,
  width: number,
) {
  const shade =
    color === CREAM
      ? SHADOW
      : color === "#bf8254" || color === "#bc8b66"
        ? "#946044"
        : color === "#e78a54"
          ? "#bc613d"
          : "#244347";
  line(c, [ax, ay, bx, by, cx, cy], INK, width + 4);
  line(c, [ax, ay, bx, by, cx, cy], color, width);
  line(
    c,
    [bx + width * 0.2, by + 3, cx + width * 0.2, cy - 3],
    shade,
    width * 0.25,
  );
}

// A fixed-length two-bone rig keeps knees and elbows attached during travel.
function ik(
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  length: number,
  bend = 1,
) {
  const dx = tx - ax,
    dy = ty - ay;
  const d = Math.min(Math.hypot(dx, dy), length * 1.98);
  const angle = Math.atan2(dy, dx) + Math.acos(d / (length * 2)) * bend;
  return [ax + Math.cos(angle) * length, ay + Math.sin(angle) * length];
}

export interface CharacterOptions {
  motion?: MotionType;
  expression?: string;
  blink?: boolean;
  speaking?: boolean;
  cuffs?: boolean;
  phone?: boolean;
  box?: boolean;
  intensity?: number;
  back?: boolean;
  side?: boolean;
  guides?: boolean;
  price?: boolean;
}

function goatProfile(c: Ctx, x: number, y: number, scale: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  ellipse(c, 0, -1, 104, 10, "#5d442d30");
  for (const [i, hip] of [-65, 47, -45, 67].entries()) {
    jointedLimb(
      c,
      hip,
      -125,
      hip + (i % 2 ? -8 : 8),
      -62,
      hip + 3,
      -12,
      i < 2 ? SHADOW : CREAM,
      14,
    );
    path(
      c,
      `M ${hip - 7} -18 L ${hip + 12} -18 L ${hip + 17} -2 L ${hip - 9} -2 Z`,
      "#49413a",
      INK,
      2,
    );
  }
  path(c, "M -89 -161 Q -113 -194 -97 -210 Q -98 -187 -78 -180 Z", CREAM);
  path(
    c,
    "M -91 -175 Q -70 -209 -3 -203 Q 62 -201 82 -170 Q 99 -121 49 -101 Q -14 -82 -72 -109 Q -99 -129 -91 -175 Z",
    CREAM,
  );
  path(
    c,
    "M 51 -194 Q 94 -172 80 -136 Q 54 -99 -14 -100 L -47 -115 Q 47 -100 51 -194 Z",
    SHADOW,
    INK,
    0,
  );
  path(
    c,
    "M 35 -141 Q 11 -198 39 -254 L 62 -270 L 92 -243 L 74 -193 L 79 -157 Q 63 -132 35 -141 Z",
    CREAM,
  );
  path(
    c,
    "M 67 -258 L 90 -244 L 74 -193 L 79 -157 L 64 -145 L 57 -186 Z",
    SHADOW,
    INK,
    0,
  );
  path(c, "M 56 -307 Q 27 -356 43 -374 Q 37 -346 70 -322 Z", "#b79b68");
  path(c, "M 69 -308 Q 53 -347 67 -363 Q 61 -341 84 -316 Z", "#9d865b");
  path(
    c,
    "M 44 -309 Q 64 -330 86 -311 Q 100 -294 95 -275 L 121 -255 Q 127 -240 114 -232 L 88 -224 Q 60 -224 55 -247 L 46 -271 Z",
    CREAM,
  );
  path(
    c,
    "M 76 -318 Q 101 -301 95 -275 L 120 -254 L 113 -243 L 90 -246 L 77 -266 Z",
    SHADOW,
    INK,
    0,
  );
  path(c, "M 48 -303 Q 12 -310 15 -283 Q 16 -253 38 -245 L 57 -283 Z", CREAM);
  path(c, "M 43 -294 Q 25 -295 25 -281 Q 24 -265 36 -258 Z", "#d2a68b", INK, 0);
  eye(c, 78, -285, t, { expression: "Smug", blink: false }, true, 1);
  ellipse(c, 115, -252, 3, 2, "#746349");
  path(c, "M 99 -239 Q 110 -235 120 -243", CREAM, INK, 2.5);
  path(
    c,
    "M 88 -226 L 87 -209 L 94 -214 L 98 -200 L 107 -229 Z",
    CREAM,
    INK,
    2.2,
  );
  path(c, "M 24 -228 L 76 -211 L 80 -195 L 21 -210 Z", "#cf4e36");
  line(c, [64, -204, 65, -191], "#b88d3d", 2);
  path(
    c,
    "M 58 -191 Q 65 -203 72 -190 L 76 -179 L 55 -179 Z",
    "#dcae48",
    "#8b6a34",
    2,
  );
  ellipse(c, 65, -177, 3, 3, "#8b6a34");
  c.restore();
}

function humanProfile(
  c: Ctx,
  id: "ifat" | "matiur",
  x: number,
  y: number,
  scale: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const ifat = id === "ifat",
    skin = ifat ? "#bf8254" : "#bc8b66",
    cloth = ifat ? "#e78a54" : "#3b5662";
  ellipse(c, 3, -1, 44, 8, "#3b332830");
  for (let i = 0; i < 2; i++) {
    const lx = i ? 7 : -11;
    jointedLimb(
      c,
      lx,
      -118,
      lx + (i ? 7 : -6),
      -66,
      lx + 1,
      -13,
      ifat ? "#2c4f4d" : "#344b55",
      20,
    );
    path(
      c,
      `M ${lx - 10} -18 L ${lx + 11} -18 Q ${lx + 15} -7 ${lx + 29} -5 L ${lx + 29} -1 L ${lx - 11} -1 Z`,
      ifat ? "#f3e4c7" : "#322f2d",
      INK,
      2.3,
    );
  }
  jointedLimb(c, -17, -185, -28, -151, -25, -118, ifat ? skin : cloth, 15);
  drawHand(c, -25, -118, skin);
  path(
    c,
    "M -21 -200 Q -3 -213 16 -198 L 31 -163 L 19 -151 L 15 -117 Q -8 -107 -29 -120 L -25 -160 Z",
    cloth,
  );
  path(
    c,
    "M 17 -195 L 31 -163 L 19 -151 L 15 -117 L 1 -115 L 4 -175 Z",
    ifat ? "#bc613d" : "#273e4a",
    INK,
    0,
  );
  path(
    c,
    "M 4 -211 L 17 -204 L 20 -172 L 7 -183 Z",
    ifat ? "#f0dfbb" : "#eee9d7",
    INK,
    2,
  );
  if (ifat) {
    path(c, "M 10 -205 L 23 -190 L 15 -182 L 9 -192 Z", "#f4b078", INK, 1.5);
    path(
      c,
      "M -17 -180 l 8 -2 l -3 8 l -7 -3 Z M -9 -144 l 8 -2 l -3 8 l -7 -3 Z",
      "#f2ba7b",
      "#b3653f",
      1,
    );
  } else {
    path(
      c,
      "M 13 -207 L 28 -187 L 16 -177 L 20 -170 L 6 -146 Z",
      "#4c6770",
      INK,
      2,
    );
    path(c, "M 14 -196 L 20 -190 L 19 -169 L 14 -179 Z", "#ad644e", INK, 1.3);
  }
  jointedLimb(
    c,
    6,
    -188,
    23,
    -153,
    17,
    -119,
    ifat ? skin : cloth,
    ifat ? 14 : 20,
  );
  if (ifat) jointedLimb(c, 6, -188, 13, -173, 15, -169, cloth, 22);
  drawHand(c, 17, -119, skin);
  path(c, "M -7 -228 L 11 -231 L 13 -207 L -5 -203 Z", skin);
  path(
    c,
    "M -25 -267 Q -30 -296 -5 -300 Q 24 -305 31 -280 L 28 -262 L 43 -250 L 29 -246 L 28 -230 Q 21 -212 8 -213 L -13 -226 Z",
    skin,
    INK,
    2.5,
  );
  path(
    c,
    "M 15 -295 Q 33 -286 28 -263 L 43 -250 L 29 -246 L 28 -230 L 14 -219 L 13 -244 Z",
    ifat ? "#985e3c" : "#966a50",
    INK,
    0,
  );
  ellipse(c, -12, -251, 7, 11, skin, INK, 2);
  if (ifat) {
    path(
      c,
      "M -22 -247 L -31 -270 Q -42 -292 -26 -300 Q -36 -313 -12 -313 Q 8 -334 25 -308 Q 42 -306 31 -281 L 21 -279 L 16 -292 Q 1 -281 -17 -287 L -17 -259 Z",
      "#292a27",
    );
    path(
      c,
      "M 6 -274 L 29 -274 L 27 -259 Q 15 -252 8 -260 Z",
      "#273b38",
      INK,
      2.5,
    );
    line(c, [-13, -267, 7, -267], INK, 3);
    line(c, [12, -271, 21, -270], "#66827a", 2);
    line(c, [8, -283, 25, -286], INK, 2.8);
  } else {
    path(
      c,
      "M -22 -244 Q -36 -268 -24 -288 L -13 -294 L -16 -271 L -16 -248 Z",
      "#6b6d60",
      INK,
      2,
    );
    eye(c, 17, -266, 0, { expression: "Joy", blink: false }, false, 1);
    rect(c, 3, -278, 28, 23, 5, "#ffffff05", "#303c3b", 3);
    line(c, [-14, -271, 3, -270], "#303c3b", 2.5);
    line(c, [2, -285, 20, -284], "#93694e", 1.1);
  }
  path(c, "M 17 -233 Q 23 -228 29 -233", skin, INK, 2);
  c.restore();
}

function eye(
  c: Ctx,
  x: number,
  y: number,
  t: number,
  opts: CharacterOptions,
  goat = false,
  side = 1,
) {
  const blinking =
    opts.blink !== false && (t + (side < 0 ? 0.012 : 0)) % 3.35 > 3.275;
  const scared = /bad|denial|Surprised|Fear/i.test(opts.expression ?? "");
  const sad = /devastated|Sad/i.test(opts.expression ?? "");
  const joyful = /Joy|last laugh/i.test(opts.expression ?? "");
  const determined = /Determined/i.test(opts.expression ?? "");
  const intensity = (opts.intensity ?? 72) / 72;
  const eyeH = blinking
    ? 0.9
    : scared
      ? 8 + intensity * 2
      : joyful
        ? 4.5
        : goat
          ? 6.1
          : sad
            ? 4.2
            : 6.8;
  ellipse(c, x, y, goat ? 14.5 : 9, eyeH, "#fff6dc", INK, goat ? 2.3 : 1.7);
  if (!blinking) {
    ellipse(
      c,
      x + (goat ? 2 : 0),
      y,
      goat ? 5 : 3,
      eyeH * 0.85,
      goat ? "#b5a34e" : "#47352d",
    );
    if (goat) rect(c, x - 4, y - 1.5, 12, 3, 1, INK);
    else ellipse(c, x + 1, y - 1.5, 1.1, 1.4, "#fff7df");
  }
  if (goat && !scared) {
    path(
      c,
      `M ${x - 15} ${y - 6} Q ${x} ${y - 5 + side * 2} ${x + 15} ${y - 3}`,
      CREAM,
      INK,
      2,
    );
  }
  const eyebrowY =
    y -
    (scared
      ? 14 + intensity * 4
      : joyful
        ? 15 + intensity * 2
        : determined
          ? 11 - intensity * 2
          : 11 + intensity * 2);
  if (sad)
    line(c, [x - 9, eyebrowY + side * 3, x + 8, eyebrowY - side * 3], INK, 3);
  else if (determined)
    line(
      c,
      [x - 10, eyebrowY - side * 4, x + 9, eyebrowY + side * 4],
      INK,
      3.5,
    );
  else
    line(
      c,
      [x - 10, eyebrowY - side * 2, x + 9, eyebrowY + side * (goat ? 3.8 : 2)],
      INK,
      goat ? 4 : 3,
    );
}

export function drawGoat(
  c: Ctx,
  x: number,
  ground: number,
  scale: number,
  t: number,
  opts: CharacterOptions = {},
) {
  if (opts.side) {
    goatProfile(c, x, ground, scale, t);
    return;
  }
  c.save();
  c.translate(x, ground);
  c.scale(scale * (opts.side ? 0.78 : 1), scale);
  const moving = opts.motion === "Walk" || opts.motion === "Run";
  const cycle = t * (opts.motion === "Run" ? 10 : 5.5);
  const jump = opts.motion === "Jump" ? Math.max(0, Math.sin(t * 2.5)) * 76 : 0;
  const breathe = Math.sin(t * 2.5) * (1 + (opts.intensity ?? 72) / 100);
  const bob = moving ? Math.cos(cycle * 2) * 2.5 : breathe;
  ellipse(c, 25, -1, 103 - jump * 0.28, 14 - jump * 0.025, "#5d442d35");
  c.translate(0, -jump);
  // Far legs sit behind the body, with their own offset foot plants.
  for (const [i, hip] of [-46, 57, -25, 78].entries()) {
    const phase = cycle + i * Math.PI * 0.85;
    const stride = moving ? Math.cos(phase) * 23 : 0;
    const lift = moving
      ? Math.max(0, Math.sin(phase)) * (opts.motion === "Run" ? 29 : 16)
      : 0;
    const knee = ik(
      hip,
      -115 + bob,
      hip + stride,
      -13 - lift,
      55,
      i % 2 ? 1 : -1,
    );
    jointedLimb(
      c,
      hip,
      -115 + bob,
      knee[0],
      knee[1],
      hip + stride,
      -13 - lift,
      i < 2 ? SHADOW : CREAM,
      i < 2 ? 13 : 15,
    );
    if (lift < 1 && jump < 2)
      ellipse(c, hip + stride, -0.5, 12, 2, "#45372755");
    path(
      c,
      `M ${hip + stride - 10} ${-18 - lift} L ${hip + stride + 7} ${-19 - lift} L ${hip + stride + 11} ${-2 - lift} L ${hip + stride - 13} ${-2 - lift} Z`,
      "#49413a",
      INK,
      2.2,
    );
    line(
      c,
      [hip + stride, -13 - lift, hip + stride - 1, -3 - lift],
      "#786d5a",
      1.6,
    );
    if (opts.guides) {
      ellipse(c, hip, -115 + bob, 4, 4, "#ff7f54");
      ellipse(c, knee[0], knee[1], 4, 4, "#ff7f54");
    }
  }
  c.save();
  c.translate(0, bob);
  c.save();
  c.translate(94, -157);
  c.rotate(-0.4 + Math.sin(t * 4) * 0.16);
  path(c, "M 0 0 Q 45 -35 27 -51 Q 27 -27 9 -17 Z", CREAM);
  c.restore();
  path(
    c,
    "M -67 -187 Q -34 -215 25 -203 Q 88 -208 102 -165 Q 110 -117 70 -97 Q 15 -80 -39 -105 Q -75 -126 -67 -187 Z",
    CREAM,
  );
  path(
    c,
    "M 70 -195 Q 110 -163 93 -129 Q 69 -88 13 -100 L -21 -114 Q 66 -108 70 -195 Z",
    SHADOW,
    INK,
    0,
  );
  path(
    c,
    "M -55 -153 Q -76 -193 -56 -237 L -9 -243 Q 23 -220 24 -170 L 5 -127 Q -38 -116 -55 -153 Z",
    CREAM,
  );
  path(
    c,
    "M -10 -242 Q 23 -218 24 -171 L 7 -133 L -6 -145 Q 6 -193 -10 -242 Z",
    SHADOW,
    INK,
    0,
  );
  c.save();
  c.translate(-22, -235);
  c.rotate(
    Math.sin(t * 1.4) * 0.025 +
      (opts.motion === "Act" ? Math.sin(t * 1.5) * 0.13 : 0),
  );
  if (opts.back) {
    path(
      c,
      "M -27 -66 Q -49 -112 -34 -128 Q -37 -98 -13 -78 Z M 19 -77 Q 36 -115 23 -132 Q 47 -115 36 -67 Z",
      "#b79b68",
    );
    path(
      c,
      "M -28 -63 Q -77 -77 -98 -51 Q -94 -15 -72 -18 L -26 -43 Z M 25 -63 Q 77 -77 96 -51 Q 93 -15 71 -18 L 25 -43 Z",
      CREAM,
    );
    path(c, "M -33 -67 Q -7 -97 29 -66 L 35 -5 Q 0 22 -39 -6 Z", CREAM);
    path(c, "M 5 -75 Q 34 -81 35 -30 L 21 1 L 12 -25 Z", SHADOW, INK, 0);
  } else {
    // Horns, long ears, and asymmetric brows lock the character silhouette.
    path(c, "M -29 -67 Q -56 -121 -37 -132 Q -43 -100 -15 -80 Z", "#b79b68");
    path(c, "M 22 -76 Q 37 -119 21 -135 Q 49 -127 39 -67 Z", "#b79b68");
    line(c, [-32, -90, -39, -96], "#826e4b", 2);
    line(c, [31, -98, 39, -94], "#826e4b", 2);
    c.save();
    c.translate(-31, -62);
    c.rotate(Math.sin(t * 2.2) * 0.025);
    path(c, "M 0 0 Q -39 -15 -72 4 Q -84 16 -62 45 Q -49 58 -26 26 Z", CREAM);
    path(c, "M -12 3 Q -46 -3 -62 9 Q -56 31 -47 36 Z", "#d2a68b", INK, 0);
    c.restore();
    c.save();
    c.translate(30, -63);
    c.rotate(-Math.sin(t * 2.2 + 0.5) * 0.025);
    path(c, "M 0 0 Q 37 -14 70 2 Q 86 13 66 43 Q 51 59 27 28 Z", CREAM);
    path(c, "M 12 2 Q 43 -2 62 8 Q 60 25 49 37 Z", "#d2a68b", INK, 0);
    c.restore();
    path(
      c,
      "M -34 -74 Q -6 -92 27 -77 Q 48 -49 29 -8 L 24 22 Q 0 42 -25 22 L -31 -8 Q -48 -43 -34 -74 Z",
      CREAM,
    );
    path(
      c,
      "M 16 -79 Q 44 -58 31 -15 L 24 19 L 8 29 L 9 -22 Z",
      SHADOW,
      INK,
      0,
    );
    path(
      c,
      "M -17 -83 L -23 -94 L -7 -87 L -2 -97 L 7 -86 L 20 -91 L 23 -79 Z",
      CREAM,
      INK,
      2.3,
    );
    eye(c, -18, -44, t + 0.2, opts, true, -1);
    const wink = opts.cuffs && t % 5 > 4.2;
    eye(c, 18, -43, wink ? 3.29 : t + 0.2, opts, true, 1);
    path(
      c,
      "M -24 2 Q 0 -10 24 3 L 19 25 Q 0 40 -20 23 Z",
      "#e2d0aa",
      INK,
      2.5,
    );
    ellipse(c, -8, 5, 3.1, 2.2, "#746349");
    ellipse(c, 9, 5, 3.1, 2.2, "#746349");
    const chew = Math.sin(t * 4.5) * (1 + (opts.intensity ?? 72) / 100);
    const sad = /devastated|Sad/i.test(opts.expression ?? "");
    const joyful = /Joy|last laugh/i.test(opts.expression ?? "");
    path(
      c,
      `M -14 ${18 + chew} Q 0 ${sad ? 9 + chew : 27 + chew + (joyful ? 4 : 0)} 17 ${16 + chew}`,
      "#e2d0aa",
      INK,
      2.8,
    );
    line(c, [17, 16 + chew, 21, 11 + chew], INK, 2);
    path(
      c,
      "M -12 31 L -8 53 L -2 47 L 3 63 L 11 48 L 17 30 Z",
      CREAM,
      INK,
      2.3,
    );
    line(c, [-16, -5, -24, -1], SHADOW, 2);
    line(c, [16, -4, 24, -1], "#ab956c", 2);
    // A small blade of grass makes the non-speaking chew unmistakable.
    path(
      c,
      "M 15 20 Q 42 7 48 15 Q 29 13 19 23 M 22 20 L 43 26 L 47 21 Z",
      "#6c803b",
      "#52692e",
      1.5,
    );
  }
  c.restore();
  path(
    c,
    "M -61 -205 Q -22 -188 16 -204 L 20 -187 Q -20 -174 -61 -188 Z",
    "#ce4a35",
  );
  line(c, [-53, -191, 12, -190], "#f08853", 2);
  if (!opts.back) {
    c.save();
    c.translate(21, -190);
    c.rotate(Math.sin(t * 2.3 + 0.3) * 0.15);
    line(c, [0, 0, 5, 15], "#b88d3d", 2);
    path(c, "M -1 17 Q 5 7 11 17 L 15 28 L -5 28 Z", "#dcae48", "#8b6a34", 2);
    ellipse(c, 5, 30, 3, 3, "#8b6a34");
    c.restore();
  }
  c.save();
  c.translate(-17, -184);
  c.rotate(Math.sin(t * 2.3) * 0.13);
  if (opts.cuffs) {
    ellipse(c, -11, 36, 14, 18, "#b1bfc0", "#36464b", 3);
    ellipse(c, -11, 36, 8, 12, "#d8c193", "#36464b", 2);
    line(c, [2, 34, 9, 27, 15, 34, 22, 27], "#687c80", 4);
    ellipse(c, 31, 34, 14, 18, "#b1bfc0", "#36464b", 3);
    ellipse(c, 31, 34, 8, 12, "#d8c193", "#36464b", 2);
  } else if (opts.price !== false) {
    line(c, [0, 0, 0, 20], "#ead396", 3);
    path(
      c,
      "M -40 21 L 29 17 L 40 29 L 39 59 L -40 61 Z",
      "#d94a35",
      "#6c3028",
      2.5,
    );
    text(c, "১৫ লাখ", 0, 42, 19, "#fff2d2", { weight: 900 });
    ellipse(c, 28, 27, 2, 2, "#e9b56f");
  }
  c.restore();
  c.restore();
  c.restore();
}

function drawHand(
  c: Ctx,
  x: number,
  y: number,
  skin: string,
  pose: "normal" | "peace" | "phone" = "normal",
) {
  c.save();
  c.translate(x, y);
  if (pose === "peace") {
    path(
      c,
      "M -8 9 L -12 -5 L -11 -23 Q -8 -27 -6 -22 L -3 -9 L 2 -28 Q 5 -32 8 -27 L 7 -7 Q 19 -11 17 -2 L 11 14 L -2 18 Z",
      skin,
      INK,
      2,
    );
    line(c, [-3, -2, 3, 6, 9, -1], "#9d6547", 1.5);
  } else {
    path(
      c,
      "M -8 -8 Q -13 0 -7 11 L -2 16 L 6 13 L 11 3 L 8 -9 Z",
      skin,
      INK,
      2,
    );
    line(c, [-5, 3, -3, 10], "#976044", 1);
    line(c, [0, 3, 1, 10], "#976044", 1);
  }
  c.restore();
}

export function drawHuman(
  c: Ctx,
  id: "ifat" | "matiur",
  x: number,
  ground: number,
  scale: number,
  t: number,
  opts: CharacterOptions = {},
) {
  if (opts.side) {
    humanProfile(c, id, x, ground, scale);
    return;
  }
  c.save();
  c.translate(x, ground);
  c.scale(scale * (opts.side ? 0.82 : 1), scale);
  const ifat = id === "ifat";
  const skin = ifat ? "#bf8254" : "#bc8b66";
  const skinShadow = ifat ? "#985e3c" : "#966a50";
  const moving = opts.motion === "Walk" || opts.motion === "Run";
  const run = opts.motion === "Run";
  const cycle = t * (run ? 11 : 5.5);
  const jumpPhase = Math.sin(t * 2.4);
  const jump = opts.motion === "Jump" ? Math.max(0, jumpPhase) * 88 : 0;
  let bob = moving ? Math.cos(cycle * 2) * 2.5 : Math.sin(t * 2.2) * 1.1;
  if (opts.motion === "Jump" && jumpPhase < 0) bob += Math.abs(jumpPhase) * 9;
  ellipse(c, 6, -1, 49 - jump * 0.2, 8, "#3b332838");
  c.translate(0, -jump);
  if (opts.box) c.rotate(0.045);
  const trouser = ifat ? "#2c4f4d" : "#344b55";
  for (let i = 0; i < 2; i++) {
    const hip = i === 0 ? -17 : 17;
    const phase = cycle + i * Math.PI;
    const tx = hip + (moving ? Math.cos(phase) * (run ? 34 : 24) : 0);
    const lift = moving ? Math.max(0, Math.sin(phase)) * (run ? 42 : 20) : 0;
    const knee = ik(hip, -116 + bob, tx, -13 - lift, 55, i === 0 ? 1 : -1);
    jointedLimb(
      c,
      hip,
      -116 + bob,
      knee[0],
      knee[1],
      tx,
      -13 - lift,
      trouser,
      21,
    );
    if (lift < 1 && jump < 2) ellipse(c, tx + 4, -0.5, 20, 2, "#3d352c55");
    path(
      c,
      `M ${tx - 11} ${-17 - lift} L ${tx + 10} ${-17 - lift} Q ${tx + 14} ${-8 - lift} ${tx + 25} ${-6 - lift} L ${tx + 26} ${-1 - lift} L ${tx - 13} ${-1 - lift} Z`,
      ifat ? "#f3e4c7" : "#322f2d",
      INK,
      2.4,
    );
    if (ifat) line(c, [tx - 10, -5 - lift, tx + 23, -5 - lift], "#bfbd9f", 2);
    if (opts.guides) {
      ellipse(c, hip, -116 + bob, 4, 4, "#ff8054");
      ellipse(c, knee[0], knee[1], 4, 4, "#ff8054");
    }
  }
  c.save();
  c.translate(0, bob);
  if (run) c.rotate(0.1);
  rect(c, -29, -129, 58, 26, 10, trouser, INK, 2.5);
  const cloth = ifat ? "#e78a54" : "#3b5662";
  path(
    c,
    "M -13 -210 L -39 -199 L -45 -162 L -31 -153 L -30 -119 Q 0 -108 32 -120 L 32 -154 L 47 -164 L 39 -199 L 13 -210 Z",
    cloth,
  );
  path(
    c,
    "M 24 -201 L 39 -199 L 47 -164 L 32 -154 L 32 -120 L 10 -115 L 10 -181 Z",
    ifat ? "#bc613d" : "#273e4a",
    INK,
    0,
  );
  if (ifat && !opts.back) {
    path(
      c,
      "M -13 -209 L 0 -185 L 14 -209 L 8 -147 L -5 -148 Z",
      "#f0dfbb",
      INK,
      2,
    );
    path(
      c,
      "M -15 -208 L -24 -195 L -13 -185 L -6 -174 L 0 -185 Z M 13 -207 L 25 -194 L 12 -183 L 0 -185 Z",
      "#f4b078",
      INK,
      1.7,
    );
    for (const [sx, sy] of [
      [-28, -174],
      [-23, -141],
      [25, -177],
      [21, -144],
      [-32, -192],
    ]) {
      path(c, `M ${sx} ${sy} l 8 -2 l -3 8 l -7 -3 Z`, "#f2ba7b", "#b3653f", 1);
    }
    path(c, "M -8 -202 Q 1 -180 11 -200", "transparent", "#d7af53", 2.5);
  } else if (!opts.back) {
    path(c, "M -14 -209 L 0 -169 L 15 -209 Z", "#eee9d7", INK, 2);
    path(
      c,
      "M -2 -198 L 6 -198 L 9 -187 L 4 -156 L -3 -164 L 0 -187 Z",
      "#ad644e",
      INK,
      1.5,
    );
    path(
      c,
      "M -17 -209 L -29 -190 L -17 -180 L -20 -171 L -1 -142 Z M 17 -209 L 30 -190 L 19 -179 L 22 -171 L 4 -147 Z",
      "#4c6770",
      INK,
      2,
    );
    ellipse(c, 4, -133, 2, 2, "#b7b0a0");
    path(c, "M 21 -177 L 32 -178 L 30 -171 L 21 -172 Z", "#dfd5bc", INK, 1);
  }
  const gestures = opts.motion === "Act";
  for (let i = 0; i < 2; i++) {
    const sign = i === 0 ? -1 : 1;
    const ax = sign * 38,
      ay = -188;
    let ex = sign * 49,
      ey = -151,
      wx = sign * 45,
      wy = -120;
    if (moving) {
      ex += Math.sin(cycle + i * Math.PI) * 12;
      wx += Math.sin(cycle + i * Math.PI) * 27;
      wy -= Math.max(0, Math.cos(cycle + i * Math.PI)) * 9;
    }
    if (gestures && ifat) {
      ex = sign * 62;
      ey = i ? -176 : -219;
      wx = sign * (i ? 71 : 52);
      wy = i ? -244 : -250;
      wx += Math.sin(t * 1.3) * 2;
    }
    if (opts.motion === "Act" && !ifat) {
      ex = sign * 67;
      ey = -159;
      wx = sign * -14;
      wy = -199;
    }
    if (opts.box) {
      ex = sign * 55;
      ey = -149;
      wx = sign * 45;
      wy = -149;
    }
    jointedLimb(c, ax, ay, ex, ey, wx, wy, ifat ? skin : cloth, ifat ? 14 : 20);
    if (ifat) {
      jointedLimb(
        c,
        ax,
        ay,
        ax + (ex - ax) * 0.52,
        ay + (ey - ay) * 0.52,
        ax + (ex - ax) * 0.58,
        ay + (ey - ay) * 0.58,
        cloth,
        22,
      );
    }
    drawHand(
      c,
      wx,
      wy,
      skin,
      !opts.back && gestures && ifat && i === 0 ? "peace" : "normal",
    );
    if ((gestures || opts.phone) && ifat && i === 1) {
      c.save();
      c.translate(wx, wy - 9);
      c.rotate(-0.12);
      rect(c, -13, -29, 26, 47, 5, "#343b39", INK, 2.7);
      rect(c, -9, -25, 11, 16, 3, "#6b7770");
      ellipse(c, -6, -21, 2.8, 2.8, "#131e20");
      ellipse(c, -1, -15, 2.8, 2.8, "#131e20");
      ellipse(c, -6, -10, 2.8, 2.8, "#131e20");
      line(c, [-7, 12, 7, 12], "#9faaa0", 1.3);
      c.restore();
    }
    if (opts.guides) {
      line(c, [ax, ay, ex, ey, wx, wy], "#ffae77", 1.5);
      ellipse(c, ex, ey, 4, 4, "#ff8054");
    }
  }
  rect(c, -10, -228, 21, 31, 5, skin, INK, 2.5);
  path(c, "M 3 -225 L 11 -225 L 11 -207 L 1 -209 Z", skinShadow, INK, 0);
  c.save();
  c.translate(0, -245);
  c.rotate(
    (opts.box ? 0.1 : 0) +
      Math.sin(t * 1.3) * (0.007 + (opts.intensity ?? 72) * 0.0002),
  );
  ellipse(c, -31, -3, 7, 12, skin, INK, 2);
  ellipse(c, 31, -3, 7, 12, skin, INK, 2);
  path(
    c,
    "M -29 -30 Q -26 -57 0 -57 Q 32 -55 31 -29 L 27 8 Q 23 30 2 33 Q -19 29 -26 11 Z",
    skin,
    INK,
    2.7,
  );
  path(
    c,
    "M 18 -49 Q 35 -33 28 6 Q 23 28 2 33 L 1 24 L 13 9 Z",
    skinShadow,
    INK,
    0,
  );
  if (opts.back) {
    path(
      c,
      ifat
        ? "M -31 1 L -34 -33 Q -45 -71 -18 -66 Q 5 -91 22 -63 Q 43 -58 32 -13 L 24 12 L 19 -16 L -16 -16 L -22 12 Z"
        : "M -31 0 Q -42 -44 -13 -55 Q 10 -64 31 -42 L 34 -1 L 26 9 L 23 -24 L -23 -23 L -25 10 Z",
      ifat ? "#2c2926" : "#666658",
      INK,
      2.5,
    );
  } else {
    if (ifat) {
      path(
        c,
        "M -31 -1 L -35 -27 Q -46 -48 -28 -57 Q -40 -70 -16 -71 Q 7 -91 23 -66 Q 41 -62 34 -35 L 26 -12 L 22 -37 Q 1 -27 -16 -41 L -24 -32 L -23 -6 Z",
        "#292a27",
        INK,
        3,
      );
      path(c, "M -26 -56 Q -2 -65 16 -54 Q 2 -70 -20 -62 Z", "#505047", INK, 0);
    } else {
      path(
        c,
        "M -31 -2 Q -44 -24 -31 -42 Q -24 -52 -15 -49 L -20 -31 L -24 -4 Z M 30 -3 Q 43 -28 29 -44 L 17 -48 L 23 -25 L 24 0 Z",
        "#6b6d60",
        INK,
        2,
      );
      path(c, "M -28 -43 Q -20 -57 -6 -55", "transparent", "#6b6d60", 4);
      line(c, [-11, -43, 7, -45, 16, -42], "#93694e", 1.3);
    }
    const scared = /bad|denial|Surprised|Fear/i.test(opts.expression ?? "");
    if (
      ifat &&
      !scared &&
      opts.expression !== "Joy" &&
      opts.expression !== "Sad" &&
      opts.expression !== "Determined"
    ) {
      path(
        c,
        "M -28 -18 L -4 -17 L -6 -3 Q -20 4 -27 -5 Z M 4 -17 L 29 -20 L 27 -5 Q 14 3 7 -5 Z",
        "#273b38",
        INK,
        2.5,
      );
      line(c, [-5, -14, 5, -14], INK, 3);
      line(c, [-25, -14, -15, -12], "#66827a", 2.5);
      line(c, [11, -14, 21, -16], "#66827a", 2.5);
      line(c, [-24, -28, -8, -25], INK, 3);
      line(c, [10, -27, 24, -31], INK, 3);
      if (opts.blink !== false && t % 3.35 > 3.23)
        line(c, [-23, -7, -10, -8, 0, -9], "#f9ce8c", 1.5);
    } else {
      eye(c, -13, -12, t, opts, false, -1);
      eye(c, 14, -12, t, opts, false, 1);
      if (!ifat) {
        rect(c, -27, -24, 24, 23, 5, "#ffffff07", "#303c3b", 3);
        rect(c, 3, -24, 24, 23, 5, "#ffffff07", "#303c3b", 3);
        line(c, [-3, -16, 3, -16], "#303c3b", 2.5);
      }
    }
    path(c, "M 2 -11 L 5 4 L -2 6", skin, "#80563d", 1.7);
    if (opts.speaking) {
      const phoneme = Math.floor(t * 11) % 5;
      if (phoneme === 0) line(c, [-10, 17, 11, 16], INK, 2.3);
      else if (phoneme === 2) ellipse(c, 1, 17, 5, 7, "#513128", INK, 1.7);
      else {
        ellipse(c, 1, 17, 11, phoneme === 3 ? 9 : 5, "#513128", INK, 1.7);
        rect(c, -7, 12, 16, 3, 1, "#f1e6cf");
      }
    } else if (/devastated|Sad/i.test(opts.expression ?? "")) {
      path(c, "M -10 20 Q 0 13 10 21", skin, INK, 2.2);
    } else if (scared) line(c, [-11, 19, -4, 17, 3, 19, 10, 17], INK, 2.2);
    else
      path(
        c,
        ifat ? "M -11 14 Q 1 22 15 12" : "M -10 17 Q 1 21 10 16",
        skin,
        INK,
        2.4,
      );
    if (scared) {
      path(
        c,
        "M 35 -23 Q 45 -5 37 -3 Q 29 -2 35 -23 Z",
        "#a6d7d6",
        "#588e91",
        1.5,
      );
      line(c, [-13, -36, -3, -38, 11, -37], "#966448", 1.1);
    }
    if (!ifat) {
      line(c, [-21, 5, -18, 10], "#95664e", 1.1);
      line(c, [20, 5, 18, 10], "#80553f", 1.1);
    }
  }
  c.restore();
  if (opts.box) {
    path(c, "M -51 -176 L 44 -175 L 51 -128 L -48 -127 Z", "#b99767", INK, 3);
    path(c, "M -51 -176 L -39 -191 L 50 -187 L 44 -175 Z", "#d6b787", INK, 2);
    path(c, "M 44 -175 L 50 -187 L 57 -145 L 51 -128 Z", "#957750", INK, 2);
    path(c, "M -25 -181 L -20 -211 L 11 -215 L 17 -181 Z", "#ede2c4", INK, 2);
    line(c, [-15, -203, 3, -205], "#7b8277", 2);
    rect(c, -26, -159, 47, 16, 1, "#e3cc9d");
    text(c, "PERSONAL", -2, -150, 7, "#5e5645", { weight: 700 });
    drawHand(c, -46, -149, skin);
    drawHand(c, 47, -149, skin);
  }
  c.restore();
  c.restore();
}

export function drawCharacter(
  c: Ctx,
  id: CharacterId,
  x: number,
  y: number,
  scale: number,
  t: number,
  opts: CharacterOptions = {},
) {
  if (id === "goat") drawGoat(c, x, y, scale, t, opts);
  else drawHuman(c, id, x, y, scale, t, opts);
}

function drawMarketLife(c: Ctx, t: number, ambient: boolean) {
  const a = ambient ? t : 0;
  // Independent depth layers deliberately move at different rates.
  for (let i = 0; i < 3; i++) {
    const cx = ((a * (2 + i) + i * 178) % 700) - 80;
    c.globalAlpha = 0.32;
    ellipse(c, cx, 94 + i * 21, 33, 5, "#ffefc2");
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(65 + i * 80, 217 - Math.sin(i * 0.6) * 9);
    c.rotate(Math.sin(a * 2 + i * 0.5) * 0.09);
    path(
      c,
      "M 0 0 L 27 1 L 17 30 Z",
      i % 2 ? "#dd6c31" : "#eead51",
      "#7e623d",
      1,
    );
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    const px = ((a * (i % 2 ? -13 : 10) + i * 185 + 720) % 710) - 70;
    c.globalAlpha = 0.78;
    drawHuman(
      c,
      i % 2 ? "ifat" : "matiur",
      px,
      508 + i * 11,
      0.34 + i * 0.025,
      a + i * 1.4,
      {
        motion: ambient ? "Walk" : "Idle",
        expression: i % 2 ? "Joy" : "Thinking",
        blink: true,
      },
    );
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 2; i++) {
    const bx = ((a * 20 + i * 280) % 650) - 40;
    const by = 128 + i * 35 + Math.sin(a * 2 + i) * 6;
    const flap = Math.sin(a * 7 + i) * 6;
    line(c, [bx - 9, by - flap, bx, by, bx + 9, by - flap], "#5c654b", 1.6);
  }
  c.globalAlpha = 0.45;
  for (let i = 0; i < 3; i++) {
    const sy = 386 - ((a * 12 + i * 12) % 42);
    c.beginPath();
    c.moveTo(58 + i * 4, sy + 10);
    c.bezierCurveTo(48, sy, 66, sy - 5, 57 + Math.sin(a + i) * 4, sy - 15);
    c.strokeStyle = "#fff1ce";
    c.lineWidth = 2;
    c.stroke();
  }
  c.globalAlpha = 1;
}

function office(c: Ctx, t: number, sceneIndex: number, ambient: boolean) {
  c.fillStyle = "#acbfc0";
  c.fillRect(0, 0, 540, 960);
  path(c, "M 0 0 L 540 0 L 540 610 L 0 610 Z", "#a6b9bb", INK, 0);
  path(c, "M 0 610 L 540 610 L 540 960 L 0 960 Z", "#819a9d", INK, 0);
  for (let i = 0; i < 5; i++)
    line(c, [0, 665 + i * 73, 540, 665 + i * 73], "#668386", 1);
  line(c, [0, 612, 540, 612], "#4d686d", 5);
  rect(c, 30, 125, 210, 360, 2, "#435e65", "#334b50", 5);
  rect(c, 42, 138, 186, 333, 0, "#d0e0db");
  path(
    c,
    "M 43 396 L 75 286 L 106 304 L 141 234 L 189 263 L 228 229 L 228 470 L 43 470 Z",
    "#8faeaa",
    INK,
    0,
  );
  line(c, [135, 138, 135, 470], "#4c6b70", 7);
  line(c, [42, 304, 228, 304], "#4c6b70", 7);
  path(c, "M 45 145 L 90 145 L 270 610 L 195 610 Z", "#e4e6ce42", INK, 0);
  c.save();
  c.translate(459, 201);
  ellipse(c, 0, 0, 36, 36, "#e6e2cb", "#475e61", 5);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line(
      c,
      [Math.sin(a) * 27, Math.cos(a) * 27, Math.sin(a) * 30, Math.cos(a) * 30],
      "#74817a",
      2,
    );
  }
  c.rotate(ambient ? t * 0.03 : 0);
  line(c, [0, -22, 0, 0, 17, 5], "#3e5254", 3);
  c.restore();
  rect(c, 281, 146, 104, 139, 3, "#d3c9ab", "#5a6763", 5);
  text(c, "PUBLIC", 333, 195, 16, "#50665f");
  text(c, "SERVICE", 333, 218, 16, "#50665f");
  line(c, [303, 240, 365, 240], "#87978a", 2);
  if (sceneIndex === 4) {
    rect(c, 286, 334, 191, 279, 2, "#4a656c", "#344e55", 4);
    rect(c, 301, 348, 160, 257, 0, "#678286");
    rect(c, 320, 395, 121, 43, 2, "#bda679", "#3e5355", 2);
    text(c, "OFFICE", 380, 418, 18, "#3d4a46");
    ellipse(c, 441, 495, 5, 5, "#c8b287");
  }
  // A ceiling fan has a visible pivot and keeps its phase through cuts.
  line(c, [288, 0, 288, 71], "#52686a", 5);
  c.save();
  c.translate(288, 75);
  c.rotate(ambient ? t * 5 : 0);
  for (let i = 0; i < 3; i++) {
    c.rotate((Math.PI * 2) / 3);
    path(
      c,
      "M 0 -7 Q 66 -20 74 -6 L 76 6 Q 38 17 0 6 Z",
      "#6b7f7d",
      "#3c5357",
      2,
    );
  }
  ellipse(c, 0, 0, 11, 11, "#b0b5a0", "#425a5e", 2);
  c.restore();
  rect(c, 464, 569, 40, 43, 3, "#ac8160", "#5f5b49", 2);
  for (let i = 0; i < 5; i++) {
    const sway = ambient ? Math.sin(t * 1.5 + i) * 4 : 0;
    path(
      c,
      `M 485 573 Q ${451 + i * 12 + sway} ${495 - i * 8} ${454 + i * 15 + sway} ${469 + i * 11} Q ${502 + sway} 505 485 573 Z`,
      i % 2 ? "#5c7d65" : "#749174",
      "#3f6456",
      1.5,
    );
  }
}

function desk(c: Ctx) {
  path(c, "M 0 689 L 470 689 L 540 734 L 0 734 Z", "#a78b68", "#4c524b", 3);
  rect(c, 0, 735, 540, 40, 0, "#846d53", "#4c524b", 2);
  rect(c, 31, 775, 26, 185, 0, "#647476", "#3b565a", 3);
  rect(c, 461, 775, 26, 185, 0, "#647476", "#3b565a", 3);
  for (let i = 0; i < 3; i++)
    rect(
      c,
      32 + i * 3,
      671 - i * 10,
      106,
      11,
      1,
      ["#d0ba85", "#e2dbbd", "#a5b8ad"][i],
      "#59665a",
      2,
    );
  rect(c, 363, 660, 35, 35, 3, "#e8e1c7", "#53665e", 2);
  ellipse(c, 381, 660, 17, 5, "#7e5d3f", "#53665e", 2);
  c.beginPath();
  c.arc(398, 675, 9, -Math.PI / 2, Math.PI / 2);
  c.strokeStyle = "#e8e1c7";
  c.lineWidth = 5;
  c.stroke();
}

function press(c: Ctx, t: number, ambient: boolean) {
  c.fillStyle = "#8ca9aa";
  c.fillRect(0, 0, 540, 960);
  rect(c, 24, 141, 492, 445, 0, "#6f9295", "#3f6269", 4);
  if (ambient) {
    const shimmer = 0.5 + 0.5 * Math.sin(t * 5.2);
    c.fillStyle = `rgba(255, 246, 220, ${0.018 + shimmer * 0.026})`;
    c.fillRect(24, 141, 492, 445);
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      ellipse(c, 78 + i * 132, 217 + j * 127, 19, 19, "#8caaaa", "#557d80", 2);
      path(
        c,
        `M ${69 + i * 132} ${219 + j * 127} l 8 -11 l 11 11 l -11 10 Z`,
        "#a6bdaf",
        INK,
        0,
      );
    }
  rect(c, 49, 74, 442, 59, 1, "#344f5c");
  text(c, "THE PRESS CONFERENCE", 270, 105, 24, "#e9e6cf");
  if (ambient && t % 2.9 > 2.78) {
    c.fillStyle = "#fff6dc50";
    c.fillRect(0, 0, 540, 960);
  }
}

function microphones(c: Ctx, t: number) {
  rect(c, 0, 757, 540, 203, 0, "#58727b");
  path(c, "M 0 757 L 540 757 L 540 793 L 0 779 Z", "#819393", "#344f58", 3);
  for (let i = 0; i < 7; i++) {
    const x = 58 + i * 70;
    c.save();
    c.translate(x, 798);
    c.rotate((i - 3) * 0.055 + Math.sin(t * 2 + i) * 0.004);
    line(c, [0, 0, (3 - i) * 6, -109 - (i % 3) * 14], "#35444a", 5);
    ellipse(
      c,
      (3 - i) * 6,
      -115 - (i % 3) * 14,
      15,
      24,
      "#354047",
      "#26373f",
      2,
    );
    rect(
      c,
      -21 + (3 - i) * 6,
      -99 - (i % 3) * 14,
      40,
      25,
      2,
      ["#c37b57", "#e4dcc4", "#789b9c"][i % 3],
      "#3f4e50",
      2,
    );
    text(
      c,
      ["NEWS", "24", "TV"][i % 3],
      -1 + (3 - i) * 6,
      -85 - (i % 3) * 14,
      9,
      "#35434a",
    );
    c.restore();
  }
}

function caption(
  c: Ctx,
  scene: Scene,
  index: number,
  time: number,
  subtitles: boolean,
) {
  const dialogue =
    scene.dialogue && time >= scene.dialogue.at && time <= scene.dialogue.until;
  if (!subtitles && !dialogue) return;
  let lines = scene.caption.split("\n");
  if (dialogue) {
    lines =
      scene.dialogue!.character === "Ifat"
        ? ["পনেরো লাখের ছাগল,", "বারো লাখে পেয়ে গেছি!"]
        : ["“ও আমার ছেলে না!”"];
  }
  const top = index === 0 || index === 1 || index >= 5;
  const startY = top ? 105 : 835;
  lines.forEach((l, i) =>
    text(
      c,
      l,
      270,
      startY + i * 48,
      index === 0 ? 34 : 31,
      i === lines.length - 1 ? "#ffe08d" : "#fff7dd",
      { outline: true, weight: 900 },
    ),
  );
}

export interface RenderOptions {
  background?: HTMLImageElement | null;
  subtitles?: boolean;
  safeArea?: boolean;
  ambientTime?: number;
}

export function renderScene(
  c: Ctx,
  scene: Scene,
  sceneIndex: number,
  time: number,
  opts: RenderOptions = {},
) {
  const w = c.canvas.width,
    h = c.canvas.height;
  c.save();
  c.scale(w / 540, h / 960);
  const t = opts.ambientTime ?? time;
  const s = scene.settings;
  const acting = {
    blink: s.blinking,
    expression: s.expression,
    intensity: s.intensity,
  };
  const progress = Math.max(
    0,
    Math.min(1, (time - scene.start) / (scene.end - scene.start)),
  );
  const market =
    sceneIndex < 2 || sceneIndex > 4 || (sceneIndex === 4 && progress > 0.72);
  c.fillStyle = "#e8bd73";
  c.fillRect(0, 0, 540, 960);
  c.save();
  const zoom = s.camera === "Slow push-in" ? 1 + progress * 0.045 : 1;
  const pan =
    s.camera === "Gentle tracking" ? Math.sin(progress * Math.PI) * 12 : 0;
  const pressDrift =
    sceneIndex === 3 && s.ambient
      ? { x: Math.sin(t * 6.0) * 1.2, y: Math.cos(t * 5.1) * 0.8 }
      : { x: 0, y: 0 };
  c.translate(270 + pan + pressDrift.x, 520 + pressDrift.y);
  c.scale(zoom, zoom);
  c.translate(-270, -520);
  if (market) {
    if (opts.background?.complete && opts.background.naturalWidth)
      c.drawImage(opts.background, -10 - pan * 0.18, -5, 560, 996);
    else {
      c.fillStyle = "#e0b775";
      c.fillRect(0, 0, 540, 960);
    }
    drawMarketLife(c, t, s.ambient);
    if (sceneIndex < 2) {
      path(
        c,
        "M 99 710 L 408 710 L 449 841 L 66 841 Z",
        "#b8523b",
        "#98513a",
        2,
      );
      line(c, [81, 824, 438, 824], "#dca66a", 2);
      drawHuman(c, "ifat", 148 - pan * 0.25, 740, 1.18, t, {
        ...acting,
        motion: s.gestures ? "Act" : "Idle",
        phone: true,
        speaking:
          !!scene.dialogue &&
          time >= scene.dialogue.at &&
          time <= scene.dialogue.until,
      });
      drawGoat(c, 345 - pan * 0.45, 807, 1.18, t, {
        ...acting,
        motion: "Idle",
      });
    } else {
      drawGoat(c, 278, 809, 1.5 + (sceneIndex === 6 ? 0.15 : 0), t, {
        ...acting,
        cuffs: true,
        motion: "Idle",
      });
      if (sceneIndex === 4) {
        c.save();
        c.translate(124, 598);
        c.rotate(-0.12);
        path(
          c,
          "M -77 -65 L 77 -65 L 77 78 L 64 70 L 51 78 L 38 70 L 25 78 L 12 70 L -1 78 L -14 70 L -27 78 L -40 70 L -53 78 L -66 70 L -77 78 Z",
          "#f4e7c7",
          "#6b5d46",
          2,
        );
        text(c, "ADVANCE ONLY", 0, -31, 14, "#80643f");
        text(c, "৳ ১,০০,০০০", 0, 3, 22, "#ae5238");
        line(c, [-54, 31, 54, 31], "#b9a37b", 2);
        c.restore();
      }
    }
    // Near leaves are an independent foreground layer, not a camera zoom on a still.
    for (let i = 0; i < 4; i++) {
      const sway = s.ambient ? Math.sin(t * 1.2 + i * 0.6) * 7 : 0;
      path(
        c,
        `M 540 959 Q ${474 + i * 15 + sway} ${800 - i * 10} ${498 + i * 14 + sway} ${752 + i * 13} Q ${533 + sway} 836 540 959 Z`,
        i % 2 ? "#64763b" : "#89954d",
        "#4c5b32",
        1.8,
      );
    }
  } else if (sceneIndex === 3) {
    press(c, t, s.ambient);
    drawHuman(c, "matiur", 270, 789, 1.67, t, {
      ...acting,
      motion: s.gestures ? "Act" : "Idle",
      speaking:
        !!scene.dialogue &&
        time >= scene.dialogue.at &&
        time <= scene.dialogue.until,
    });
    microphones(c, t);
  } else {
    office(c, t, sceneIndex, s.ambient);
    if (sceneIndex === 4) {
      const x = 265 + Math.sin(progress * Math.PI * 2) * 65;
      drawHuman(c, "matiur", x, 807, 1.53, t, {
        ...acting,
        motion: s.gestures ? "Walk" : "Idle",
        box: true,
      });
      if (s.ambient)
        for (let i = 0; i < 2; i++) {
          c.save();
          c.translate(
            150 + i * 230 + Math.sin(t + i) * 15,
            370 + ((t * 29 + i * 120) % 420),
          );
          c.rotate(Math.sin(t * 1.5 + i) * 0.5);
          rect(c, -17, -22, 34, 44, 1, "#e3dfc6", "#84948b", 1.5);
          line(c, [-10, -9, 10, -9], "#b1b7a0", 1);
          c.restore();
        }
    } else {
      rect(c, 215, 397, 159, 293, 29, "#526e75", "#344f57", 5);
      drawHuman(c, "matiur", 280, 787, 1.5, t, { ...acting, motion: "Idle" });
      desk(c);
      c.save();
      c.translate(248, 640);
      c.rotate(-0.1 + Math.sin(t * 2) * 0.025);
      rect(c, -31, -72, 62, 105, 7, "#2f4247", "#24383d", 3);
      rect(c, -25, -62, 50, 84, 3, "#c6ae78");
      drawGoat(c, 0, 15, 0.22, t, { price: false });
      c.restore();
      if (s.ambient) {
        const p = (t % 2) / 2;
        c.globalAlpha = 1 - p;
        rect(c, 367, 462 - p * 45, 120, 37, 4, "#e4dabb");
        text(c, "+1,248 views", 427, 481 - p * 45, 13, "#576f68");
        c.globalAlpha = 1;
      }
    }
  }
  c.restore();
  if (s.lighting === "Cool daylight" && market) {
    c.fillStyle = "#658fba24";
    c.fillRect(0, 0, 540, 960);
  }
  if (s.lighting === "Golden sunlight" && !market) {
    c.fillStyle = "#e9b96122";
    c.fillRect(0, 0, 540, 960);
  }
  if (s.lighting === "Warm interior") {
    c.fillStyle = "#f3aa5d24";
    c.fillRect(0, 0, 540, 960);
  }
  caption(c, scene, sceneIndex, time, opts.subtitles !== false);
  if (sceneIndex === 6)
    text(c, "আরও গল্পের জন্য সঙ্গে থাকুন", 270, 866, 23, "#fff4d8", {
      outline: true,
    });
  text(c, "AI-ASSISTED SATIRE", 270, 936, 12, "#fff2d4", {
    outline: true,
    weight: 600,
  });
  if (opts.safeArea) {
    c.save();
    c.setLineDash([7, 6]);
    c.strokeStyle = "#fff3cb85";
    c.lineWidth = 1.5;
    c.strokeRect(36, 65, 468, 820);
    c.restore();
  }
  c.restore();
}

export function renderTest(
  c: Ctx,
  character: CharacterId,
  motion: MotionType,
  t: number,
  guides = false,
  expression = "Joy",
) {
  const w = c.canvas.width,
    h = c.canvas.height;
  c.clearRect(0, 0, w, h);
  c.save();
  c.scale(w / 720, h / 560);
  c.fillStyle = "#e9e5d9";
  c.fillRect(0, 0, 720, 560);
  c.strokeStyle = "#d9d5ca";
  c.lineWidth = 1;
  for (let x = 0; x < 720; x += 30) line(c, [x, 0, x, 560], "#d9d5ca", 0.7);
  for (let y = 0; y < 560; y += 30) line(c, [0, y, 720, y], "#d9d5ca", 0.7);
  line(c, [38, 464, 682, 464], "#9ca192", 1.5);
  const moving = motion === "Walk" || motion === "Run";
  const x = moving
    ? 360 + Math.sin(t * (motion === "Run" ? 0.65 : 0.35)) * 150
    : 360;
  drawCharacter(c, character, x, 463, 1.19, t, {
    motion,
    guides,
    expression,
    blink: true,
    price: false,
  });
  c.restore();
}

export function renderSheet(c: Ctx, character: CharacterId) {
  c.save();
  c.scale(c.canvas.width / 1080, c.canvas.height / 780);
  c.fillStyle = "#ebe6d9";
  c.fillRect(0, 0, 1080, 780);
  line(c, [50, 460, 1030, 460], "#d4cebf", 1);
  text(c, charactersLabel(character), 60, 60, 25, "#3f493f", {
    align: "left",
    weight: 800,
  });
  text(c, "CHARACTER DESIGN / EPISODE 01", 1020, 60, 11, "#7c8273", {
    align: "right",
    weight: 600,
  });
  [180, 540, 890].forEach((x, i) => {
    drawCharacter(c, character, x, 460, 1.06, 0, {
      back: i === 2,
      side: i === 1,
      price: false,
      blink: false,
      expression: "Joy",
    });
    text(c, ["FRONT", "SIDE", "BACK"][i], x, 491, 11, "#838574", {
      weight: 600,
    });
  });
  line(c, [50, 531, 1030, 531], "#d4cebf", 1);
  ["Joy", "Surprised", "Sad", "Determined"].forEach((expression, i) => {
    const x = 150 + i * 260;
    c.save();
    c.beginPath();
    c.arc(x, 638, 67, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = "#e0d8c5";
    c.fillRect(x - 70, 568, 140, 140);
    drawCharacter(
      c,
      character,
      character === "goat" ? x + 20 : x,
      character === "goat" ? 984 : 938,
      character === "goat" ? 1.4 : 1.27,
      0.5,
      { expression, price: false, blink: false },
    );
    c.restore();
    text(c, expression.toUpperCase(), x, 734, 10, "#7d8273", { weight: 600 });
  });
  c.restore();
}

function charactersLabel(id: CharacterId) {
  return id === "goat" ? "THE G.O.A.T." : id === "ifat" ? "IFAT" : "MATIUR";
}
