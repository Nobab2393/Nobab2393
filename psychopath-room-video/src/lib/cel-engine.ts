import {
  CharacterPalette,
  CharacterProportions,
  FaceState,
  GestureType,
  StoryBeat,
} from "@/db/schema";

export type Viseme = "CLOSED" | "AA" | "OO" | "EE" | "SMALL";

export interface VisemeFrame {
  timeSec: number;
  viseme: Viseme;
  jawOpen: number; // 0..1
}

/**
 * Converts Bangla or English dialogue into a word-and-syllable synced viseme timeline.
 * Ensures mouth closes on M/B/P (ম,ব,প,ভ,ফ), opens wide on AA (আ,অ), rounds on OO (ও,উ),
 * stretches on EE (ই,এ), and rests closed between clauses/silence.
 */
export function buildVisemeTimeline(
  spokenText: string,
  startSec: number,
  endSec: number,
  speaker: StoryBeat["speaker"]
): VisemeFrame[] {
  const dur = Math.max(0.2, endSec - startSec);
  if (speaker === "SILENCE" || !spokenText.trim()) {
    return [{ timeSec: startSec, viseme: "CLOSED", jawOpen: 0 }];
  }

  const chars = Array.from(spokenText.trim());
  const step = dur / Math.max(chars.length, 1);
  const frames: VisemeFrame[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const t = startSec + i * step;
    let viseme: Viseme = "SMALL";
    let jawOpen = 0.35;

    if (/[\s.,!?।—\-:'"‘’“”]/.test(ch)) {
      viseme = "CLOSED";
      jawOpen = 0;
    } else if (/[মবপভফmbpMBP]/.test(ch)) {
      viseme = "CLOSED";
      jawOpen = 0.05;
    } else if (/[আঅাaA]/.test(ch)) {
      viseme = "AA";
      jawOpen = 0.95;
    } else if (/[উঊওৌুূোoOuU]/.test(ch)) {
      viseme = "OO";
      jawOpen = 0.7;
    } else if (/[ইঈএঐিীেৈeEiIyY]/.test(ch)) {
      viseme = "EE";
      jawOpen = 0.45;
    } else {
      viseme = i % 3 === 0 ? "AA" : i % 2 === 0 ? "SMALL" : "EE";
      jawOpen = viseme === "AA" ? 0.65 : 0.35;
    }

    frames.push({ timeSec: t, viseme, jawOpen });
  }

  // Ensure clean close at end of line
  frames.push({ timeSec: endSec - 0.05, viseme: "CLOSED", jawOpen: 0 });
  return frames;
}

export function getVisemeAtTime(
  frames: VisemeFrame[],
  t: number
): { viseme: Viseme; jawOpen: number } {
  if (!frames.length) return { viseme: "CLOSED", jawOpen: 0 };
  let active = frames[0];
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].timeSec <= t) {
      active = frames[i];
    } else {
      break;
    }
  }
  return { viseme: active.viseme, jawOpen: active.jawOpen };
}

/**
 * Computes natural blink factor (0 = open, 1 = fully closed) every 2-4 seconds
 * for 1-2 frames at 24fps, plus extra emotional beat blinks.
 */
export function getBlinkClosure(
  t: number,
  extraBlinkAtSec?: number
): number {
  const period = 3.1;
  const phase = t % period;
  // 2 frames at 24fps ~ 0.09s
  if (phase >= 2.25 && phase <= 2.38) {
    const mid = (phase - 2.25) / 0.13;
    return mid < 0.5 ? mid * 2 : (1 - mid) * 2;
  }
  if (extraBlinkAtSec !== undefined) {
    const diff = Math.abs(t - extraBlinkAtSec);
    if (diff <= 0.08) {
      return 1 - diff / 0.08;
    }
  }
  return 0;
}

/**
 * Smooth cartoon gesture envelope: quick out, hold beat, settle back with follow-through.
 */
function getGestureEnvelope(t: number, start: number, end: number, peak: number): number {
  if (t < start || t > end) return 0;
  const riseDur = Math.min(0.35, Math.max(0.15, peak - start));
  const fallStart = Math.min(end - 0.15, peak + 0.65);
  if (t < peak) {
    const p = Math.max(0, (t - (peak - riseDur)) / riseDur);
    // slight overshoot follow-through
    return Math.min(1.08, p < 0.8 ? p / 0.8 : 1 + Math.sin(((p - 0.8) / 0.2) * Math.PI) * 0.08);
  }
  if (t <= fallStart) return 1;
  const fallP = (t - fallStart) / Math.max(0.2, end - fallStart);
  return Math.max(0, 1 - fallP);
}

export interface CharacterRenderParams {
  x: number;
  y: number;
  scale: number;
  t: number; // absolute time in seconds (quantized to 24fps by caller or inside)
  palette: CharacterPalette;
  proportions: CharacterProportions;
  emotion: FaceState;
  eyeState: StoryBeat["eyeState"];
  browState: StoryBeat["browState"];
  eyeline: StoryBeat["eyeline"];
  gesture: GestureType;
  bodyAction: StoryBeat["bodyAction"];
  viseme: Viseme;
  jawOpen: number;
  blinkClosure: number;
  beatStartSec?: number;
  beatEndSec?: number;
  gesturePeakSec?: number;
  isTalking?: boolean;
  neuronFx?: boolean;
}

/**
 * Draws a strictly 2D cel-shaded character:
 * - Bold clean ink outlines
 * - Flat color fills
 * - ONE hard-edged cel shadow shape per surface (no soft gradients)
 */
export function drawCelCharacter(
  ctx: CanvasRenderingContext2D,
  p: CharacterRenderParams
) {
  // Snap time to 24fps for authentic cel-shaded cadence
  const fpsTime = Math.floor(p.t * 24) / 24;

  const beatStart = p.beatStartSec ?? 0;
  const beatEnd = p.beatEndSec ?? 10;
  const peak = p.gesturePeakSec ?? (beatStart + beatEnd) / 2;
  const gEnv = getGestureEnvelope(fpsTime, beatStart, beatEnd, peak);

  // Subtle living breathing & idle sway (settles slightly when speaking)
  const breatheScale = p.isTalking ? 0.65 : 1.0;
  const breathe = Math.sin(fpsTime * 2.4) * 3.5 * breatheScale;
  const swayX = Math.sin(fpsTime * 1.15) * 4.0 * breatheScale;
  const weightTilt = Math.sin(fpsTime * 1.15) * 0.018 * breatheScale;

  // Planted 1-2 step motion (discrete crisp step)
  let stepX = 0;
  let stepBob = 0;
  if (p.bodyAction === "step_right" || p.bodyAction === "step_left") {
    const dir = p.bodyAction === "step_right" ? 1 : -1;
    const progress = Math.min(1, Math.max(0, (fpsTime - beatStart) / 0.9));
    // Two small steps
    stepX = dir * progress * 42;
    stepBob = progress < 0.95 ? Math.abs(Math.sin(progress * Math.PI * 2)) * -7 : 0;
  } else if (p.bodyAction === "recoil") {
    const progress = Math.min(1, Math.max(0, (fpsTime - beatStart) / 0.35));
    stepX = -26 * Math.sin(progress * Math.PI * 0.5);
  } else if (p.bodyAction === "lean_in") {
    stepX = 16 * gEnv;
  }

  const isHanging = p.bodyAction === "hang_edge" || p.gesture === "hanging_slip";
  const hangTrembleX = isHanging ? Math.sin(fpsTime * 28) * 2.2 : 0;
  const hangSwayAngle = isHanging ? Math.sin(fpsTime * 2.2) * 0.04 : 0;

  ctx.save();
  ctx.translate(p.x + swayX + stepX + hangTrembleX, p.y + stepBob);
  ctx.scale(p.scale, p.scale);
  ctx.rotate(weightTilt + hangSwayAngle);

  const ink = p.palette.outline;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Neuron-firing FX for Scene 3 deduction
  if (p.neuronFx) {
    drawNeuronFx(ctx, fpsTime);
  }

  // Ground shadow (flat hard-edged oval, unless hanging over pit)
  if (!isHanging) {
    ctx.fillStyle = "rgba(10, 12, 18, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 290, 92, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- LEGS & FEET ---
  const leftStepLift =
    (p.bodyAction === "step_left" || p.bodyAction === "step_right") &&
    Math.sin(((fpsTime - beatStart) / 0.9) * Math.PI * 2) > 0
      ? -10
      : 0;
  const rightStepLift =
    (p.bodyAction === "step_left" || p.bodyAction === "step_right") &&
    Math.sin(((fpsTime - beatStart) / 0.9) * Math.PI * 2) < 0
      ? -10
      : 0;

  const legSway = isHanging ? Math.sin(fpsTime * 3.5) * 10 : 0;

  // Left Leg
  drawCelLimb(ctx, -32, 125, -40 + legSway, 265 + leftStepLift, 28, p.palette.pants, p.palette.pantsShadow, ink);
  // Right Leg
  drawCelLimb(ctx, 32, 125, 42 + legSway * 0.8, 265 + rightStepLift, 28, p.palette.pants, p.palette.pantsShadow, ink);

  // Shoes (cel-shaded flat)
  drawCelShoe(ctx, -44 + legSway, 272 + leftStepLift, -1, p.palette.hair, ink);
  drawCelShoe(ctx, 44 + legSway * 0.8, 272 + rightStepLift, 1, p.palette.hair, ink);

  // --- TORSO (JACKET + SHIRT) with gentle breathing ---
  ctx.save();
  ctx.translate(0, breathe);

  // Jacket Base
  ctx.fillStyle = p.palette.jacket;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-64, -22);
  ctx.lineTo(64, -22);
  ctx.lineTo(54, 132);
  ctx.lineTo(-54, 132);
  ctx.closePath();
  ctx.fill();

  // ONE hard-edged shadow on right/bottom of jacket
  ctx.fillStyle = p.palette.jacketShadow;
  ctx.beginPath();
  ctx.moveTo(18, -20);
  ctx.lineTo(62, -20);
  ctx.lineTo(52, 130);
  ctx.lineTo(8, 130);
  ctx.quadraticCurveTo(28, 55, 18, -20);
  ctx.closePath();
  ctx.fill();

  // Jacket outline
  ctx.beginPath();
  ctx.moveTo(-64, -22);
  ctx.lineTo(64, -22);
  ctx.lineTo(54, 132);
  ctx.lineTo(-54, 132);
  ctx.closePath();
  ctx.stroke();

  // Inner Shirt V-Collar
  ctx.fillStyle = p.palette.shirt;
  ctx.beginPath();
  ctx.moveTo(-24, -22);
  ctx.lineTo(24, -22);
  ctx.lineTo(0, 74);
  ctx.closePath();
  ctx.fill();
  // Hard cel shadow inside collar
  ctx.fillStyle = p.palette.shirtShadow;
  ctx.beginPath();
  ctx.moveTo(2, -22);
  ctx.lineTo(24, -22);
  ctx.lineTo(0, 74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jacket Lapels (bold ink lines)
  ctx.beginPath();
  ctx.moveTo(-36, -22);
  ctx.lineTo(-14, 40);
  ctx.lineTo(-26, 54);
  ctx.moveTo(36, -22);
  ctx.lineTo(14, 40);
  ctx.lineTo(26, 54);
  ctx.stroke();

  // --- ARMS & STORY GESTURES ---
  drawCelArmsForGesture(ctx, p.gesture, gEnv, fpsTime, p.palette, ink);

  // --- NECK & HEAD ---
  const headTilt =
    p.emotion === "thinking"
      ? -0.07
      : p.emotion === "shocked"
      ? 0.05
      : Math.sin(fpsTime * 1.4) * 0.025;
  const headNod = p.isTalking ? Math.sin(fpsTime * 5.2) * 2.2 : Math.sin(fpsTime * 1.8) * 1.2;

  ctx.save();
  ctx.translate(0, -34 + headNod);
  ctx.rotate(headTilt);

  // Neck
  ctx.fillStyle = p.palette.skin;
  ctx.fillRect(-16, -24, 32, 34);
  // Hard neck shadow
  ctx.fillStyle = p.palette.skinShadow;
  ctx.beginPath();
  ctx.moveTo(-16, -20);
  ctx.lineTo(16, -20);
  ctx.lineTo(16, -4);
  ctx.lineTo(-16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeRect(-16, -24, 32, 34);

  // Ears
  drawCelEar(ctx, -56, -82, -1, p.palette, ink);
  drawCelEar(ctx, 56, -82, 1, p.palette, ink);

  // Head Shape (sharp anime/2D cartoon jaw)
  ctx.fillStyle = p.palette.skin;
  ctx.beginPath();
  ctx.moveTo(-54, -125);
  ctx.lineTo(54, -125);
  ctx.lineTo(52, -62);
  ctx.lineTo(24, -22);
  ctx.lineTo(0, -16);
  ctx.lineTo(-24, -22);
  ctx.lineTo(-52, -62);
  ctx.closePath();
  ctx.fill();

  // ONE Hard-Edged Cheek/Jaw Cel Shadow
  ctx.fillStyle = p.palette.skinShadow;
  ctx.beginPath();
  ctx.moveTo(26, -124);
  ctx.lineTo(53, -124);
  ctx.lineTo(51, -62);
  ctx.lineTo(24, -22);
  ctx.lineTo(0, -16);
  ctx.lineTo(18, -32);
  ctx.lineTo(34, -74);
  ctx.closePath();
  ctx.fill();

  // Head Outline
  ctx.lineWidth = 6;
  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-54, -125);
  ctx.lineTo(54, -125);
  ctx.lineTo(52, -62);
  ctx.lineTo(24, -22);
  ctx.lineTo(0, -16);
  ctx.lineTo(-24, -22);
  ctx.lineTo(-52, -62);
  ctx.closePath();
  ctx.stroke();

  // --- FACE: EYES, BROWS, NOSE, MOUTH ---
  drawCelEyesAndBrows(ctx, {
    palette: p.palette,
    eyeState: p.eyeState,
    browState: p.browState,
    eyeline: p.eyeline,
    blinkClosure: p.blinkClosure,
    fpsTime,
  });

  // Glasses if enabled
  if (p.proportions.hasGlasses) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(-44, -104, 34, 24);
    ctx.strokeRect(10, -104, 34, 24);
    ctx.beginPath();
    ctx.moveTo(-10, -93);
    ctx.lineTo(10, -93);
    ctx.stroke();
  }

  // Cel Nose (simple clean line + tiny hard shadow dot)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -82);
  ctx.lineTo(-5, -62);
  ctx.lineTo(4, -60);
  ctx.stroke();

  // Lip Sync Mouth
  drawCelMouth(ctx, {
    viseme: p.viseme,
    jawOpen: p.jawOpen,
    emotion: p.emotion,
    isTalking: !!p.isTalking,
    fpsTime,
    ink,
  });

  // --- HAIR (bold spikes + single hard cel shadow) ---
  drawCelHair(ctx, p.palette, p.proportions.hairStyle, ink);

  // Sweat drop when scared/tense
  if (p.emotion === "fear" || p.emotion === "shocked") {
    const dropY = (fpsTime * 22) % 16;
    ctx.fillStyle = "#38BDF8";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, -118 + dropY);
    ctx.quadraticCurveTo(48, -104 + dropY, 40, -100 + dropY);
    ctx.quadraticCurveTo(32, -104 + dropY, 40, -118 + dropY);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // head
  ctx.restore(); // torso
  ctx.restore(); // root
}

function drawCelLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  fill: string,
  shadow: string,
  ink: string
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (width / 2);
  const ny = (dx / len) * (width / 2);

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1 - nx, y1 - ny);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2 + nx * 0.85, y2 + ny * 0.85);
  ctx.lineTo(x2 - nx * 0.85, y2 - ny * 0.85);
  ctx.closePath();
  ctx.fill();

  // Hard shadow strip
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * 0.15, y1 + ny * 0.15);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2 + nx * 0.85, y2 + ny * 0.85);
  ctx.lineTo(x2 + nx * 0.15, y2 + ny * 0.15);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x1 - nx, y1 - ny);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2 + nx * 0.85, y2 + ny * 0.85);
  ctx.lineTo(x2 - nx * 0.85, y2 - ny * 0.85);
  ctx.closePath();
  ctx.stroke();
}

function drawCelShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  fill: string,
  ink: string
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 8);
  ctx.lineTo(x + 14, y - 8);
  ctx.lineTo(x + dir * 24, y + 14);
  ctx.lineTo(x - dir * 14, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawCelEar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: number,
  palette: CharacterPalette,
  ink: string
) {
  ctx.fillStyle = palette.skinShadow;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(x, y, 10, 16, side * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawCelHair(
  ctx: CanvasRenderingContext2D,
  palette: CharacterPalette,
  style: CharacterProportions["hairStyle"],
  ink: string
) {
  ctx.fillStyle = palette.hair;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.5;

  ctx.beginPath();
  if (style === "sleek_bob") {
    ctx.moveTo(-60, -85);
    ctx.quadraticCurveTo(-62, -162, 0, -164);
    ctx.quadraticCurveTo(62, -162, 60, -85);
    ctx.lineTo(48, -112);
    ctx.lineTo(14, -104);
    ctx.lineTo(-10, -120);
    ctx.lineTo(-46, -108);
    ctx.closePath();
  } else {
    // Spiky anime/cel genius silhouette
    ctx.moveTo(-58, -90);
    ctx.lineTo(-68, -126);
    ctx.lineTo(-46, -138);
    ctx.lineTo(-52, -164);
    ctx.lineTo(-18, -154);
    ctx.lineTo(4, -176);
    ctx.lineTo(24, -152);
    ctx.lineTo(54, -162);
    ctx.lineTo(48, -134);
    ctx.lineTo(66, -120);
    ctx.lineTo(54, -88);
    ctx.lineTo(42, -116);
    ctx.lineTo(22, -102);
    ctx.lineTo(4, -124);
    ctx.lineTo(-18, -100);
    ctx.lineTo(-38, -118);
    ctx.closePath();
  }
  ctx.fill();

  // ONE hard-edged shadow on right side of hair
  ctx.fillStyle = palette.hairShadow;
  ctx.beginPath();
  ctx.moveTo(6, -174);
  ctx.lineTo(24, -152);
  ctx.lineTo(54, -162);
  ctx.lineTo(48, -134);
  ctx.lineTo(66, -120);
  ctx.lineTo(54, -88);
  ctx.lineTo(42, -116);
  ctx.lineTo(22, -102);
  ctx.lineTo(12, -140);
  ctx.closePath();
  ctx.fill();

  // Crisp cel highlight bar (flat, no gradient)
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.moveTo(-34, -142);
  ctx.lineTo(-10, -148);
  ctx.lineTo(-14, -134);
  ctx.lineTo(-38, -130);
  ctx.closePath();
  ctx.fill();

  // Re-stroke hair outline cleanly
  ctx.beginPath();
  if (style === "sleek_bob") {
    ctx.moveTo(-60, -85);
    ctx.quadraticCurveTo(-62, -162, 0, -164);
    ctx.quadraticCurveTo(62, -162, 60, -85);
    ctx.lineTo(48, -112);
    ctx.lineTo(14, -104);
    ctx.lineTo(-10, -120);
    ctx.lineTo(-46, -108);
    ctx.closePath();
  } else {
    ctx.moveTo(-58, -90);
    ctx.lineTo(-68, -126);
    ctx.lineTo(-46, -138);
    ctx.lineTo(-52, -164);
    ctx.lineTo(-18, -154);
    ctx.lineTo(4, -176);
    ctx.lineTo(24, -152);
    ctx.lineTo(54, -162);
    ctx.lineTo(48, -134);
    ctx.lineTo(66, -120);
    ctx.lineTo(54, -88);
    ctx.lineTo(42, -116);
    ctx.lineTo(22, -102);
    ctx.lineTo(4, -124);
    ctx.lineTo(-18, -100);
    ctx.lineTo(-38, -118);
    ctx.closePath();
  }
  ctx.stroke();
}

function drawCelEyesAndBrows(
  ctx: CanvasRenderingContext2D,
  opts: {
    palette: CharacterPalette;
    eyeState: StoryBeat["eyeState"];
    browState: StoryBeat["browState"];
    eyeline: StoryBeat["eyeline"];
    blinkClosure: number;
    fpsTime: number;
  }
) {
  const { palette, eyeState, browState, eyeline, blinkClosure, fpsTime } = opts;
  const ink = palette.outline;

  const baseHeight =
    eyeState === "wide"
      ? 24
      : eyeState === "half"
      ? 11
      : eyeState === "narrow"
      ? 10
      : 18;

  const openHeight = Math.max(1.5, baseHeight * (1 - blinkClosure));

  let lookX = 0;
  let lookY = 0;
  if (eyeline === "left") lookX = -5;
  else if (eyeline === "right") lookX = 5;
  else if (eyeline === "down_away") {
    lookX = -3;
    lookY = 4;
  } else if (eyeline === "up_think") {
    lookX = 4;
    lookY = -4;
  }

  // Tremble pupil for Scene 3 deduction
  const trembleX = eyeState === "tremble" ? Math.sin(fpsTime * 42) * 2.4 : 0;
  const trembleY = eyeState === "tremble" ? Math.cos(fpsTime * 37) * 1.5 : 0;

  [-24, 24].forEach((cx) => {
    const cy = -92;
    if (blinkClosure > 0.85) {
      // Closed blink line
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 2);
      ctx.quadraticCurveTo(cx, cy + 6, cx + 14, cy + 2);
      ctx.stroke();
    } else {
      // Sclera
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 14, openHeight / 2 + 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Clip iris inside sclera
      ctx.save();
      ctx.clip();
      // Iris
      const irisRadius = eyeState === "wide" ? 6.2 : 8.2;
      ctx.fillStyle = palette.eyeIris;
      ctx.beginPath();
      ctx.arc(cx + lookX + trembleX, cy + lookY + trembleY, irisRadius, 0, Math.PI * 2);
      ctx.fill();
      // Pupil
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(
        cx + lookX + trembleX,
        cy + lookY + trembleY,
        eyeState === "wide" ? 3.2 : 4.2,
        0,
        Math.PI * 2
      );
      ctx.fill();
      // Crisp white specular dot
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx + lookX - 2.5, cy + lookY - 2.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Eye outline
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 14, openHeight / 2 + 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // Eyebrows acting WITH the eyes
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.5;
  [-24, 24].forEach((cx, idx) => {
    const isRight = idx === 1;
    let yOff = -112;
    let tilt = 0;
    if (browState === "raised") {
      yOff = -119;
      tilt = isRight ? 4 : -4;
    } else if (browState === "furrowed") {
      yOff = -108;
      tilt = isRight ? -7 : 7;
    } else if (browState === "worried") {
      yOff = -114;
      tilt = isRight ? 7 : -7;
    } else if (browState === "one_up") {
      yOff = isRight ? -119 : -110;
      tilt = isRight ? 5 : -2;
    }

    ctx.beginPath();
    ctx.moveTo(cx - 14, yOff - tilt * 0.5);
    ctx.quadraticCurveTo(cx, yOff - 4, cx + 14, yOff + tilt * 0.5);
    ctx.stroke();
  });
}

function drawCelMouth(
  ctx: CanvasRenderingContext2D,
  opts: {
    viseme: Viseme;
    jawOpen: number;
    emotion: FaceState;
    isTalking: boolean;
    fpsTime: number;
    ink: string;
  }
) {
  const { viseme, jawOpen, emotion, isTalking, fpsTime, ink } = opts;
  const mx = 0;
  const my = -42;

  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;

  // Resting mouth when not speaking
  if (!isTalking || viseme === "CLOSED") {
    if (emotion === "happy") {
      ctx.beginPath();
      ctx.moveTo(mx - 14, my - 2);
      ctx.quadraticCurveTo(mx, my + 8, mx + 14, my - 2);
      ctx.stroke();
    } else if (emotion === "fear" || emotion === "sad") {
      const tremble = emotion === "fear" ? Math.sin(fpsTime * 30) * 1.5 : 0;
      ctx.beginPath();
      ctx.moveTo(mx - 12, my + 3 + tremble);
      ctx.quadraticCurveTo(mx, my - 4 + tremble, mx + 12, my + 3 + tremble);
      ctx.stroke();
    } else if (emotion === "shocked") {
      ctx.fillStyle = "#7F1D1D";
      ctx.beginPath();
      ctx.ellipse(mx, my + 2, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Pressed / confident slight line
      ctx.beginPath();
      ctx.moveTo(mx - 11, my);
      ctx.lineTo(mx + 11, my - (emotion === "thinking" ? 2 : 0));
      ctx.stroke();
    }
    return;
  }

  // Active Lip-Sync Viseme Shapes
  const openY = 4 + jawOpen * 13;
  ctx.fillStyle = "#7F1D1D";

  if (viseme === "AA") {
    ctx.beginPath();
    ctx.moveTo(mx - 14, my - 4);
    ctx.quadraticCurveTo(mx, my - 6, mx + 14, my - 4);
    ctx.quadraticCurveTo(mx + 12, my + openY, mx, my + openY + 2);
    ctx.quadraticCurveTo(mx - 12, my + openY, mx - 14, my - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Upper teeth bar
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(mx - 9, my - 3, 18, 4);
  } else if (viseme === "OO") {
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, 8, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (viseme === "EE") {
    ctx.beginPath();
    ctx.rect(mx - 15, my - 3, 30, 8);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(mx - 13, my - 2, 26, 3);
    ctx.strokeRect(mx - 15, my - 3, 30, 8);
  } else {
    // SMALL
    ctx.beginPath();
    ctx.ellipse(mx, my + 1, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawCelArmsForGesture(
  ctx: CanvasRenderingContext2D,
  gesture: GestureType,
  gEnv: number,
  fpsTime: number,
  palette: CharacterPalette,
  ink: string
) {
  const idleSway = Math.sin(fpsTime * 2.4) * 4;

  // Default relaxed elbow/hand positions
  let lElbow = { x: -78, y: 42 + idleSway };
  let lHand = { x: -66, y: 108 + idleSway };
  let rElbow = { x: 78, y: 42 + idleSway };
  let rHand = { x: 66, y: 108 + idleSway };
  let rFingerPoint = false;
  let openPalms = false;

  switch (gesture) {
    case "thinking_chin":
      rElbow = { x: 66 - 14 * gEnv, y: 48 - 10 * gEnv };
      rHand = { x: 66 - 58 * gEnv, y: 108 - 136 * gEnv }; // finger to chin!
      lElbow = { x: -64, y: 46 };
      lHand = { x: 8 * gEnv - 30 * (1 - gEnv), y: 74 };
      break;
    case "warning_finger":
      rElbow = { x: 84, y: 30 - 20 * gEnv };
      rHand = { x: 78, y: 98 - 122 * gEnv };
      rFingerPoint = gEnv > 0.3;
      break;
    case "explaining_palms":
      lElbow = { x: -84, y: 38 };
      lHand = { x: -68 - 22 * gEnv, y: 102 - 48 * gEnv };
      rElbow = { x: 84, y: 38 };
      rHand = { x: 68 + 22 * gEnv, y: 102 - 48 * gEnv };
      openPalms = gEnv > 0.25;
      break;
    case "shock_freeze_drop":
      lElbow = { x: -82, y: 34 - 22 * gEnv };
      lHand = { x: -52, y: 94 - 90 * gEnv };
      rElbow = { x: 82, y: 34 - 22 * gEnv };
      rHand = { x: 52, y: 94 - 90 * gEnv };
      openPalms = true;
      break;
    case "excitement_lean":
      lElbow = { x: -72, y: 32 };
      lHand = { x: -34, y: 54 - 16 * gEnv };
      rElbow = { x: 72, y: 32 };
      rHand = { x: 34, y: 54 - 16 * gEnv };
      break;
    case "reach_button":
      rElbow = { x: 88 + 24 * gEnv, y: 20 - 12 * gEnv };
      rHand = { x: 96 + 68 * gEnv, y: 60 - 65 * gEnv };
      rFingerPoint = true;
      lElbow = { x: -74, y: 45 };
      lHand = { x: -60, y: 105 };
      break;
    case "hanging_slip":
      // Left hand grips upper ledge, right hand reaches/slips!
      lElbow = { x: -58, y: -56 };
      lHand = { x: -24, y: -158 };
      rElbow = { x: 74, y: -32 + Math.sin(fpsTime * 14) * 5 };
      rHand = { x: 64, y: -118 + Math.sin(fpsTime * 18) * 7 };
      break;
    case "fear_defensive":
      lElbow = { x: -76, y: 28 };
      lHand = { x: -42, y: -18 - 10 * gEnv };
      rElbow = { x: 76, y: 28 };
      rHand = { x: 42, y: -18 - 10 * gEnv };
      openPalms = true;
      break;
    case "sadness_heart":
      rElbow = { x: 68, y: 44 };
      rHand = { x: 10 * gEnv + 40 * (1 - gEnv), y: 26 };
      break;
    case "anger_fist":
      rElbow = { x: 86, y: 26 };
      rHand = { x: 72, y: -12 + Math.sin(fpsTime * 20) * 6 * gEnv };
      break;
    case "joking_thumbs":
      rElbow = { x: 88, y: 30 };
      rHand = { x: 84, y: -18 * gEnv + 40 * (1 - gEnv) };
      break;
    case "lying_neck_rub":
      rElbow = { x: 78, y: 12 };
      rHand = { x: 24, y: -38 };
      break;
    default:
      break;
  }

  // Left arm segments
  drawCelLimb(ctx, -56, -8, lElbow.x, lElbow.y, 24, palette.jacket, palette.jacketShadow, ink);
  drawCelLimb(ctx, lElbow.x, lElbow.y, lHand.x, lHand.y, 20, palette.jacket, palette.jacketShadow, ink);
  drawCelHand(ctx, lHand.x, lHand.y, palette.skin, ink, openPalms, false);

  // Right arm segments
  drawCelLimb(ctx, 56, -8, rElbow.x, rElbow.y, 24, palette.jacket, palette.jacketShadow, ink);
  drawCelLimb(ctx, rElbow.x, rElbow.y, rHand.x, rHand.y, 20, palette.jacket, palette.jacketShadow, ink);
  drawCelHand(ctx, rHand.x, rHand.y, palette.skin, ink, openPalms, rFingerPoint);
}

function drawCelHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fill: string,
  ink: string,
  openPalm: boolean,
  pointing: boolean
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(x, y, openPalm ? 14 : 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pointing) {
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 8);
    ctx.lineTo(x + 12, y - 28);
    ctx.lineWidth = 7;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = fill;
    ctx.stroke();
  }
}

function drawNeuronFx(ctx: CanvasRenderingContext2D, fpsTime: number) {
  ctx.save();
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + fpsTime * 1.5;
    const r1 = 90 + Math.sin(fpsTime * 12 + i) * 10;
    const r2 = 165 + Math.cos(fpsTime * 10 + i) * 20;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r1, -110 + Math.sin(angle) * r1 * 0.7);
    ctx.lineTo(
      Math.cos(angle + 0.15) * ((r1 + r2) / 2),
      -110 + Math.sin(angle + 0.15) * ((r1 + r2) / 2) * 0.7
    );
    ctx.lineTo(Math.cos(angle) * r2, -110 + Math.sin(angle) * r2 * 0.7);
    ctx.stroke();

    ctx.fillStyle = "#FACC15";
    ctx.beginPath();
    ctx.arc(
      Math.cos(angle) * r2,
      -110 + Math.sin(angle) * r2 * 0.7,
      6,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws the vertical 9:16 (1080x1920) cel-shaded background for each scene.
 * Pure flat fills + hard shadows + bold ink lines (zero soft gradients).
 */
export function drawCelBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settingKey: string,
  moodColor: string,
  t: number
) {
  const fpsTime = Math.floor(t * 24) / 24;
  const ink = "#101218";

  // Flat mood palette
  const wallBg =
    moodColor === "crimson_alert"
      ? "#1F2430"
      : moodColor === "acid_green"
      ? "#182726"
      : moodColor === "cold_teal"
      ? "#162433"
      : moodColor === "void_dark"
      ? "#13141C"
      : "#2B2623";

  const wallPanel =
    moodColor === "crimson_alert"
      ? "#2C3344"
      : moodColor === "acid_green"
      ? "#223836"
      : moodColor === "cold_teal"
      ? "#1F3449"
      : "#1B1E2B";

  // Back wall
  ctx.fillStyle = wallBg;
  ctx.fillRect(0, 0, w, h);

  // Geometric wall panels (flat cel-shaded architecture)
  ctx.fillStyle = wallPanel;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.fillRect(60, 120, w - 120, 1240);
  ctx.strokeRect(60, 120, w - 120, 1240);

  // Hard ceiling shadow band
  ctx.fillStyle = "rgba(10, 12, 18, 0.32)";
  ctx.fillRect(60, 120, w - 120, 160);

  if (settingKey === "door_trap") {
    // Heavy Iron Blast Door
    ctx.fillStyle = "#3B4252";
    ctx.fillRect(180, 260, 720, 1080);
    ctx.fillStyle = "#2A303C";
    ctx.fillRect(540, 260, 360, 1080);
    ctx.strokeRect(180, 260, 720, 1080);

    // Hazard Stripes at bottom of door
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(190, 1220, 700, 90);
    ctx.fillStyle = ink;
    for (let sx = 200; sx < 880; sx += 90) {
      ctx.beginPath();
      ctx.moveTo(sx, 1220);
      ctx.lineTo(sx + 45, 1220);
      ctx.lineTo(sx + 15, 1310);
      ctx.lineTo(sx - 30, 1310);
      ctx.closePath();
      ctx.fill();
    }

    // Digital Red Oxygen Screen
    const alarmPulse = Math.floor(fpsTime * 3) % 2 === 0;
    ctx.fillStyle = "#0F1117";
    ctx.fillRect(250, 320, 580, 160);
    ctx.strokeStyle = alarmPulse ? "#EF4444" : "#7F1D1D";
    ctx.lineWidth = 8;
    ctx.strokeRect(250, 320, 580, 160);

    const oxy = Math.max(91, 99 - Math.floor(fpsTime * 1.1));
    ctx.fillStyle = "#EF4444";
    ctx.font = "900 42px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`OXYGEN: ${oxy}%... DROPPING`, w / 2, 415);

    // Alarm strobe light cone (hard cel polygon)
    if (alarmPulse) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
      ctx.beginPath();
      ctx.moveTo(w / 2, 120);
      ctx.lineTo(120, 1360);
      ctx.lineTo(w - 120, 1360);
      ctx.closePath();
      ctx.fill();
    }
  } else if (settingKey === "acid_pillar" || settingKey === "deduction_button") {
    // Blood-written paradox on wall
    ctx.save();
    ctx.fillStyle = "#DC2626";
    ctx.font = "bold 34px 'Noto Sans Bengali'";
    ctx.textAlign = "center";
    ctx.fillText("“যা তুমি দিলে হালকা হও,", w / 2, 260);
    ctx.fillText("ধরে রাখলে নিজের ভারেই ধ্বংস হও!”", w / 2, 310);
    ctx.restore();

    // Glass Pillar with Boiling Green Acid & Golden Key
    const px = settingKey === "deduction_button" ? 730 : 660;
    const py = 420;
    const pw = 270;
    const ph = 540;

    // Pillar Stand
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.fillRect(px - 20, py + ph, pw + 40, 260);
    ctx.strokeRect(px - 20, py + ph, pw + 40, 260);

    // Acid Fill
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = "#22C55E";
    ctx.fillRect(px + 10, py + 110, pw - 20, ph - 120);
    // Hard cel shadow in acid
    ctx.fillStyle = "#15803D";
    ctx.fillRect(px + pw / 2, py + 110, pw / 2 - 10, ph - 120);

    // Acid bubbles
    ctx.fillStyle = "#BBF7D0";
    for (let b = 0; b < 5; b++) {
      const by = py + ph - 30 - (((fpsTime * 90 + b * 85) % (ph - 160)));
      const bx = px + 40 + ((b * 47) % (pw - 80));
      ctx.beginPath();
      ctx.arc(bx, by, 10 + (b % 3) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Golden Key floating inside acid
    const keyBob = Math.sin(fpsTime * 3) * 12;
    ctx.fillStyle = "#FACC15";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + 230 + keyBob, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(px + pw / 2 - 7, py + 252 + keyBob, 14, 72);
    ctx.strokeRect(px + pw / 2 - 7, py + 252 + keyBob, 14, 72);

    // Glass frame
    ctx.strokeStyle = "#94A3B8";
    ctx.lineWidth = 8;
    ctx.strokeRect(px, py, pw, ph);

    // 3 Engraved Buttons: [হাসি], [অশ্রু], [রক্ত]
    const btnLabels = ["হাসি", "অশ্রু", "রক্ত"];
    const btnColors = ["#FACC15", "#38BDF8", "#EF4444"];
    btnLabels.forEach((lbl, idx) => {
      const bx = px + 15 + idx * 84;
      const by = py + ph + 44;
      const isPressed = settingKey === "deduction_button" && idx === 1 && fpsTime > 28.8;
      ctx.fillStyle = isPressed ? "#0284C7" : btnColors[idx];
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.fillRect(bx, by + (isPressed ? 6 : 0), 74, 74);
      ctx.strokeRect(bx, by + (isPressed ? 6 : 0), 74, 74);

      ctx.fillStyle = ink;
      ctx.font = "900 22px 'Noto Sans Bengali'";
      ctx.textAlign = "center";
      ctx.fillText(lbl, bx + 37, by + 46 + (isPressed ? 6 : 0));
    });

    // Mechanical error flash at 30.2s - 33.5s
    if (settingKey === "deduction_button" && fpsTime >= 30.2) {
      ctx.fillStyle = "#EF4444";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.fillRect(140, 390, 420, 110);
      ctx.strokeRect(140, 390, 420, 110);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 44px 'Noto Sans Bengali'";
      ctx.textAlign = "center";
      ctx.fillText("⚠ ভুল উত্তর!", 350, 460);
    }
  }

  // Floor (or split spike pit in Scene 4!)
  if (settingKey === "spikes_cliffhanger") {
    const splitGap = Math.min(260, Math.max(40, (fpsTime - 33.5) * 180));
    // Left split floor slab
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.fillRect(0, 1340, w / 2 - splitGap, 580);
    ctx.strokeRect(0, 1340, w / 2 - splitGap, 580);

    // Right split floor slab
    ctx.fillRect(w / 2 + splitGap, 1340, w / 2 - splitGap, 580);
    ctx.strokeRect(w / 2 + splitGap, 1340, w / 2 - splitGap, 580);

    // Abyss Pit with Poisoned Iron Spikes
    ctx.fillStyle = "#090A0F";
    ctx.fillRect(w / 2 - splitGap, 1340, splitGap * 2, 580);

    for (let sx = w / 2 - splitGap + 10; sx < w / 2 + splitGap - 10; sx += 44) {
      ctx.fillStyle = "#94A3B8";
      ctx.beginPath();
      ctx.moveTo(sx, 1880);
      ctx.lineTo(sx + 20, 1650);
      ctx.lineTo(sx + 40, 1880);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Poison green tip
      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.moveTo(sx + 13, 1730);
      ctx.lineTo(sx + 20, 1650);
      ctx.lineTo(sx + 27, 1730);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Solid flat cel-shaded floor
    ctx.fillStyle = "#2B3242";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.fillRect(0, 1360, w, 560);
    ctx.fillStyle = "#1E2430";
    ctx.fillRect(0, 1490, w, 430);
    ctx.beginPath();
    ctx.moveTo(0, 1360);
    ctx.lineTo(w, 1360);
    ctx.stroke();
  }
}

/**
 * Renders viral hook banner, bold Bangla subtitles (thick white + dark outline + yellow keywords),
 * and cliffhanger end-screen overlay.
 */
export function drawBroadcastOverlays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    t: number;
    durationSec: number;
    viralHookText: string;
    endScreenText: string;
    beat: StoryBeat | null;
    sceneTitle: string;
  }
) {
  const { t, durationSec, viralHookText, endScreenText, beat } = opts;

  // 1. First 3 seconds red viral hook text
  if (t <= 3.2 && viralHookText) {
    ctx.save();
    ctx.fillStyle = "#DC2626";
    ctx.strokeStyle = "#101218";
    ctx.lineWidth = 8;
    ctx.fillRect(70, 95, w - 140, 108);
    ctx.strokeRect(70, 95, w - 140, 108);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 40px 'Noto Sans Bengali'";
    ctx.textAlign = "center";
    ctx.strokeText(viralHookText, w / 2, 163);
    ctx.fillText(viralHookText, w / 2, 163);
    ctx.restore();
  }

  // 2. End Screen Cliffhanger Banner (last 4.5s)
  if (t >= Math.max(0, durationSec - 4.5) && endScreenText) {
    ctx.save();
    ctx.fillStyle = "rgba(16, 18, 24, 0.92)";
    ctx.strokeStyle = "#FACC15";
    ctx.lineWidth = 7;
    ctx.fillRect(60, 240, w - 120, 190);
    ctx.strokeRect(60, 240, w - 120, 190);

    ctx.fillStyle = "#FACC15";
    ctx.font = "900 34px 'Noto Sans Bengali'";
    ctx.textAlign = "center";
    const parts = endScreenText.split("?");
    ctx.fillText((parts[0] || endScreenText) + (parts.length > 1 ? "?" : ""), w / 2, 315);
    if (parts[1]) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 30px 'Noto Sans Bengali'";
      ctx.fillText(parts.slice(1).join("?").trim(), w / 2, 385);
    }
    ctx.restore();
  }

  // 3. Bold Subtitles at bottom (thick white letters, dark outline, key words in yellow)
  if (beat && beat.subtitleText) {
    drawHighlightedSubtitles(
      ctx,
      w,
      h - 230,
      beat.subtitleText,
      beat.highlightWords || []
    );
  }
}

function drawHighlightedSubtitles(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  baseY: number,
  text: string,
  highlightWords: string[]
) {
  ctx.save();
  ctx.font = "900 44px 'Noto Sans Bengali'";
  ctx.textBaseline = "middle";
  const maxWidth = canvasWidth - 130;
  const words = text.split(/\s+/);
  const lines: string[][] = [];
  let currentLine: string[] = [];

  for (const word of words) {
    const testStr = [...currentLine, word].join(" ");
    if (ctx.measureText(testStr).width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = [word];
    } else {
      currentLine.push(word);
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  const lineHeight = 58;
  const startY = baseY - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((lineWords, li) => {
    const fullLine = lineWords.join(" ");
    const totalW = ctx.measureText(fullLine).width;
    let cursorX = (canvasWidth - totalW) / 2;
    const y = startY + li * lineHeight;

    lineWords.forEach((w, wi) => {
      const spaceW = wi < lineWords.length - 1 ? ctx.measureText(" ").width : 0;
      const isHighlight = highlightWords.some(
        (hw) => hw && w.includes(hw.replace(/[.,!?'"‘’“”]/g, ""))
      );

      ctx.lineWidth = 12;
      ctx.strokeStyle = "#101218";
      ctx.lineJoin = "round";
      ctx.textAlign = "left";
      ctx.strokeText(w, cursorX, y);

      ctx.fillStyle = isHighlight ? "#FACC15" : "#FFFFFF";
      ctx.fillText(w, cursorX, y);

      cursorX += ctx.measureText(w).width + spaceW;
    });
  });

  ctx.restore();
}
