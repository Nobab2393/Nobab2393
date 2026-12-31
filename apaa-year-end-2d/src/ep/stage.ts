import { FACE_DEF, BODY_DEF, HandType, Pose } from './pose';
import { FootT, STYLES, computeSkeleton, gaitPose, standFeet, startPhase } from './rig';
import { Env, drawCharacter, drawGroundShadow, makeEnv } from './draw';
import { clamp, lerp, smooth, vnoise } from './math';

const TAU = Math.PI * 2;
const F = (o: Pose): Pose => ({ ...FACE_DEF, ...o });

export const SHEET_FACES: { name: string; face: Pose; hYaw?: number; hRoll?: number }[] = [
  { name: 'Neutral', face: F({ smA: 0.12, smB: 0.08 }) },
  { name: 'Joy', face: F({ browAy: 9, browBy: 8, happy: 0.95, eyeA: 0.6, eyeB: 0.6, smA: 1, smB: 1, teeth: 1, mOpen: 0.4, mWide: 0.9, blush: 0.4, squint: 0.5 }), hRoll: -5 },
  { name: 'Sad / tears', face: F({ browAi: 15, browBi: 15, browAa: -17, browBa: -16, eyeA: 0.66, eyeB: 0.64, squint: 0.25, slantA: -6, slantB: -6, lookY: 0.4, shine: 1.1, wet: 1, smA: -0.65, smB: -0.55, worry: 0.8, blush: 0.3, tearA: 0.55, tearB: 0.2, streak: 1 }), hRoll: 4 },
  { name: 'Anger', face: F({ browAa: 24, browBa: 24, browAy: -6, browBy: -6, eyeA: 0.62, eyeB: 0.6, slantA: 14, slantB: 14, press: 0.2, mOpen: 0.22, mWide: 0.7, teeth: 1, smA: -0.35, smB: -0.35, red: 0.55, vein: 1, nostril: 1, nose: 0.5, squint: 0.2 }) },
  { name: 'Shock', face: F({ browAy: 17, browBy: 17, browAi: 3, browBi: 3, eyeA: 1.22, eyeB: 1.22, pupil: 0.5, mOpen: 0.85, mWide: -0.25, smA: 0, smB: 0, pale: 0.4, sweat: 1 }) },
  { name: 'Fear', face: F({ browAi: 15, browBi: 15, browAa: -16, browBa: -16, browAy: 8, browBy: 8, eyeA: 1.15, eyeB: 1.15, pupil: 0.5, mOpen: 0.35, mWide: 0.6, teeth: 0.6, smA: -0.4, smB: -0.4, pale: 0.55, sweat: 1, wet: 0.4 }) },
  { name: 'Disgust', face: F({ nose: 1, eyeA: 0.5, eyeB: 0.5, squint: 0.55, slantA: 8, slantB: 8, browAa: 14, browBa: 14, smA: -0.8, smB: -0.8, mOpen: 0.22, tongue: 1, teeth: 0.4, nostril: 0.6 }), hYaw: 10 },
  { name: 'Savage + shades', face: F({ eyeA: 0.6, eyeB: 0.6, browAy: 12, browBy: -3, browBa: 14, smA: 1, smB: 0.1, teeth: 0.3, squint: 0.35, shades: 1 }), hYaw: -8, hRoll: 4 },
  { name: 'Lip-sync AA', face: F({ mOpen: 0.95, mWide: 0.12, smA: 0.15, smB: 0.1 }) },
  { name: 'Lip-sync OO', face: F({ mOpen: 0.55, mWide: -0.95, smA: 0, smB: 0 }) },
  { name: 'Lip-sync EE', face: F({ mOpen: 0.3, mWide: 0.95, teeth: 0.8, smA: 0.2, smB: 0.2 }) },
  { name: 'M / B / P  (closed)', face: F({ mOpen: 0, press: 0.6, smA: 0.0, smB: 0.0 }) },
];

export interface FigureOpts {
  cx: number; gy: number; scale: number; yaw: number;
  body: Pose; face: Pose; hands?: [HandType, HandType]; feet?: [FootT, FootT];
  t: number; env: Env; hair?: [number, number]; shadow?: number;
}
export const makeStageEnv = () => makeEnv({ L: [-0.86, -0.5], mul: [0.97, 1, 1.04], add: [0, 2, 8], ow: 5.2 });

export function drawFigure(ctx: CanvasRenderingContext2D, o: FigureOpts) {
  const sk = computeSkeleton({ yaw: o.yaw, body: o.body, feet: o.feet ?? standFeet(o.yaw, o.body.lift, o.body.tuck), ik: [null, null] });
  ctx.save();
  ctx.translate(o.cx, o.gy);
  ctx.scale(o.scale, o.scale);
  drawGroundShadow(ctx, o.env, sk, 0, 0, (o.shadow ?? 1) * 0.9);
  drawCharacter(ctx, o.env, sk, {
    rx: 0, ry: 0, face: o.face, hands: o.hands ?? ['relaxed', 'relaxed'], hair: o.hair ?? [0, 0], swing: [0, 0], time: o.t,
    breath: 0.5 + 0.5 * Math.sin((o.t * TAU) / 3.3),
  });
  ctx.restore();
  return sk;
}

/** breathing / sway / blink so even the model sheet is never a statue */
export function lifeBody(body: Pose, t: number): Pose {
  const b: Pose = { ...BODY_DEF, ...body };
  const br = Math.sin((t * TAU) / 3.3);
  b.shrug += br * 2.4; b.lean += br * 0.5;
  b.shiftX += vnoise(t * 0.45) * 6; b.hYaw += vnoise(t * 0.5) * 2; b.hPitch += vnoise(t * 0.37 + 3) * 1.5; b.hRoll += vnoise(t * 0.29 + 9) * 1.2;
  return b;
}
export function lifeFace(face: Pose, t: number, seed = 0): Pose {
  const f = { ...face };
  const ph = (t + seed * 0.9) % 3.1;
  const u = ph / 0.17;
  const bl = u >= 0 && u < 1 ? (u < 0.32 ? u / 0.32 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5) : 0;
  f.eyeA *= 1 - bl; f.eyeB *= 1 - bl;
  f.lookX += vnoise(t * 1.2 + seed) * 0.08; f.lookY += vnoise(t * 1.0 + seed * 2) * 0.05;
  return f;
}

export function drawHeadCell(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number, w: number, h: number, face: Pose, label: string, t: number, seed: number, hYaw = 0, hRoll = 0) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#3a4676'); g.addColorStop(1, '#262d52');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const body = lifeBody({ hYaw, hRoll, hPitch: 0 }, t);
  body.hYaw += hYaw; body.hRoll += hRoll;
  const sk = computeSkeleton({ yaw: 0, body, feet: standFeet(0), ik: [null, null] });
  ctx.translate(x + w / 2, y + h * 0.45);
  const sc = h / 372;
  ctx.scale(sc, sc);
  drawCharacter(ctx, env, sk, { rx: -sk.headC[0], ry: sk.headC[1] - 4, face: lifeFace(face, t, seed), hands: ['relaxed', 'relaxed'], hair: [0, 0], swing: [0, 0], time: t, breath: 0 });
  ctx.restore();
  ctx.fillStyle = 'rgba(8,10,26,0.72)'; ctx.beginPath(); ctx.roundRect(x + 10, y + h - 40, w - 20, 30, 15); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h - 25);
}

// ------------------------------------------------------------ movement test modes
export type TestMode = 'idle' | 'sad' | 'walk' | 'strut' | 'run' | 'jump' | 'dance' | 'faces';
export const TEST_MODES: { id: TestMode; label: string; note: string }[] = [
  { id: 'idle', label: 'Idle (alive)', note: 'Breathing, weight shift, head micro-motion, blinks — never a statue.' },
  { id: 'sad', label: 'Slow sad walk', note: 'Short steps, head down, slumped shoulders. Feet plant on the ground ticks.' },
  { id: 'walk', label: 'Normal walk', note: 'Opposite arm swing, hip sway, heel-to-toe foot roll.' },
  { id: 'strut', label: 'Proud strut', note: 'Chest out, wide hip sway, shoulder pop.' },
  { id: 'run', label: 'Run', note: 'Forward lean, flight phase (both feet off the ground), arms pump, hair streams back.' },
  { id: 'jump', label: 'Jump', note: 'Crouch anticipation → stretch → tucked flight → landing squash → recovery. Shadow shows height.' },
  { id: 'dance', label: 'Dance on the beat', note: '140 BPM groove: knee dips, head nods, alternating arm pumps, weight shifts.' },
  { id: 'faces', label: 'Expression tour', note: 'Every emotion morphs through in-between shapes — no sticker swaps.' },
];
export const TEST_SPEED: Record<string, number> = { sad: 125, walk: 330, strut: 300, run: 1050 };

export interface TestFrame { body: Pose; feet: [FootT, FootT]; yaw: number; face: Pose; scroll: number; lift: number; hair: [number, number]; hands: [HandType, HandType] }
export function testFrame(mode: TestMode, t: number): TestFrame {
  let body: Pose = { ...BODY_DEF };
  let yaw = 90, face: Pose = F({ smA: 0.15, smB: 0.1 });
  let feet: [FootT, FootT] | null = null;
  let scroll = 0, lift = 0;
  let hair: [number, number] = [0, 0];
  let hands: [HandType, HandType] = ['relaxed', 'relaxed'];
  if (mode === 'sad' || mode === 'walk' || mode === 'strut' || mode === 'run') {
    const st = STYLES[mode];
    const v = TEST_SPEED[mode];
    const ph = startPhase(mode) + (v * t) / st.D;
    const g = gaitPose(mode, ph, yaw, 1, 1);
    feet = g.feet;
    for (const k in g.body) body[k] = (body[k] ?? 0) + g.body[k];
    scroll = v * t;
    if (mode === 'sad') { body.hPitch += 18; face = F({ browAi: 9, browBi: 9, browAa: -10, browBa: -10, eyeA: 0.7, eyeB: 0.72, lookY: 0.7, wet: 0.5, smA: -0.4, smB: -0.3, worry: 0.5 }); }
    if (mode === 'strut') { body.hPitch -= 6; face = F({ eyeA: 0.65, eyeB: 0.62, browAy: 8, smA: 0.9, smB: 0.2, squint: 0.3, teeth: 0.2 }); hands = ['fist', 'fist']; }
    if (mode === 'run') { face = F({ browAa: 10, browBa: 10, eyeA: 0.8, eyeB: 0.8, mOpen: 0.4 + 0.2 * Math.sin(t * 9), mWide: 0.5, teeth: 0.8, sweat: 0.7, squint: 0.2 }); hair = [-18 + Math.sin(t * 12) * 4, 5]; hands = ['fist', 'fist']; }
    if (mode === 'walk') { hair = [-4, 1]; face = F({ smA: 0.35, smB: 0.3 }); }
  } else if (mode === 'jump') {
    const c = 1.7, u = t % c;
    let drop = 0, lft = 0, tuck = 0, lean = 0, arms = 0;
    if (u < 0.3) { const k = smooth(u / 0.3); drop = 78 * k; lean = 14 * k; arms = -40 * k; }
    else if (u < 0.42) { const k = (u - 0.3) / 0.12; drop = lerp(78, -10, k); lean = lerp(14, -4, k); arms = lerp(-40, 150, k); }
    else if (u < 1.0) { const k = (u - 0.42) / 0.58; lft = 170 * 4 * k * (1 - k); tuck = Math.sin(Math.PI * clamp(k * 1.05)) ; arms = 150 - 40 * k; lean = -2; }
    else if (u < 1.22) { const k = (u - 1.0) / 0.22; drop = 84 * Math.sin(Math.PI * clamp(k) * 0.5) ; lean = 12; arms = 40 * (1 - k); }
    else { const k = smooth((u - 1.22) / 0.4); drop = 84 * (1 - k); arms = 0; }
    body = { ...body, drop, lift: lft, tuck, lean, aSw: arms * 0.9, bSw: arms * 0.9, aAbd: 25 + Math.abs(arms) * 0.25, bAbd: 25 + Math.abs(arms) * 0.25, aFl: 20, bFl: 20, hPitch: -lean * 0.5 };
    feet = standFeet(yaw, lft, tuck);
    lift = lft;
    face = F({ browAy: lft > 5 ? 8 : -2, browBy: lft > 5 ? 8 : -2, eyeA: 0.9, eyeB: 0.9, mOpen: lft > 5 ? 0.6 : 0.1, mWide: 0.4, smA: 0.6, smB: 0.6, teeth: lft > 5 ? 1 : 0 });
    yaw = 35;
    feet = standFeet(yaw, lft, tuck);
  } else if (mode === 'dance') {
    const bt = (t * 140) / 60; const fr = bt - Math.floor(bt); const hit = Math.exp(-fr * 4);
    const side = Math.floor(bt) % 2 ? 1 : -1;
    body = { ...body, drop: 22 * hit + 8, hPitch: 8 * hit - 3, shrug: 6 * hit, shiftX: 26 * Math.sin(bt * Math.PI), hRoll: 6 * Math.sin(bt * Math.PI), hipTw: 12 * Math.sin(bt * Math.PI), twist: -10 * Math.sin(bt * Math.PI), bend: 5 * Math.sin(bt * Math.PI),
      aSw: side > 0 ? 8 : -5, aAbd: side > 0 ? 112 + 8 * hit : 32, aFl: side > 0 ? 28 : 95, aTw: side > 0 ? 0 : -32,
      bSw: side > 0 ? -5 : 8, bAbd: side > 0 ? 32 : 112 + 8 * hit, bFl: side > 0 ? 95 : 28, bTw: side > 0 ? -32 : 0 };
    yaw = 20 * Math.sin(bt * 0.5 * Math.PI);
    feet = standFeet(yaw);
    const lf = Math.max(0, Math.sin(bt * Math.PI)) * 34;
    const sgn = Math.floor(bt) % 2 ? 1 : -1;
    feet = [feet[0], feet[1]];
    feet[sgn > 0 ? 0 : 1] = { ...feet[sgn > 0 ? 0 : 1], p: [feet[sgn > 0 ? 0 : 1].p[0], feet[sgn > 0 ? 0 : 1].p[1] + lf, feet[sgn > 0 ? 0 : 1].p[2]] };
    hands = ['open', 'open'];
    face = F({ eyeA: 0.6, eyeB: 0.6, happy: 0.5, smA: 0.9, smB: 0.9, teeth: 0.8, browAy: 6, browBy: 6, squint: 0.4 });
  } else if (mode === 'faces') {
    yaw = 0;
    const per = 1.7;
    const i = Math.floor(t / per) % 8, j = (i + 1) % 8;
    const u = smooth(((t % per) - (per - 0.6)) / 0.6);
    const a = SHEET_FACES[i].face, b = SHEET_FACES[j].face;
    const o: Pose = {};
    for (const k in a) o[k] = lerp(a[k], b[k], u);
    face = o;
    body.hRoll = (SHEET_FACES[i].hRoll ?? 0) * (1 - u) + (SHEET_FACES[j].hRoll ?? 0) * u;
    body.hYaw = (SHEET_FACES[i].hYaw ?? 0) * (1 - u) + (SHEET_FACES[j].hYaw ?? 0) * u;
  } else { yaw = 20; }
  const lb = lifeBody(body, t);
  return { body: lb, feet: feet ?? standFeet(yaw, lb.lift, lb.tuck), yaw, face: lifeFace(face, t, 0), scroll, lift, hair, hands };
}
