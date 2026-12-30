import type {
  CelCharacterDesignSpec,
  EyelineDirection,
  EyeState,
  FaceEmotion,
  FaceStateSpec,
  GestureType,
  MouthMode,
  SceneRecord,
  StoryBeat,
} from "./types";

export type MouthViseme = "CLOSED" | "SMALL" | "AA" | "OO" | "EE";

/**
 * Computes a realistic mouth viseme from the spoken Bangla/English text
 * and current beat progress so mouth movements land on words and rest during silence.
 */
export function computeLipSyncState(
  beat: StoryBeat,
  localTime: number,
  beatDuration: number,
  overrideSpeaking?: boolean
): { viseme: MouthViseme; jawDrop: number; isSpeaking: boolean } {
  if (
    beat.isSilence ||
    beat.voSpeaker === "None" ||
    beat.voSpeaker === "Whisper" ||
    !beat.voText.trim()
  ) {
    return { viseme: "CLOSED", jawDrop: 0, isSpeaking: false };
  }

  const speakingActive =
    overrideSpeaking !== undefined
      ? overrideSpeaking
      : beat.mouthMode.startsWith("talk") || beat.voSpeaker === "Sayan";

  // Even when Narrator speaks, if character has a dialogue mode or we are in Acting Test, animate mouth;
  // during pure Narrator VO while Sayan is silent, show Sayan's acting mouth (pressed, gasp, lip_bite)
  if (!speakingActive) {
    return { viseme: "CLOSED", jawDrop: 0, isSpeaking: false };
  }

  const text = beat.voText.trim();
  const progress = Math.min(1, Math.max(0, localTime / Math.max(0.5, beatDuration)));
  // Rest briefly at very start and very end of line
  if (progress < 0.04 || progress > 0.96) {
    return { viseme: "CLOSED", jawDrop: 0, isSpeaking: false };
  }

  const charIdx = Math.min(
    text.length - 1,
    Math.floor(((progress - 0.04) / 0.92) * text.length)
  );
  const ch = text[charIdx];

  // Rest on punctuation or spaces
  if (/[\s।,.!?—\-…]/.test(ch)) {
    return { viseme: "CLOSED", jawDrop: 0.5, isSpeaking: true };
  }

  // Bilabial M / B / P -> lips firmly closed
  if (/[মবপভmbpMBP]/.test(ch)) {
    return { viseme: "CLOSED", jawDrop: 0, isSpeaking: true };
  }

  // Wide AA sounds
  if (/[আঅাaA]/.test(ch)) {
    return { viseme: "AA", jawDrop: 6.5, isSpeaking: true };
  }

  // Round OO sounds
  if (/[উঊওৌুূোoOuU]/.test(ch)) {
    return { viseme: "OO", jawDrop: 4.0, isSpeaking: true };
  }

  // Stretched EE sounds
  if (/[ইঈএঐিীেৈeEiI]/.test(ch)) {
    return { viseme: "EE", jawDrop: 2.5, isSpeaking: true };
  }

  return { viseme: "SMALL", jawDrop: 3.0, isSpeaking: true };
}

/**
 * Checks if character should blink at time t (every ~2.8s for 2 frames at 24fps, plus emotional beat blinks)
 */
export function isBlinkingAtTime(t: number, extraBlinkAt?: number): boolean {
  // Natural blink cycle every 2.9 seconds, lasting 0.095s (~2.3 frames at 24fps)
  const cycle = t % 2.9;
  if (cycle > 2.75 && cycle < 2.85) return true;

  if (typeof extraBlinkAt === "number") {
    if (Math.abs(t - extraBlinkAt) < 0.065) return true;
  }
  return false;
}

/**
 * Cartoon timing curve: quick out -> hold beat -> settle back with follow-through
 */
function gestureEnvelope(t: number, start: number, peak: number, end: number): number {
  if (t < start || t > end) return 0;
  const attackEnd = Math.min(peak, start + 0.28);
  const releaseStart = Math.max(peak + 0.35, end - 0.35);
  if (t < attackEnd) {
    const p = (t - start) / Math.max(0.05, attackEnd - start);
    return 1 - Math.pow(1 - p, 2); // quick out ease
  }
  if (t <= releaseStart) {
    return 1; // hold beat
  }
  const p = (t - releaseStart) / Math.max(0.05, end - releaseStart);
  // slight follow-through overshoot then settle
  return Math.max(0, 1 - p + Math.sin(p * Math.PI) * 0.08);
}

function getEyelineOffset(eyeline: EyelineDirection, t: number): { x: number; y: number } {
  switch (eyeline) {
    case "left":
      return { x: -4.5, y: 0 };
    case "right":
      return { x: 4.5, y: 0 };
    case "up":
      return { x: 0, y: -4.2 };
    case "down":
      return { x: 0, y: 3.5 };
    case "away_nervous":
      return { x: Math.sin(t * 2.5) > 0 ? 4.0 : -3.8, y: 1.5 };
    case "camera":
    default:
      return { x: 0, y: 0 };
  }
}

export interface RenderPortraitOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  design: CelCharacterDesignSpec;
  faceSpec: FaceStateSpec;
  t?: number;
  eyeline?: EyelineDirection;
  mouthMode?: MouthMode;
  viseme?: MouthViseme;
}

/**
 * Renders a crisp cel-shaded character face bust (used for the Step 1 Character Sheet 6-expression grid)
 */
export function renderCelFaceBadge({
  ctx,
  width,
  height,
  design,
  faceSpec,
  t = 0,
  eyeline = "camera",
}: RenderPortraitOptions) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Flat cel background panel
  ctx.fillStyle = faceSpec.emotion === "shocked" ? "#2A1219" : "#151D2B";
  ctx.fillRect(0, 0, width, height);

  // Crisp cel corner accents
  ctx.strokeStyle = "#2A3548";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  const cx = width / 2;
  const cy = height * 0.56;
  const scale = Math.min(width, height) / 180;

  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Shoulders / Doctor coat
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = design.outline;
  ctx.fillStyle = design.coat;
  ctx.beginPath();
  ctx.moveTo(-64, 78);
  ctx.lineTo(-48, 34);
  ctx.lineTo(48, 34);
  ctx.lineTo(64, 78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hard shadow on right shoulder
  ctx.fillStyle = design.coatShadow;
  ctx.beginPath();
  ctx.moveTo(16, 34);
  ctx.lineTo(48, 34);
  ctx.lineTo(64, 78);
  ctx.lineTo(20, 78);
  ctx.closePath();
  ctx.fill();

  // Scrub V-neck shirt
  ctx.fillStyle = design.shirt;
  ctx.beginPath();
  ctx.moveTo(-20, 34);
  ctx.lineTo(0, 68);
  ctx.lineTo(20, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Neck + hard shadow
  ctx.fillStyle = design.skin;
  ctx.beginPath();
  ctx.rect(-14, 14, 28, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = design.skinShadow;
  ctx.beginPath();
  ctx.moveTo(-14, 14);
  ctx.lineTo(14, 14);
  ctx.lineTo(14, 29);
  ctx.lineTo(-14, 22);
  ctx.closePath();
  ctx.fill();

  drawCelHead({
    ctx,
    design,
    emotion: faceSpec.emotion,
    eyeState: faceSpec.eyeState,
    eyeline,
    browAngle: faceSpec.browAngle,
    browHeight: faceSpec.browHeight,
    mouthMode:
      faceSpec.mouthShape === "smile"
        ? "talk_smile"
        : faceSpec.mouthShape === "wide_o"
        ? "silent_gasp"
        : faceSpec.mouthShape === "grit"
        ? "silent_pressed"
        : faceSpec.mouthShape === "pursed"
        ? "silent_lip_bite"
        : "silent_rest",
    viseme:
      faceSpec.mouthShape === "wide_o"
        ? "OO"
        : faceSpec.mouthShape === "smile"
        ? "EE"
        : "CLOSED",
    jawDrop: faceSpec.mouthShape === "wide_o" ? 5 : 0,
    isBlinking: false,
    sweatDrop: !!faceSpec.sweatDrop,
    pupilScale: faceSpec.pupilScale,
    t,
  });

  ctx.restore();
}

interface DrawHeadParams {
  ctx: CanvasRenderingContext2D;
  design: CelCharacterDesignSpec;
  emotion: FaceEmotion;
  eyeState: EyeState;
  eyeline: EyelineDirection;
  browAngle: number;
  browHeight: number;
  mouthMode: MouthMode;
  viseme: MouthViseme;
  jawDrop: number;
  isBlinking: boolean;
  sweatDrop: boolean;
  pupilScale: number;
  bloodSpotForehead?: boolean;
  t: number;
}

function drawCelHead({
  ctx,
  design,
  emotion,
  eyeState,
  eyeline,
  browAngle,
  browHeight,
  mouthMode,
  viseme,
  jawDrop,
  isBlinking,
  sweatDrop,
  pupilScale,
  bloodSpotForehead,
  t,
}: DrawHeadParams) {
  ctx.save();

  // Ears
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = design.outline;
  ctx.fillStyle = design.skin;
  ctx.beginPath();
  ctx.ellipse(-36, -6, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = design.skinShadow;
  ctx.beginPath();
  ctx.ellipse(36, -6, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Face silhouette (cartoon jaw)
  ctx.fillStyle = design.skin;
  ctx.beginPath();
  ctx.moveTo(-34, -36);
  ctx.quadraticCurveTo(0, -52, 34, -36);
  ctx.lineTo(35, 0);
  ctx.quadraticCurveTo(32, 24, 0, 30 + jawDrop * 0.45);
  ctx.quadraticCurveTo(-32, 24, -35, 0);
  ctx.closePath();
  ctx.fill();

  // ONE hard-edged cel shadow on right cheek & jaw
  ctx.fillStyle = design.skinShadow;
  ctx.beginPath();
  ctx.moveTo(15, -34);
  ctx.lineTo(34, -34);
  ctx.lineTo(35, 0);
  ctx.quadraticCurveTo(32, 24, 0, 30 + jawDrop * 0.45);
  ctx.lineTo(14, 15);
  ctx.quadraticCurveTo(22, -4, 15, -34);
  ctx.closePath();
  ctx.fill();

  // Re-stroke clean outer face outline
  ctx.beginPath();
  ctx.moveTo(-34, -36);
  ctx.quadraticCurveTo(0, -52, 34, -36);
  ctx.lineTo(35, 0);
  ctx.quadraticCurveTo(32, 24, 0, 30 + jawDrop * 0.45);
  ctx.quadraticCurveTo(-32, 24, -35, 0);
  ctx.closePath();
  ctx.stroke();

  // Back/top hair with hard cel highlight/shadow shape
  ctx.fillStyle = design.hair;
  ctx.beginPath();
  if (design.hairStyle === "messy_doctor") {
    ctx.moveTo(-38, -14);
    ctx.lineTo(-42, -38);
    ctx.lineTo(-26, -54);
    ctx.lineTo(-8, -60);
    ctx.lineTo(8, -56);
    ctx.lineTo(28, -58);
    ctx.lineTo(42, -36);
    ctx.lineTo(38, -12);
    ctx.lineTo(32, -24);
    ctx.lineTo(18, -32);
    ctx.lineTo(4, -22);
    ctx.lineTo(-8, -34);
    ctx.lineTo(-24, -22);
    ctx.lineTo(-34, -28);
    ctx.closePath();
  } else {
    ctx.moveTo(-37, -14);
    ctx.quadraticCurveTo(-38, -58, 0, -58);
    ctx.quadraticCurveTo(38, -58, 37, -14);
    ctx.lineTo(26, -30);
    ctx.lineTo(0, -34);
    ctx.lineTo(-26, -28);
    ctx.closePath();
  }
  ctx.fill();

  // ONE hard hair shadow block
  ctx.fillStyle = design.hairShadow;
  ctx.beginPath();
  ctx.moveTo(6, -56);
  ctx.lineTo(28, -58);
  ctx.lineTo(42, -36);
  ctx.lineTo(38, -12);
  ctx.lineTo(32, -24);
  ctx.lineTo(18, -32);
  ctx.lineTo(12, -45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Blood drop on forehead if triggered (24s beat)
  if (bloodSpotForehead) {
    ctx.fillStyle = "#B91C1C";
    ctx.strokeStyle = "#450A0A";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -28);
    ctx.quadraticCurveTo(-13, -16, -8, -14);
    ctx.quadraticCurveTo(-3, -16, -8, -28);
    ctx.fill();
    ctx.stroke();
    // tiny trickle
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-7, -7);
    ctx.stroke();
  }

  // Sweat drop for shock/fear
  if (sweatDrop || emotion === "shocked") {
    ctx.fillStyle = "#BAE6FD";
    ctx.strokeStyle = design.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(27, -26);
    ctx.quadraticCurveTo(32, -16, 27, -14);
    ctx.quadraticCurveTo(22, -16, 27, -26);
    ctx.fill();
    ctx.stroke();
  }

  // EYES (proper blinking + eye state + eyeline)
  const look = getEyelineOffset(eyeline, t);
  const drawEye = (ex: number, isRight: boolean) => {
    ctx.save();
    ctx.translate(ex, -8);

    if (isBlinking || eyeState === "closed") {
      ctx.strokeStyle = design.outline;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.quadraticCurveTo(0, 5, 11, 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const eyeH =
      eyeState === "wide"
        ? 11.5
        : eyeState === "half_closed"
        ? 5.5
        : eyeState === "narrow"
        ? 4.8
        : 8.5;

    // Sclera
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = design.outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil + iris clamped inside eye
    const pRadius = 4.2 * pupilScale;
    const px = Math.max(-4.5, Math.min(4.5, look.x));
    const py = Math.max(-eyeH * 0.35, Math.min(eyeH * 0.35, look.y));

    ctx.fillStyle = design.eyeIris;
    ctx.beginPath();
    ctx.arc(px, py, pRadius, 0, Math.PI * 2);
    ctx.fill();

    // Tiny crisp cel catchlight
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(px - 1.5, py - 1.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid line (heavier for half_closed / narrow)
    ctx.strokeStyle = design.outline;
    ctx.lineWidth = eyeState === "narrow" || eyeState === "half_closed" ? 3.8 : 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5, eyeH, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Eyebrow acting WITH the eyes
    const rad = ((isRight ? -browAngle : browAngle) * Math.PI) / 180;
    ctx.save();
    ctx.translate(0, -eyeH - 5 - browHeight * 0.45);
    ctx.rotate(rad);
    ctx.strokeStyle = design.hairShadow;
    ctx.lineWidth = 3.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  drawEye(-14, false);
  drawEye(14, true);

  // Simple cel nose line
  ctx.strokeStyle = design.outline;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-1, -4);
  ctx.lineTo(2, 5);
  ctx.lineTo(-2, 7);
  ctx.stroke();

  // MOUTH — Phoneme Lip Sync + Emotion
  ctx.save();
  ctx.translate(0, 17 + jawDrop * 0.25);
  ctx.strokeStyle = design.outline;
  ctx.lineWidth = 2.6;

  if (mouthMode === "silent_gasp") {
    ctx.fillStyle = "#450A0A";
    ctx.beginPath();
    ctx.ellipse(0, 1, 7, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // upper teeth strip
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-4, -5, 8, 2.5);
  } else if (mouthMode === "silent_pressed") {
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
  } else if (mouthMode === "silent_lip_bite") {
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(0, -2, 9, 1);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-4, -2, 8, 2.2);
  } else if (mouthMode === "silent_rest") {
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(0, emotion === "sad" ? -2.5 : 1.5, 8, 0);
    ctx.stroke();
  } else {
    // ───────── Speaking visemes (audio-driven) ─────────
    // j = 0 → ঠোঁট পুরো বন্ধ, j = 1 → পুরো খোলা
    const j = Math.max(0, Math.min(1, jawDrop / 16));
    const tremble =
      mouthMode === "talk_scared_tremble" ? Math.sin(t * 28) * 1.1 : 0;
    const shoutBoost = mouthMode === "talk_shout" ? 1.3 : 1.0;
    const openH = 1.8 + 9.5 * j;          // ঠোঁট খোলার উচ্চতা
    const openW = 8.6 * (1 + 0.16 * j) * (viseme === "EE" ? 1.22 : viseme === "OO" ? 0.74 : 1);

    if (j < 0.10) {
      // বন্ধ ঠোঁট — উপরের ও নিচের ঠোঁট মিলে যায়, ফাঁক নেই
      ctx.beginPath();
      ctx.moveTo(-9.6, tremble);
      ctx.quadraticCurveTo(0, -2.4 + tremble, 9.6, tremble);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-9.6, tremble);
      ctx.quadraticCurveTo(0, 2.8 + tremble, 9.6, tremble);
      ctx.stroke();
      // নিচের ঠোঁটে হালকা শেড
      ctx.fillStyle = "rgba(150, 62, 74, 0.55)";
      ctx.beginPath();
      ctx.moveTo(-8.4, 0.6 + tremble);
      ctx.quadraticCurveTo(0, 3.0 + tremble, 8.4, 0.6 + tremble);
      ctx.quadraticCurveTo(0, 1.4 + tremble, -8.4, 0.6 + tremble);
      ctx.fill();
    } else {
      const cy = 0.6 + tremble + openH * 0.16;
      if (viseme === "EE") {
        // চ্যাপ্টা-চওড়া, দাঁত দেখা যায়
        ctx.fillStyle = "#3B0A0F";
        ctx.beginPath();
        ctx.roundRect(-openW, cy - openH * 0.30 * shoutBoost, openW * 2, openH * 0.60 * shoutBoost, openH * 0.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(-openW * 0.80, cy - openH * 0.30 * shoutBoost + 0.8, openW * 1.60, Math.max(1.4, openH * 0.13), 1.0);
        ctx.fill();
      } else if (viseme === "OO") {
        // গোল-গোল ঠোঁট
        ctx.fillStyle = "#3B0A0F";
        ctx.beginPath();
        ctx.ellipse(0, cy, openW * 0.42, openH * 0.52 * shoutBoost, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // AA / SMALL — লম্বা ডিম্বাকৃতি, উপরে দাঁতের রেখা ও নিচে জিহ্বা
        ctx.fillStyle = "#3B0A0F";
        ctx.beginPath();
        ctx.ellipse(0, cy, openW, openH * 0.6 * shoutBoost, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        const th = Math.max(1.5, openH * 0.16);
        ctx.beginPath();
        ctx.roundRect(-openW * 0.74, cy - openH * 0.56 * shoutBoost, openW * 1.48, th, 1);
        ctx.fill();
        if (j > 0.45) {
          ctx.fillStyle = "#B4555F";
          ctx.beginPath();
          ctx.ellipse(0, cy + openH * 0.34 * shoutBoost, openW * 0.52, openH * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();

  ctx.restore();
}

export interface FullFrameRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  scene: SceneRecord;
  beat: StoryBeat;
  design: CelCharacterDesignSpec;
  faceStates: Record<FaceEmotion, FaceStateSpec>;
  globalTime: number;
  isPlaying: boolean;
  overrideSpeaking?: boolean;
  /** Audio-driven lip sync (real VO envelope) — overrides text-progress guessing */
  lipOverride?: { jawOpen: number; viseme: MouthViseme };
  totalDuration?: number;
}

/**
 * Renders one full 9:16 2D cel-shaded frame (background + camera + character + gestures + subtitles + overlays)
 */
export function renderFullCelFrame({
  ctx,
  width,
  height,
  scene,
  beat,
  design,
  faceStates,
  globalTime,
  isPlaying,
  overrideSpeaking,
  lipOverride,
  totalDuration,
}: FullFrameRenderParams) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  const bg = scene.backgroundConfig;
  const sceneElapsed = Math.max(0, globalTime - scene.startTime);
  const sceneDur = Math.max(0.5, scene.endTime - scene.startTime);
  const sceneProgress = Math.min(1, sceneElapsed / sceneDur);

  // Dynamic values inside Buildup — scene-progress based so the timeline can be any length
  const totalDur = Math.max(1, totalDuration ?? scene.endTime);
  const reverseTimerVal = Math.max(
    0,
    Math.round(45 * (1 - Math.min(1, globalTime / totalDur)))
  );
  const timerStr = `00:${String(reverseTimerVal).padStart(2, "0")}`;
  let dynamicWeight = bg.weightDisplayKg;
  if (scene.code === "BUILDUP") {
    const bp = Math.min(1, sceneElapsed / sceneDur);
    if (bp < 0.34) dynamicWeight = 60;
    else if (bp < 0.68) dynamicWeight = 120;
    else dynamicWeight = 180;
  }

  // Camera Transform (Rule 6: Mostly still; slow push-in ONLY on biggest emotional reveal; gentle pan for 1-2 steps)
  let camScale = 1;
  let camX = 0;
  let camY = 0;
  if (scene.cameraMove === "slow_push_in") {
    camScale = 1 + sceneProgress * 0.22;
    camY = sceneProgress * 45;
  } else if (scene.cameraMove === "extreme_closeup") {
    camScale = 1.28;
    camY = 65;
  } else if (scene.cameraMove === "gentle_pan") {
    const panOsc = Math.sin(sceneProgress * Math.PI);
    camX = beat.bodyPose === "step_left_panel" ? 28 * panOsc : -18 * panOsc;
  } else if (scene.cameraMove === "smash_loop") {
    // Last 1.6s of the loop: pan slightly toward shadow behind Sayan before smash-cut back to frame 1
    const tail = 1.6;
    if (sceneDur - sceneElapsed < tail) {
      const p = Math.min(1, (tail - (sceneDur - sceneElapsed)) / tail);
      camScale = 1 + p * 0.16;
      camX = -p * 30;
    }
  }

  ctx.save();
  ctx.translate(width / 2 + camX, height / 2 + camY);
  ctx.scale(camScale, camScale);
  ctx.translate(-width / 2, -height / 2);

  // 1. BACKGROUND — Dhaka Medical Morgue Iron Elevator (Flat 2D Cel-Shaded)
  const isBlackout =
    !bg.elevatorLightsOn || scene.mood === "blackout_flashlight" || scene.mood === "void_shadow";
  const redPulse =
    bg.redEmergencyFlash && Math.sin(globalTime * 7.5) > 0.1;

  ctx.fillStyle = isBlackout
    ? "#080B10"
    : redPulse
    ? "#2C1016"
    : "#1E2733";
  ctx.fillRect(0, 0, width, height);

  // Elevator back wall & iron ribs
  ctx.fillStyle = isBlackout ? "#0D1219" : "#293545";
  ctx.strokeStyle = "#080A0F";
  ctx.lineWidth = 4;
  ctx.fillRect(width * 0.08, height * 0.08, width * 0.84, height * 0.72);
  ctx.strokeRect(width * 0.08, height * 0.08, width * 0.84, height * 0.72);

  // Slatted iron gate / elevator door seam on right
  ctx.fillStyle = isBlackout ? "#101722" : "#374456";
  ctx.fillRect(width * 0.68, height * 0.12, width * 0.22, height * 0.66);
  ctx.strokeRect(width * 0.68, height * 0.12, width * 0.22, height * 0.66);
  // Door seam
  ctx.strokeStyle = "#07090D";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(width * 0.79, height * 0.12);
  ctx.lineTo(width * 0.79, height * 0.78);
  ctx.stroke();

  // Rear glass mirror (center-left)
  ctx.fillStyle = isBlackout ? "#121B26" : "#42546A";
  ctx.strokeStyle = "#0A0E14";
  ctx.lineWidth = 4;
  ctx.fillRect(width * 0.22, height * 0.16, width * 0.42, height * 0.34);
  ctx.strokeRect(width * 0.22, height * 0.16, width * 0.42, height * 0.34);

  // Hard cel diagonal sheen on mirror
  ctx.fillStyle = isBlackout ? "#192432" : "#566C85";
  ctx.beginPath();
  ctx.moveTo(width * 0.24, height * 0.18);
  ctx.lineTo(width * 0.36, height * 0.18);
  ctx.lineTo(width * 0.24, height * 0.36);
  ctx.closePath();
  ctx.fill();

  // Smoky handprint & writing on mirror during Open Loop (15s+)
  if (bg.mirrorHandprint) {
    ctx.save();
    ctx.fillStyle = "rgba(15, 18, 25, 0.85)";
    ctx.beginPath();
    ctx.ellipse(width * 0.31, height * 0.29, 14, 18, -0.2, 0, Math.PI * 2);
    ctx.fill();
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath();
      ctx.ellipse(
        width * 0.31 + f * 5.5,
        height * 0.29 - 22 + Math.abs(f) * 2,
        2.6,
        9,
        f * 0.1,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    if (bg.mirrorWriting) {
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `bold ${Math.round(width * 0.032)}px "Noto Sans Bengali", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(bg.mirrorWriting, width * 0.43, height * 0.44);
    }
    ctx.restore();
  }

  // Morgue Elevator Digital Display (Red Timer + Weight + 3 PERSONS)
  ctx.fillStyle = "#090D12";
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 3;
  ctx.fillRect(width * 0.11, height * 0.16, width * 0.095, height * 0.24);
  ctx.strokeRect(width * 0.11, height * 0.16, width * 0.095, height * 0.24);

  // Timer readout
  ctx.fillStyle = "#EF4444";
  ctx.font = `bold ${Math.round(width * 0.028)}px monospace`;
  ctx.textAlign = "center";
  ctx.fillText(timerStr, width * 0.157, height * 0.205);

  // Weight readout
  ctx.fillStyle = dynamicWeight >= 180 ? "#FACC15" : "#F87171";
  ctx.font = `bold ${Math.round(width * 0.021)}px monospace`;
  ctx.fillText(`${dynamicWeight}KG`, width * 0.157, height * 0.245);

  // Sensor: 3 PERSONS
  ctx.fillStyle = Math.sin(globalTime * 8) > 0 ? "#EF4444" : "#991B1B";
  ctx.font = `bold ${Math.round(width * 0.017)}px "Noto Sans Bengali", sans-serif`;
  ctx.fillText(`${bg.personCount} জন`, width * 0.157, height * 0.28);

  // Red Alarm Button
  ctx.fillStyle = beat.gesture === "press_alarm" ? "#F87171" : "#DC2626";
  ctx.strokeStyle = "#090D12";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(width * 0.157, height * 0.34, width * 0.022, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Floor & Blood Spots
  ctx.fillStyle = isBlackout ? "#0B0F14" : "#1F2937";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.78);
  ctx.lineTo(width, height * 0.78);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#07090D";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.78);
  ctx.lineTo(width, height * 0.78);
  ctx.stroke();

  if (bg.bloodFloorSpots) {
    ctx.fillStyle = "#991B1B";
    ctx.beginPath();
    ctx.ellipse(width * 0.32, height * 0.83, width * 0.07, height * 0.014, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width * 0.65, height * 0.85, width * 0.05, height * 0.011, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ceiling Emergency Hatch (30s+ Reveal)
  ctx.fillStyle = isBlackout ? "#111827" : "#334155";
  ctx.strokeStyle = "#07090D";
  ctx.lineWidth = 4;
  ctx.fillRect(width * 0.33, height * 0.03, width * 0.34, height * 0.06);
  ctx.strokeRect(width * 0.33, height * 0.03, width * 0.34, height * 0.06);

  if (bg.hatchOpen) {
    // Open dark hatch hole
    ctx.fillStyle = "#05070A";
    ctx.fillRect(width * 0.35, height * 0.035, width * 0.30, height * 0.052);

    // Corpse peeking down from hatch (35s+ eyes snap open!)
    if (bg.corpseVisibleInHatch) {
      ctx.save();
      ctx.translate(width * 0.5, height * 0.068);
      // Upside-down / slumped head of Sayan's own corpse
      ctx.fillStyle = "#94A3B8"; // pale corpse skin
      ctx.strokeStyle = "#05070A";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, width * 0.065, width * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Slit throat red mark
      ctx.strokeStyle = "#B91C1C";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-width * 0.035, -width * 0.032);
      ctx.lineTo(width * 0.035, -width * 0.028);
      ctx.stroke();

      // Corpse eyes snap open at 35s!
      const eyesSnappedOpen = bg.corpseEyesOpen && sceneElapsed >= sceneDur * 0.42;
      if (eyesSnappedOpen) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(-width * 0.02, 5, 5, 0, Math.PI * 2);
        ctx.arc(width * 0.02, 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#090D12";
        ctx.beginPath();
        ctx.arc(-width * 0.02, 5, 2, 0, Math.PI * 2);
        ctx.arc(width * 0.02, 5, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = "#090D12";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-width * 0.03, 5);
        ctx.lineTo(-width * 0.01, 5);
        ctx.moveTo(width * 0.01, 5);
        ctx.lineTo(width * 0.03, 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Dangling bloodstained hospital ID badge
    if (bg.danglingIdCard) {
      const sway = Math.sin(globalTime * 3.5) * 6;
      ctx.save();
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(width * 0.42, height * 0.085);
      ctx.lineTo(width * 0.42 + sway, height * 0.175);
      ctx.stroke();

      ctx.translate(width * 0.42 + sway, height * 0.195);
      ctx.fillStyle = "#F8FAFC";
      ctx.strokeStyle = "#0A0D12";
      ctx.lineWidth = 2.5;
      ctx.fillRect(-16, -20, 32, 40);
      ctx.strokeRect(-16, -20, 32, 40);
      // Red blood stain on badge
      ctx.fillStyle = "#DC2626";
      ctx.fillRect(-16, -20, 32, 10);
      ctx.beginPath();
      ctx.arc(6, 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Shadow figure creeping behind Sayan during Voice Ending (42-45s)
  if (bg.shadowBehindCharacter) {
    const creep = Math.sin(globalTime * 2) * 4;
    ctx.save();
    ctx.translate(width * 0.36 + creep, height * 0.47);
    ctx.fillStyle = "#040609";
    ctx.beginPath();
    ctx.ellipse(0, -110, width * 0.075, width * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-width * 0.14, 180);
    ctx.lineTo(-width * 0.10, -30);
    ctx.lineTo(width * 0.10, -30);
    ctx.lineTo(width * 0.14, 180);
    ctx.closePath();
    ctx.fill();
    // Glowing eerie pinprick eyes in shadow
    ctx.fillStyle = "#EF4444";
    ctx.beginPath();
    ctx.arc(-12, -112, 2.5, 0, Math.PI * 2);
    ctx.arc(12, -112, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. CHARACTER — Dr. Sayan (Slight breathing, natural blinks, lip sync, story gestures)
  const charScale = (width / 540) * 1.48;
  // Rule 2: Gentle breathing + idle sway + planted steps
  const breatheY = Math.sin(globalTime * 2.4) * 2.6;
  const idleSwayX = Math.sin(globalTime * 0.9) * 2.5;
  let poseOffsetX = 0;
  if (beat.bodyPose === "step_left_panel") poseOffsetX = -width * 0.14;
  else if (beat.bodyPose === "step_door") poseOffsetX = width * 0.14;
  else if (beat.bodyPose === "recoil_back") poseOffsetX = -width * 0.04;

  const charX = width * 0.5 + poseOffsetX + idleSwayX;
  const charY = height * 0.56 + breatheY * 0.4;

  ctx.save();
  ctx.translate(charX, charY);
  ctx.scale(charScale, charScale);

  // Subtle head tilt when listening/thinking/reacting
  const headTilt =
    beat.emotion === "thinking"
      ? 0.06
      : beat.emotion === "shocked"
      ? -0.05
      : Math.sin(globalTime * 1.1) * 0.025;

  const beatLocalTime = Math.max(0, globalTime - beat.startTime);
  const beatDur = Math.max(0.5, beat.endTime - beat.startTime);
  const gAmt = gestureEnvelope(
    globalTime,
    beat.startTime,
    beat.gesturePeakTime,
    beat.endTime
  );

  // Legs / planted stance
  ctx.strokeStyle = design.outline;
  ctx.lineWidth = 4;
  ctx.fillStyle = design.trousers;
  ctx.fillRect(-34, 96, 28, 110);
  ctx.strokeRect(-34, 96, 28, 110);
  ctx.fillRect(6, 96, 28, 110);
  ctx.strokeRect(6, 96, 28, 110);
  // Hard shadow on right leg
  ctx.fillStyle = design.trousersShadow;
  ctx.fillRect(20, 96, 14, 110);

  // Torso / Doctor White Coat (rises slightly with chest breath)
  ctx.save();
  ctx.translate(0, breatheY * 0.65);

  ctx.fillStyle = design.coat;
  ctx.beginPath();
  ctx.moveTo(-54, -22);
  ctx.lineTo(54, -22);
  ctx.lineTo(62, 118);
  ctx.lineTo(-62, 118);
  ctx.closePath();
  ctx.fill();

  // ONE hard cel shadow fold on right side of coat
  ctx.fillStyle = design.coatShadow;
  ctx.beginPath();
  ctx.moveTo(16, -22);
  ctx.lineTo(54, -22);
  ctx.lineTo(62, 118);
  ctx.lineTo(22, 118);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = design.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-54, -22);
  ctx.lineTo(54, -22);
  ctx.lineTo(62, 118);
  ctx.lineTo(-62, 118);
  ctx.closePath();
  ctx.stroke();

  // Teal Scrub Shirt V-neck
  ctx.fillStyle = design.shirt;
  ctx.beginPath();
  ctx.moveTo(-20, -22);
  ctx.lineTo(0, 26);
  ctx.lineTo(20, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stethoscope around neck
  if (design.hasStethoscope) {
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -10, 26, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = "#94A3B8";
    ctx.beginPath();
    ctx.arc(-22, 18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Hospital ID Badge on coat pocket
  if (design.hasIdBadge) {
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = design.outline;
    ctx.lineWidth = 2.2;
    ctx.fillRect(18, 22, 18, 24);
    ctx.strokeRect(18, 22, 18, 24);
    ctx.fillStyle = design.badgeAccent;
    ctx.fillRect(18, 22, 18, 6);
  }

  // Neck
  ctx.fillStyle = design.skin;
  ctx.fillRect(-13, -44, 26, 24);
  ctx.strokeRect(-13, -44, 26, 24);

  // HEAD (smooth tilt + blinking + lip sync)
  const faceSpec = faceStates[beat.emotion] ?? faceStates.normal;
  const lipSync = lipOverride
    ? {
        viseme: lipOverride.viseme,
        jawDrop: lipOverride.jawOpen * 20,
        isSpeaking: lipOverride.jawOpen > 0.06,
      }
    : computeLipSyncState(beat, beatLocalTime, beatDur, overrideSpeaking);
  const blinking = isBlinkingAtTime(globalTime, beat.extraBlinkAt);
  // অডিও-এনভেলপ থাকলে ঠোঁট আসল কথা বলার সাথে চলে; শুধু সত্যিকারের নীরবতায়
  // beat-এর acting-মুখ (gasp/pressed/lip-bite) থাকবে
  const isTalkingNow =
    !!lipOverride && (lipOverride.jawOpen > 0.02 || lipOverride.viseme !== "CLOSED");
  const effectiveMouthMode: MouthMode = isTalkingNow ? "talk_calm" : beat.mouthMode;

  ctx.save();
  ctx.translate(0, -72);
  ctx.rotate(headTilt);
  drawCelHead({
    ctx,
    design,
    emotion: beat.emotion,
    eyeState: beat.eyeState,
    eyeline: beat.eyeline,
    browAngle: faceSpec.browAngle,
    browHeight: faceSpec.browHeight,
    mouthMode: effectiveMouthMode,
    viseme: lipSync.viseme,
    jawDrop: lipSync.jawDrop,
    isBlinking: blinking,
    sweatDrop: !!faceSpec.sweatDrop,
    pupilScale: faceSpec.pupilScale,
    bloodSpotForehead: bg.bloodDropForehead && sceneElapsed >= sceneDur * 0.45,
    t: globalTime,
  });
  ctx.restore();

  // ARMS & STORY GESTURES (Rule 5: beat-by-beat cartoon timing)
  drawCelArmsGesture({
    ctx,
    design,
    gesture: beat.gesture,
    amount: gAmt,
    t: globalTime,
    flashlightOn: bg.flashlightCone,
  });

  ctx.restore(); // end torso breath
  ctx.restore(); // end character

  // Flashlight cone overlay during blackout
  if (bg.flashlightCone && scene.mood === "blackout_flashlight") {
    ctx.save();
    ctx.fillStyle = "rgba(254, 249, 195, 0.16)";
    ctx.beginPath();
    ctx.moveTo(charX + 42, charY - 25);
    ctx.lineTo(width * 0.14, height * 0.12);
    ctx.lineTo(width * 0.78, height * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end camera transform

  // 3. ON-SCREEN HOOK / CLUE / END CARD OVERLAYS
  if (beat.onScreenText) {
    drawOnScreenBanner(ctx, width, height, beat.onScreenText, beat.onScreenStyle);
  }

  // 4. BOLD SUBTITLES (Rule 7: Thick white letters, dark outline, bottom of screen, key words in YELLOW)
  if (beat.subtitle) {
    const sub = subtitleAtTime(beat, globalTime);
    drawCelSubtitles(ctx, width, height, sub.text, beat.subtitleKeywords);
  }

  // Subtle REC / 24FPS timecode badge in corner (studio polish, non-intrusive)
  if (!isPlaying) {
    ctx.fillStyle = "rgba(10, 13, 18, 0.72)";
    ctx.fillRect(14, 14, 126, 26);
    ctx.fillStyle = "#FACC15";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`PAUSED · ${globalTime.toFixed(1)}s`, 22, 31);
  }

  ctx.restore();
}

function drawCelArmsGesture({
  ctx,
  design,
  gesture,
  amount,
  t,
  flashlightOn,
}: {
  ctx: CanvasRenderingContext2D;
  design: CelCharacterDesignSpec;
  gesture: GestureType;
  amount: number;
  t: number;
  flashlightOn?: boolean;
}) {
  const drawLimb = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    hx: number,
    hy: number,
    prop?: "phone_light" | "finger_point"
  ) => {
    ctx.save();
    // Sleeve
    ctx.strokeStyle = design.outline;
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = design.coat;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Hand
    ctx.fillStyle = design.skin;
    ctx.strokeStyle = design.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (prop === "phone_light") {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(hx - 6, hy - 18, 14, 24);
      ctx.strokeRect(hx - 6, hy - 18, 14, 24);
      if (flashlightOn) {
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.arc(hx + 1, hy - 18, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop === "finger_point") {
      ctx.strokeStyle = design.outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 8);
      ctx.lineTo(hx - 2, hy - 22);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Left arm (-50, -12) and Right arm (50, -12)
  switch (gesture) {
    case "press_alarm": {
      const reach = amount;
      drawLimb(
        -50,
        -12,
        -76 - 24 * reach,
        -4 - 16 * reach,
        -88 - 32 * reach,
        -24 - 28 * reach
      );
      drawLimb(50, -12, 66, 36, 56, 78);
      break;
    }
    case "pry_door": {
      const pull = Math.sin(t * 14) * 3 * amount;
      drawLimb(-50, -12, -16, 12, 32 + pull, -12);
      drawLimb(50, -12, 68, 8, 82 + pull, -18);
      break;
    }
    case "hold_flashlight_up": {
      const lift = amount;
      drawLimb(-50, -12, -62, 32, -46, 68);
      drawLimb(
        50,
        -12,
        70,
        -10 - 24 * lift,
        56,
        -52 - 34 * lift,
        "phone_light"
      );
      break;
    }
    case "shock_freeze_drop": {
      // Quick raise mid-air then drop
      const raise = Math.sin(amount * Math.PI);
      drawLimb(-50, -12, -74, 10 - 38 * raise, -68, -22 - 42 * raise);
      drawLimb(50, -12, 74, 10 - 38 * raise, 68, -22 - 42 * raise);
      break;
    }
    case "fear_defensive": {
      const tremble = Math.sin(t * 22) * 2.5 * amount;
      drawLimb(-50, -12, -60, 12, -32 + tremble, -26 * amount + 10);
      drawLimb(50, -12, 60, 12, 32 - tremble, -26 * amount + 10);
      break;
    }
    case "warning_finger": {
      drawLimb(-50, -12, -60, 34, -52, 76);
      drawLimb(50, -12, 74, 4, 62, -42 * amount + 10, "finger_point");
      break;
    }
    case "thinking_chin": {
      drawLimb(-50, -12, -60, 36, -50, 78);
      drawLimb(50, -12, 58, 14, 12 * amount + 34, -38 * amount + 20);
      break;
    }
    case "explain_open_palms": {
      const open = amount;
      drawLimb(-50, -12, -74, 24, -76 - 14 * open, 12 - 12 * open);
      drawLimb(50, -12, 74, 24, 76 + 14 * open, 12 - 12 * open);
      break;
    }
    case "frozen_terror": {
      drawLimb(-50, -12, -66, 36, -64, 82);
      drawLimb(50, -12, 66, 36, 64, 82);
      break;
    }
    default: {
      const gentle = Math.sin(t * 2.4) * 3;
      drawLimb(-50, -12, -62, 34 + gentle, -56, 80 + gentle);
      drawLimb(50, -12, 62, 34 + gentle, 56, 80 + gentle);
    }
  }
}

function drawOnScreenBanner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rawText: string,
  style?: StoryBeat["onScreenStyle"]
) {
  // ইমোজি গ্লিফ বাংলা ফন্টে থাকে না → বক্স আসে, তাই বাদ
  const text = sanitizeText(rawText);
  ctx.save();
  if (style === "end_card") {
    ctx.fillStyle = "rgba(8, 10, 15, 0.88)";
    ctx.fillRect(width * 0.06, height * 0.14, width * 0.88, height * 0.16);
    ctx.strokeStyle = "#EF4444";
    ctx.lineWidth = 4;
    ctx.strokeRect(width * 0.06, height * 0.14, width * 0.88, height * 0.16);

    const parts = text.split("|");
    ctx.textAlign = "center";
    ctx.fillStyle = "#FACC15";
    ctx.font = `bold ${Math.round(width * 0.04)}px "Noto Sans Bengali", sans-serif`;
    ctx.fillText(parts[0]?.trim() || text, width / 2, height * 0.205);

    if (parts[1]) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `bold ${Math.round(width * 0.032)}px "Noto Sans Bengali", sans-serif`;
      ctx.fillText(parts[1].trim(), width / 2, height * 0.26);
    }
    ctx.restore();
    return;
  }

  const y = style === "headphone_cyan" ? height * 0.645 : height * 0.075;
  ctx.fillStyle =
    style === "headphone_cyan"
      ? "rgba(8, 51, 68, 0.9)"
      : "rgba(127, 29, 29, 0.9)";
  ctx.strokeStyle = "#090D12";
  ctx.lineWidth = 3;

  const lines = wrapText(ctx, text, width * 0.82, Math.round(width * 0.037));
  const boxH = lines.length * (width * 0.048) + 22;
  ctx.beginPath();
  ctx.roundRect(width * 0.06, y, width * 0.88, boxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = `bold ${Math.round(width * 0.037)}px "Noto Sans Bengali", sans-serif`;
  lines.forEach((line, idx) => {
    const ly = y + 32 + idx * (width * 0.048);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#090D12";
    ctx.strokeText(line, width / 2, ly);
    ctx.fillStyle = style === "headphone_cyan" ? "#67E8F9" : "#FACC15";
    ctx.fillText(line, width / 2, ly);
  });
  ctx.restore();
}

/** ইমোজি/গ্লিফ বাদ — বাংলা ফন্টে ওগুলো বক্স হয়ে আসে */
function sanitizeText(t: string): string {
  return t
    .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function drawCelSubtitles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rawSubtitle: string,
  keywords: string[]
) {
  const subtitle = sanitizeText(rawSubtitle);
  ctx.save();
  const fontSize = Math.round(width * 0.039);
  ctx.font = `bold ${fontSize}px "Noto Sans Bengali", sans-serif`;
  ctx.textAlign = "center";

  const lines = wrapText(ctx, subtitle, width * 0.86, fontSize);
  const lineH = fontSize * 1.32;
  const startY = height * 0.855 - ((lines.length - 1) * lineH) / 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * lineH;
    // Check if any keyword appears in this line; if so, render segments with yellow highlight
    const hasKeyword = keywords.some((kw) => kw && line.includes(kw));
    if (!hasKeyword) {
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#07090D";
      ctx.lineJoin = "round";
      ctx.strokeText(line, width / 2, y);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(line, width / 2, y);
    } else {
      // Tokenized keyword coloring
      const tokens = tokenizeKeywords(line, keywords);
      const totalW = tokens.reduce((acc, tok) => acc + ctx.measureText(tok.text).width, 0);
      let cursorX = width / 2 - totalW / 2;
      ctx.textAlign = "left";
      for (const tok of tokens) {
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#07090D";
        ctx.lineJoin = "round";
        ctx.strokeText(tok.text, cursorX, y);
        ctx.fillStyle = tok.highlight ? "#FACC15" : "#FFFFFF";
        ctx.fillText(tok.text, cursorX, y);
        cursorX += ctx.measureText(tok.text).width;
      }
      ctx.textAlign = "center";
    }
  });
  ctx.restore();
}

function tokenizeKeywords(
  line: string,
  keywords: string[]
): Array<{ text: string; highlight: boolean }> {
  const valid = keywords.filter((k) => k.trim().length > 0);
  if (valid.length === 0) return [{ text: line, highlight: false }];
  const escaped = valid.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "g");
  return line
    .split(regex)
    .filter((s) => s.length > 0)
    .map((part) => ({
      text: part,
      highlight: valid.includes(part),
    }));
}


/** Splits a long beat subtitle into timed chunks so the text tracks the VO instead of
 *  sitting on screen for the whole (now longer) beat. */
export function subtitleAtTime(beat: StoryBeat, globalTime: number): { text: string } {
  const full = (beat.subtitle || "").trim();
  if (!full) return { text: full };
  const dur = Math.max(0.5, beat.endTime - beat.startTime);
  const local = Math.min(dur, Math.max(0, globalTime - beat.startTime));
  if (dur < 4.6) return { text: full };

  const raw = full
    .split(/(?<=[।!?])\s+|\s*—\s*|\s*\.\.\.\s*/)
    .map((x) => x.trim())
    .filter(Boolean);
  const pieces: string[] = [];
  for (const part of raw) {
    const rebuilt = part + (/[।!?]$/.test(part) ? "" : "");
    if (pieces.length && pieces[pieces.length - 1].length < 26) {
      pieces[pieces.length - 1] += " " + rebuilt;
    } else {
      pieces.push(rebuilt);
    }
  }
  if (pieces.length < 2) return { text: full };
  const weights = pieces.map((p) => p.length + 6);
  const totalW = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < pieces.length; i++) {
    const start = (acc / totalW) * dur;
    acc += weights[i];
    const end = (acc / totalW) * dur;
    if (local < end || i === pieces.length - 1) {
      return { text: pieces[i] };
    }
  }
  return { text: full };
}

/** Wraps text to max width */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSize: number
): string[] {
  ctx.font = `bold ${fontSize}px "Noto Sans Bengali", sans-serif`;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}
