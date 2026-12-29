// Character sheet (front / side / back + face states + lip shapes) and the movement test stage.
import { SHEET_CHARS } from "./chars";
import { ExprName, FaceKey, Vis, blinkAt, faceAt } from "./face";
import { CharDef, Pose, Wear, basePose, drawActor, solve } from "./rig";
import { GAITS, cycleLen, dance, gait, idle, jump, mk, sitting, tripFall } from "./actions";
import { drawStudio, closeCam } from "./studio";
import { drawBorder } from "./border";
import { LINES, TL } from "./timeline";
import { FULL, H, W, act, bird, cloud, dustBurst, envFor, layer, txt, Cam, beginView } from "./world";
import { Ctx, OL, TAU, capsulePath, cel, clamp, ellipsePath, frac, hash, lerp, lineStroke, rrPath, seg, smooth } from "./util";

const LIGHT = { x: -0.6, y: -0.8 };

export const MOVES: Array<{ id: string; label: string; en: string }> = [
  { id: "idle", label: "অলস দাঁড়ানো", en: "Idle: breathing, weight shift, blink, look-around" },
  { id: "walk", label: "হাঁটা", en: "Walk cycle: alternating legs, opposite arm swing, heel-to-toe" },
  { id: "sad", label: "দুঃখী হাঁটা", en: "Slow sad walk: slumped, heavy steps" },
  { id: "angry", label: "রাগী হাঁটা", en: "Fast angry stomp" },
  { id: "tiptoe", label: "চুপিসারে", en: "Sneaky tiptoe" },
  { id: "strut", label: "দম্ভের হাঁটা", en: "Proud strut" },
  { id: "run", label: "দৌড়", en: "Run cycle: lean, knees lift, both feet leave the ground" },
  { id: "jump", label: "লাফ", en: "Jump: crouch, arc, landing squash" },
  { id: "fall", label: "হোঁচট ও ওঠা", en: "Trip, fall, recover" },
  { id: "dance", label: "নাচ", en: "Dance on the beat + spin" },
  { id: "sit", label: "বসা ও ওঠা", en: "Sit down / stand up" },
  { id: "whack", label: "লড়াই / আঘাত", en: "Swing, impact frame, hit reaction, flying recovery" },
  { id: "phone", label: "ফোন টাইপ", en: "Typing on a phone" },
  { id: "sip", label: "চা চুমুক", en: "Sip tea (steam, cup tilt)" },
  { id: "talk", label: "কথা + ঠোঁট মেলানো", en: "Talking: Bangla lip sync + gestures" },
];

const SHEET_FACES: Array<[ExprName, string]> = [
  ["neutral", "স্বাভাবিক"], ["happy", "খুশি"], ["laugh", "হাসি"], ["angry", "রাগ"], ["cry", "কান্না"], ["shock", "চমক"],
  ["fear", "ভয়"], ["smirk", "বাঁকা হাসি"], ["think", "ভাবনা"], ["deadpan", "ভাবলেশহীন"], ["shame", "লজ্জা"], ["pain", "ব্যথা"],
];

export function drawSheet(ctx: Ctx, t: number, ci: number) {
  const def = SHEET_CHARS[ci % SHEET_CHARS.length];
  ctx.fillStyle = "#f6ecd6";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#efe0bd";
  for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < W; x += 40) ctx.fillRect(x, y, 6, 6);
  const env = envFor(LIGHT, t, 0);
  txt(ctx, "ক্যারেক্টার শিট · CHARACTER SHEET", W / 2, 70, 44, "#1a1024", 900);
  txt(ctx, def.name, W / 2, 130, 54, "#d8262f", 900);
  // palette
  const sw = [def.skin, def.hair, def.top, def.under, def.bottom, def.trim, def.shoe];
  sw.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.strokeStyle = OL;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2 - 150 + i * 50, 190, 20, 0, TAU);
    ctx.fill();
    ctx.stroke();
  });
  // three views
  const views: Array<{ x: number; yaw: number; back: boolean; label: string }> = [
    { x: 210, yaw: 0, back: false, label: "সামনে · FRONT" },
    { x: 540, yaw: 1, back: false, label: "পাশ · SIDE" },
    { x: 870, yaw: 0, back: true, label: "পিছন · BACK" },
  ];
  const S = 1.75 * (1 / Math.max(0.9, def.scale));
  views.forEach((v, i) => {
    const p = basePose({ ...idle(t, ci + i, 1, v.yaw), x: v.x, y: 780, yaw: v.yaw, back: v.back, face: 1, headTurn: 0, fA: { x: -14, y: 0, r: 0 }, fB: { x: 14, y: 0, r: 0 } });
    p.px = 0;
    if (v.yaw > 0.5) {
      p.fA = { x: -8, y: 0, r: 0 };
      p.fB = { x: 10, y: 0, r: 0 };
    }
    const tr: FaceKey[] = [[0, "neutral"], [1.4 + i * 0.3, "happy", 0.8, 0.4], [3.2, "neutral", 1, 0.4]];
    const d = { ...def, scale: def.scale * S };
    act(ctx, d, p, [[0, "neutral"]].concat(t % 6 > 3 ? [[0, "neutral"]] : []) as FaceKey[], t, null, {}, env, [], 0.3);
    void tr;
    txt(ctx, v.label, v.x, 845, 30, "#1a1024", 900);
  });
  // face states
  txt(ctx, "মুখের অভিনয় · FACE STATES", W / 2, 910, 38, "#1a1024", 900);
  const cw = 260;
  const chh = 200;
  SHEET_FACES.forEach(([name, label], i) => {
    const cx = 25 + (i % 4) * (cw + 5);
    const cy = 935 + Math.floor(i / 4) * (chh + 36);
    const lt = (t + i * 0.45) % 4.6;
    const track: FaceKey[] = [[0, "neutral"], [0.8, name, 1, 0.45], [3.0, "neutral", 1, 0.5]];
    headCell(ctx, def, cx, cy, cw, chh, track, lt, t, null, env);
    txt(ctx, label + " · " + name, cx + cw / 2, cy + chh + 18, 24, "#1a1024", 900);
  });
  // lip shapes
  txt(ctx, "ঠোঁট মেলানো · LIP SHAPES", W / 2, 1690, 32, "#1a1024", 900);
  const shapes: Array<[string, Vis]> = [
    ["বিরতি", { o: 0, w: 1, teeth: 0, press: 0 }], ["আ", { o: 1, w: 0.95, teeth: 0.3, press: 0 }], ["ই", { o: 0.3, w: 1.5, teeth: 1, press: 0 }],
    ["উ", { o: 0.5, w: 0.4, teeth: 0, press: 0 }], ["ও", { o: 0.72, w: 0.62, teeth: 0, press: 0 }], ["ম/ব/প", { o: 0, w: 0.92, teeth: 0, press: 1 }],
  ];
  shapes.forEach(([lb, vis], i) => {
    const cx = 25 + i * 172;
    headCell(ctx, def, cx, 1715, 166, 130, [[0, "neutral"]], 0, t, vis, env, 1.5);
    txt(ctx, lb, cx + 83, 1868, 24, "#1a1024", 900);
  });
}

function headCell(ctx: Ctx, def: CharDef, x: number, y: number, w: number, h: number, track: FaceKey[], lt: number, t: number, vis: Vis | null, env: ReturnType<typeof envFor>, zoom = 2.3) {
  ctx.save();
  ctx.beginPath();
  rrPath(ctx, x, y, w, h, 24);
  ctx.fillStyle = "#fff8e8";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.clip();
  const S = def.scale * zoom;
  const p0 = basePose({ yaw: 0, face: 1 });
  const j = solve({ ...def, scale: S }, p0, t);
  const p = basePose({ yaw: 0, face: 1, x: x + w / 2, y: y + h / 2 - S * j.head.y - 4, glasses: 1 });
  const f = faceAt(track, lt);
  drawActor(ctx, { ...def, scale: S }, p, f, blinkAt(t, def.seed), vis, {}, env);
  ctx.restore();
}

// ------------------------------------------------------------------ movement test
function stage(ctx: Ctx, cam: Cam, t: number, beat = false) {
  layer(ctx, cam, 0.05, () => {
    const bands = ["#8fd3f0", "#a9dff3", "#c6ebf3", "#f4efc2", "#fbe3a0"];
    bands.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(cam.x - 1800, -2000 + i * 400, 3600, 420);
    });
    ctx.fillStyle = "#fff6c8";
    ctx.beginPath();
    ctx.arc(cam.x - 380, -1250, 80, 0, TAU);
    ctx.fill();
  });
  layer(ctx, cam, 0.12, () => {
    for (let i = 0; i < 6; i++) cloud(ctx, cam.x + (((i * 520 - t * 14 + 3000) % 3000) - 1500), -1050 + (i % 3) * 120, 1.4, "#ffffff", "#dfeaf0");
    for (let i = 0; i < 3; i++) bird(ctx, cam.x + 700 - ((t * (60 + i * 14) + i * 300) % 1800), -900 - i * 40, 1, t + i);
  });
  layer(ctx, cam, 0.3, () => {
    ctx.fillStyle = "#9ccf8a";
    ctx.beginPath();
    ctx.moveTo(cam.x - 1900, 0);
    for (let x = -1900; x <= 1900; x += 100) ctx.lineTo(cam.x + x, -250 - Math.sin((x + cam.x * 0.3) * 0.004) * 90 - Math.sin((x + cam.x * 0.3) * 0.011) * 30);
    ctx.lineTo(cam.x + 1900, 0);
    ctx.fill();
  });
  layer(ctx, cam, 0.55, () => {
    for (let i = -6; i < 7; i++) {
      const tx = Math.floor(cam.x / 360) * 360 + i * 360;
      const sway = Math.sin(t * 1.4 + i) * 5 - 6;
      cel(ctx, (ox, oy) => { ctx.moveTo(-12 + tx + ox, -20 + oy); ctx.lineTo(12 + tx + ox, -20 + oy); ctx.lineTo(7 + tx + sway * 0.3 + ox, -190 + oy); ctx.lineTo(-7 + tx + sway * 0.3 + ox, -190 + oy); ctx.closePath(); }, "#7a5237", "#573a27", 5, LIGHT, 6);
      cel(ctx, (ox, oy) => ellipsePath(ctx, tx + sway + ox, -250 + oy, 90, 80), "#4fa65a", "#357d40", 5, LIGHT, 10);
    }
  });
  layer(ctx, cam, 0.8, () => {
    for (let i = -8; i < 9; i++) {
      const px = Math.floor(cam.x / 200) * 200 + i * 200;
      lineStroke(ctx, [px, 0, px, -120], OL, 12);
      lineStroke(ctx, [px, 0, px, -120], "#8a8f9c", 6);
    }
  });
  ctx.fillStyle = beat ? `hsl(${(t * 80) % 360},70%,${55 + 10 * Math.sin(t * 12)}%)` : "#cfa86a";
  ctx.fillRect(cam.x - 1800, 0, 3600, 900);
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  for (let i = -14; i < 15; i++) ctx.fillRect(Math.floor(cam.x / 130) * 130 + i * 130, 120 + hash(i) * 200, 70, 8);
  ctx.fillStyle = "#7fbf6a";
  ctx.fillRect(cam.x - 1800, -6, 3600, 22);
  layer(ctx, cam, 1.4, () => {
    for (let i = -10; i < 11; i++) {
      const gx = Math.floor(cam.x / 110) * 110 + i * 110;
      for (let b = 0; b < 3; b++) {
        const lean = Math.sin(t * 2.4 + gx * 0.03 + b) * 8 - 6;
        ctx.beginPath();
        ctx.moveTo(gx + b * 10 - 6, 520);
        ctx.quadraticCurveTo(gx + b * 10 + lean * 0.4, 440, gx + b * 10 + lean, 380 - b * 14);
        ctx.quadraticCurveTo(gx + b * 10 + 6 + lean * 0.4, 440, gx + b * 10 + 6, 520);
        ctx.fillStyle = "#4fa65a";
        ctx.fill();
        ctx.strokeStyle = OL;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  });
}

const SPEED: Record<string, number> = { walk: 190, sad: 105, angry: 300, tiptoe: 95, strut: 190, run: 640 };

function seat(ctx: Ctx, x: number, h: number) {
  cel(ctx, (ox, oy) => rrPath(ctx, x - 60 + ox, -h + oy, 120, 22, 8), "#8a5a38", "#5f3d25", 5, LIGHT, 6);
  lineStroke(ctx, [x - 44, -h + 20, x - 54, 0], OL, 10);
  lineStroke(ctx, [x + 44, -h + 20, x + 54, 0], OL, 10);
}

export function drawMove(ctx: Ctx, t: number, move: string, ci: number) {
  const def0 = SHEET_CHARS[ci % SHEET_CHARS.length];
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  if (move === "whack") {
    drawBorder(ctx, FULL, TL.whack - 2.7 + (t % 5.6));
    return;
  }
  if (move === "talk") {
    const tt = LINES.L10.start - 0.5 + (t % 4.4);
    drawStudio(ctx, FULL, closeCam(tt), tt);
    return;
  }
  const Z = 2.0;
  const S = def0.scale * Z;
  const def = { ...def0, scale: S };
  const env = envFor(LIGHT, t, -0.6);
  const pose: Pose = mk({});
  let track: FaceKey[] = [[0, "neutral"]];
  const wear: Wear = {};
  let camX = 0;
  let x = 0;
  const g = GAITS[move];
  let beat = false;
  let fx: (() => void) | null = null;
  if (g) {
    const v = SPEED[move];
    const dist = v * t;
    x = dist;
    camX = x + 130;
    Object.assign(pose, gait(move, dist, S, 1));
    const tracks: Record<string, FaceKey[]> = {
      walk: [[0, "happy", 0.6]], sad: [[0, "sad", 0.9], [2, "cry", 0.8, 1]], angry: [[0, "angry", 0.9], [2.5, "rage", 0.9, 1]],
      tiptoe: [[0, "cunning", 0.9]], strut: [[0, "proud", 1], [2, "smirk", 1, 0.5]], run: [[0, "grin", 0.7], [2, "pain", 0.4, 1.5]],
    };
    track = tracks[move];
    if (move === "run") {
      // runner is chased: hair/clothes stream back; dust on each foot plant
      const step = cycleLen(g, S) / 2;
      const ph = frac(dist / step);
      fx = () => dustBurst(ctx, x - 10, 0, ph * 1.6, 0.6, "rgba(214,196,160,0.85)", [-1]);
    }
  } else if (move === "jump") {
    const u = t % 2.4;
    Object.assign(pose, jump(u, 190));
    track = [[0, "happy", 0.7], [0.3, "grin", 1, 0.2], [1.0, "shock", 0.5, 0.2], [1.2, "happy", 0.8, 0.3]];
    fx = () => dustBurst(ctx, 20, 0, u - 1.0, 1.4);
  } else if (move === "fall") {
    const loop = Math.floor(t / 5.2);
    const u = t % 5.2;
    const r = tripFall(Math.min(u, 4.1), S, 0);
    Object.assign(pose, r.pose);
    x = loop * 4000 + r.dx;
    camX = x + 120;
    track = r.face;
    fx = () => dustBurst(ctx, x + 30, 0, u - 1.55, 1.3);
  } else if (move === "dance") {
    Object.assign(pose, dance(t, 110));
    track = [[0, "laugh", 0.7], [1.7, "grin", 1, 0.3]];
    beat = true;
  } else if (move === "sit") {
    const u = t % 7;
    const sit = smooth(seg(u, 1.1, 2.1)) * (1 - smooth(seg(u, 4.7, 5.7)));
    const a = idle(t, 4, 1, 0.5);
    const b = { ...sitting(70, 62), yaw: 0.5 };
    Object.assign(pose, a);
    pose.sit = sit > 0.5;
    pose.py = lerp(a.py!, b.py!, sit) + Math.sin(sit * Math.PI) * -6;
    pose.px = lerp(a.px!, b.px!, sit);
    pose.fA = { x: lerp(a.fA!.x, b.fA!.x, sit), y: 0, r: 0 };
    pose.fB = { x: lerp(a.fB!.x, b.fB!.x, sit), y: 0, r: 0 };
    pose.lean = lerp(a.lean!, 0.02, sit) + Math.sin(sit * Math.PI) * 0.25;
    pose.hA = { x: lerp(-3, 24, sit), y: lerp(92, 56, sit) };
    pose.hB = { x: lerp(3, 28, sit), y: lerp(92, 60, sit) };
    track = [[0, "neutral"], [1.0, "relief", 0.8, 0.5], [2.4, "happy", 0.6, 0.5], [4.6, "pain", 0.4, 0.4], [5.4, "neutral", 1, 0.5]];
    fx = () => seat(ctx, -6 * S, 70 * S);
  } else if (move === "phone") {
    Object.assign(pose, idle(t, 5, 1, 0.5));
    const tap = Math.sin(t * 12) * 2;
    pose.hB = { x: 42, y: 24 + tap };
    pose.hA = { x: 34, y: 28 - tap };
    pose.shA = "grip";
    pose.shB = "grip";
    pose.held = [{ kind: "phone", hand: "B", ang: -0.5 }];
    pose.headNod = 0.3;
    pose.aFront = true;
    track = [[0, "think", 0.7], [2, "smirk", 0.9, 0.4], [4, "laugh", 0.6, 0.3]];
  } else if (move === "sip") {
    Object.assign(pose, sitting(70, 62), { yaw: 0.55, sit: true });
    const u = (t % 3.6) / 3.6;
    const lift = smooth(seg(u, 0.08, 0.3)) * (1 - smooth(seg(u, 0.55, 0.72)));
    const tilt = smooth(seg(u, 0.3, 0.42)) * (1 - smooth(seg(u, 0.48, 0.58)));
    pose.hB = { x: lerp(32, 14, lift), y: lerp(52, -18, lift) };
    pose.shB = "grip";
    pose.held = [{ kind: "cup", hand: "B", ang: -tilt * 0.5 }];
    pose.headNod = -tilt * 0.12;
    track = [[0, "relief", 0.6], [0.7, "sip", 1, 0.3], [1.7, "bliss", 1, 0.3], [2.6, "happy", 0.6, 0.4]];
    fx = () => seat(ctx, -6 * S, 70 * S);
  } else {
    Object.assign(pose, idle(t, 2, 1, 0.45));
    track = [[0, "neutral"], [2, "happy", 0.8, 0.5], [4, "doubt", 0.8, 0.4], [6, "neutral", 1, 0.5]];
    pose.headTurn = Math.sin(t * 0.8) * 0.35;
  }
  pose.x = x;
  pose.y = 0;
  const cam: Cam = { x: camX, y: -360, z: 1.05 };
  beginView(ctx, FULL, cam, t);
  stage(ctx, cam, t, beat);
  if (fx && (move === "sit" || move === "sip")) fx();
  act(ctx, def, pose, track, t, null, wear, env);
  if (fx && !(move === "sit" || move === "sip")) fx();
  ctx.restore();
  const m = MOVES.find((q) => q.id === move);
  if (m) {
    ctx.fillStyle = "rgba(20,12,28,0.85)";
    ctx.beginPath();
    rrPath(ctx, 40, 60, W - 80, 130, 26);
    ctx.fill();
    txt(ctx, m.label, W / 2, 105, 56, "#ffd92e", 900);
    txt(ctx, m.en, W / 2, 160, 28, "#ffffff", 700);
  }
}

export { capsulePath, clamp, lerp };
