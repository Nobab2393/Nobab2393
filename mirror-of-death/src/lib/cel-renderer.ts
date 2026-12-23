import type {
  CharacterPalette,
  ExpressionState,
  EyelineTarget,
  GestureType,
  StoryBeat,
  VisemeCode,
} from "./schema";
import { sampleLipSync } from "./lip-sync";
import { SHAYAN_PALETTE, REFLECTION_PALETTE } from "./story-seed";

export interface SceneRenderData {
  orderIndex: number;
  title: string;
  startSec: number;
  endSec: number;
  backgroundType: string;
  voText: string;
  subtitleKeywords: string[];
  screenText: string | null;
  beats: StoryBeat[];
}

export interface RenderOptions {
  currentSec: number;
  /** আসল VO-এনভেলপ থেকে আসা ঠোঁট (থাকলে টেক্সট-টাইমিং বাদ) */
  lipOverride?: { jawOpen: number; viseme: VisemeCode };
  scenes: SceneRenderData[];
  shayanPalette?: CharacterPalette;
  reflectionPalette?: CharacterPalette;
  showSubtitles?: boolean;
  isActingTest?: boolean;
}

// Compute natural 2-4s blink (closes fully for ~2 frames = 0.083s at 24fps)
// Plus optional extra emotional blink at beat transitions
export function computeBlinkAmount(
  sec: number,
  beatStartSec?: number,
  expression?: ExpressionState
): number {
  // Periodic natural blink every 2.9 seconds
  const period = 2.9;
  const phase = sec % period;
  let blink = 0;
  if (phase >= 2.75 && phase <= 2.86) {
    // Smooth fast close & open (1-2 frames closed)
    const t = (phase - 2.75) / 0.11;
    blink = Math.sin(t * Math.PI);
  }

  // Extra blink right on emotional beats (shock/decision)
  if (beatStartSec !== undefined && beatStartSec > 0.5) {
    const dt = sec - beatStartSec;
    if (dt >= 0.02 && dt <= 0.13) {
      const b = Math.sin(((dt - 0.02) / 0.11) * Math.PI);
      blink = Math.max(blink, b);
    }
  }

  // Half-closed eyes for thinking/sadness
  if (expression === "thinking" || expression === "sad") {
    blink = Math.max(blink, 0.28);
  }

  return Math.max(0, Math.min(1, blink));
}

function drawCelPolygon(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  fill: string,
  stroke?: string,
  lineWidth = 3.5
) {
  if (points.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

export function drawCharacterHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  palette: CharacterPalette,
  expression: ExpressionState,
  blink: number,
  viseme: VisemeCode,
  jawOpen: number,
  eyeline: EyelineTarget,
  isReflection = false,
  headTiltRad = 0,
  headTurn180 = 0 // 0 = front, 1 = twisted 180 backwards
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(headTiltRad);
  ctx.scale(scale, scale);

  const outline = palette.outline;
  const jawDrop = jawOpen * 20;

  // Back hair silhouette (always behind face)
  drawCelPolygon(
    ctx,
    [
      [-52, -32],
      [-58, 12],
      [-40, 28],
      [40, 28],
      [58, 12],
      [52, -32],
      [25, -72],
      [-28, -70],
    ],
    palette.hair,
    outline,
    4
  );

  // If mirror reflection turned 180 degrees, show twisted neck + eerie back-turned skull -> snapping face
  const showBackHairOnly = headTurn180 > 0.35 && headTurn180 < 0.68;

  // Ears
  [-48, 48].forEach((ex, idx) => {
    ctx.beginPath();
    ctx.ellipse(ex, 6, 10, 15, idx === 0 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fillStyle = idx === 0 ? palette.skin : palette.skinShadow;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  });

  if (showBackHairOnly) {
    // Mid-turn silhouette of back of head
    drawCelPolygon(
      ctx,
      [
        [-45, -45],
        [45, -45],
        [42, 34],
        [0, 52],
        [-42, 34],
      ],
      palette.hair,
      outline,
      4
    );
    drawCelPolygon(
      ctx,
      [
        [8, -44],
        [44, -44],
        [41, 32],
        [6, 48],
      ],
      palette.hairShadow
    );
    ctx.restore();
    return;
  }

  // Face base with slight jaw movement
  ctx.beginPath();
  ctx.moveTo(-44, -36);
  ctx.lineTo(44, -36);
  ctx.lineTo(44, 18);
  ctx.lineTo(24, 52 + jawDrop);
  ctx.lineTo(0, 60 + jawDrop);
  ctx.lineTo(-24, 52 + jawDrop);
  ctx.lineTo(-44, 18);
  ctx.closePath();
  ctx.fillStyle = palette.skin;
  ctx.fill();

  // ONE hard-edged cel shadow shape on right cheek/jaw
  ctx.save();
  ctx.clip();
  drawCelPolygon(
    ctx,
    [
      [14, -40],
      [50, -40],
      [50, 65 + jawDrop],
      [-8, 65 + jawDrop],
      [12, 42 + jawDrop],
      [26, 16],
      [22, -20],
    ],
    palette.skinShadow
  );
  // Nose hard shadow triangle
  drawCelPolygon(
    ctx,
    [
      [0, -2],
      [7, 16],
      [-2, 18],
    ],
    palette.skinShadow
  );
  ctx.restore();

  // Face crisp outline
  ctx.beginPath();
  ctx.moveTo(-44, -36);
  ctx.lineTo(44, -36);
  ctx.lineTo(44, 18);
  ctx.lineTo(24, 52 + jawDrop);
  ctx.lineTo(0, 60 + jawDrop);
  ctx.lineTo(-24, 52 + jawDrop);
  ctx.lineTo(-44, 18);
  ctx.closePath();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Nose outline
  ctx.beginPath();
  ctx.moveTo(-1, -4);
  ctx.lineTo(5, 15);
  ctx.lineTo(-4, 17);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.stroke();

  // Eyeline offset
  let lookX = 0;
  let lookY = 0;
  if (eyeline === "away") {
    lookX = -5;
    lookY = -1;
  } else if (eyeline === "hearts" || eyeline === "brazier" || eyeline === "down") {
    lookX = 2;
    lookY = 4;
  } else if (eyeline === "mirror") {
    lookX = 4;
    lookY = 0;
  }

  // Eyes (left & right)
  const eyeScaleY =
    expression === "shocked"
      ? 1.25
      : expression === "angry"
        ? 0.72
        : 1.0;

  [-20, 20].forEach((ex, i) => {
    const ey = -10;
    const ew = 13;
    const eh = 12 * eyeScaleY;
    const openH = Math.max(0.5, eh * (1 - blink));

    if (blink > 0.85) {
      // Closed blink line (1-2 frames full blink)
      ctx.beginPath();
      ctx.moveTo(ex - ew, ey + 2);
      ctx.quadraticCurveTo(ex, ey + 6, ex + ew, ey + 2);
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      // Sclera
      ctx.beginPath();
      ctx.ellipse(ex, ey, ew, openH, 0, 0, Math.PI * 2);
      ctx.fillStyle = isReflection ? "#111A14" : "#F8FAFC";
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Iris / Pupil
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, ew - 1, openH - 1, 0, 0, Math.PI * 2);
      ctx.clip();

      const pupilR = expression === "shocked" ? 4.2 : 6.2;
      ctx.beginPath();
      ctx.arc(ex + lookX, ey + lookY, pupilR, 0, Math.PI * 2);
      ctx.fillStyle = isReflection ? palette.accent : "#0F172A";
      ctx.fill();

      // Crisp 2D anime catchlight dot
      ctx.beginPath();
      ctx.arc(ex + lookX - 2.2, ey + lookY - 2.2, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = isReflection ? "#BBF7D0" : "#FFFFFF";
      ctx.fill();
      ctx.restore();

      // Eyelid crease / half-lid when thinking/sad/angry
      if (blink > 0.15) {
        ctx.beginPath();
        ctx.moveTo(ex - ew, ey - openH + 1);
        ctx.lineTo(ex + ew, ey - openH + 1);
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
    }

    // Eyebrows act WITH the eyes
    ctx.beginPath();
    if (expression === "shocked") {
      ctx.moveTo(ex - 13, ey - 20);
      ctx.quadraticCurveTo(ex, ey - 28, ex + 13, ey - 20);
    } else if (expression === "angry") {
      const innerY = ey - 11;
      const outerY = ey - 21;
      ctx.moveTo(ex - 13, i === 0 ? outerY : innerY);
      ctx.lineTo(ex + 13, i === 0 ? innerY : outerY);
    } else if (expression === "sad") {
      const innerY = ey - 22;
      const outerY = ey - 13;
      ctx.moveTo(ex - 13, i === 0 ? outerY : innerY);
      ctx.lineTo(ex + 13, i === 0 ? innerY : outerY);
    } else if (expression === "thinking") {
      // One eyebrow up, one pulled slightly down
      const lift = i === 1 ? -6 : 2;
      ctx.moveTo(ex - 13, ey - 18 + lift);
      ctx.quadraticCurveTo(ex, ey - 22 + lift, ex + 13, ey - 17 + lift);
    } else if (expression === "happy") {
      ctx.moveTo(ex - 12, ey - 18);
      ctx.quadraticCurveTo(ex, ey - 24, ex + 12, ey - 18);
    } else {
      ctx.moveTo(ex - 12, ey - 17);
      ctx.lineTo(ex + 12, ey - 17);
    }
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.stroke();
  });

  // Mouth & Lip Sync Visemes + Emotional Rest States
  const my = 34 + jawDrop * 0.45;
  ctx.save();
  if (isReflection && headTurn180 > 0.7) {
    // Eerie wide grin for mirror reflection
    ctx.beginPath();
    ctx.moveTo(-22, my - 4);
    ctx.quadraticCurveTo(0, my + 20, 22, my - 4);
    ctx.quadraticCurveTo(0, my + 6, -22, my - 4);
    ctx.fillStyle = "#08090D";
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Teeth line
    ctx.beginPath();
    ctx.moveTo(-16, my + 1);
    ctx.lineTo(16, my + 1);
    ctx.strokeStyle = "#E2E8F0";
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (viseme === "REST" || viseme === "CLOSED") {
    ctx.beginPath();
    if (expression === "happy") {
      ctx.moveTo(-14, my - 2);
      ctx.quadraticCurveTo(0, my + 10, 14, my - 2);
    } else if (expression === "sad") {
      ctx.moveTo(-12, my + 5);
      ctx.quadraticCurveTo(0, my - 4, 12, my + 5);
    } else if (expression === "shocked") {
      ctx.ellipse(0, my + 2, 7, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#450A0A";
      ctx.fill();
    } else if (expression === "angry") {
      // Pressed tense lips
      ctx.moveTo(-14, my + 2);
      ctx.lineTo(0, my - 1);
      ctx.lineTo(14, my + 2);
    } else if (expression === "thinking") {
      // Slight side lip bite / pursed
      ctx.moveTo(-9, my + 1);
      ctx.lineTo(10, my - 1);
    } else {
      ctx.moveTo(-11, my + 1);
      ctx.lineTo(11, my + 1);
    }
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.stroke();
  } else {
    // Active phoneme visemes
    ctx.beginPath();
    if (viseme === "AA") {
      ctx.ellipse(0, my + 4 + jawOpen * 3, 13 + jawOpen * 3, 6 + jawOpen * 15, 0, 0, Math.PI * 2);
    } else if (viseme === "OO") {
      ctx.ellipse(0, my + 3 + jawOpen * 2, 8 + jawOpen * 2, 6 + jawOpen * 10, 0, 0, Math.PI * 2);
    } else if (viseme === "EE") {
      ctx.ellipse(0, my + 2 + jawOpen * 1.5, 16, 4 + jawOpen * 6, 0, 0, Math.PI * 2);
    } else {
      // SMALL
      ctx.ellipse(0, my + 2, 10, 3.5 + jawOpen * 5, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = "#5B1318";
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Tongue accent
    if (viseme === "AA" || viseme === "SMALL") {
      ctx.beginPath();
      ctx.ellipse(0, my + 6 + jawOpen * 9, 6.5, 3 + jawOpen * 3, 0, 0, Math.PI);
      ctx.fillStyle = "#E11D48";
      ctx.fill();
    }
    // Upper teeth bar on EE / AA
    if (viseme === "EE" || viseme === "AA") {
      ctx.beginPath();
      ctx.moveTo(-10, my - 2);
      ctx.lineTo(10, my - 2);
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Sharp spiky front bangs (cel-shaded hair + single hard shadow)
  drawCelPolygon(
    ctx,
    [
      [-48, -26],
      [-52, -55],
      [-26, -74],
      [6, -78],
      [38, -68],
      [50, -45],
      [46, -24],
      [34, -44],
      [22, -26],
      [10, -45],
      [-4, -22],
      [-18, -42],
      [-34, -24],
    ],
    palette.hair,
    outline,
    3.8
  );

  // Single hard-edged hair shadow shape
  drawCelPolygon(
    ctx,
    [
      [10, -76],
      [38, -68],
      [50, -45],
      [46, -24],
      [34, -44],
      [22, -26],
      [16, -54],
    ],
    palette.hairShadow
  );

  ctx.restore();
}

export function drawCharacterPortrait(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: CharacterPalette,
  expression: ExpressionState,
  sec: number,
  isReflection = false
) {
  ctx.clearRect(0, 0, width, height);

  // Flat cel-shaded portrait background
  ctx.fillStyle = isReflection ? "#0B1612" : "#151926";
  ctx.fillRect(0, 0, width, height);

  // Hard geometric diagonal light block (zero gradients)
  drawCelPolygon(
    ctx,
    [
      [0, 0],
      [width * 0.65, 0],
      [width * 0.25, height],
      [0, height],
    ],
    isReflection ? "#12231B" : "#1E2538"
  );

  const breath = Math.sin(sec * 2.1) * 2.5;
  const blink = computeBlinkAmount(sec, undefined, expression);

  // Shoulders & coat bust
  const cx = width / 2;
  const baseY = height * 0.88 + breath;
  drawCelPolygon(
    ctx,
    [
      [cx - 86, height + 10],
      [cx - 64, baseY - 38],
      [cx - 20, baseY - 52],
      [cx + 20, baseY - 52],
      [cx + 64, baseY - 38],
      [cx + 86, height + 10],
    ],
    palette.coat,
    palette.outline,
    4
  );
  // Coat single hard shadow
  drawCelPolygon(
    ctx,
    [
      [cx + 10, baseY - 52],
      [cx + 64, baseY - 38],
      [cx + 84, height + 10],
      [cx + 12, height + 10],
    ],
    palette.coatShadow
  );
  // Shirt V & crimson tie
  drawCelPolygon(
    ctx,
    [
      [cx - 22, baseY - 52],
      [cx + 22, baseY - 52],
      [cx, baseY + 6],
    ],
    palette.shirt,
    palette.outline,
    3
  );
  drawCelPolygon(
    ctx,
    [
      [cx - 6, baseY - 46],
      [cx + 6, baseY - 46],
      [cx + 8, baseY - 2],
      [cx, baseY + 6],
      [cx - 8, baseY - 2],
    ],
    palette.accent,
    palette.outline,
    2.5
  );

  // Neck
  drawCelPolygon(
    ctx,
    [
      [cx - 14, baseY - 76],
      [cx + 14, baseY - 76],
      [cx + 16, baseY - 46],
      [cx - 16, baseY - 46],
    ],
    palette.skinShadow,
    palette.outline,
    3.5
  );

  drawCharacterHead(
    ctx,
    cx,
    height * 0.44 + breath * 0.7,
    width / 195,
    palette,
    expression,
    blink,
    "REST",
    0,
    expression === "thinking" ? "away" : "camera",
    isReflection,
    expression === "thinking" ? -0.07 : expression === "shocked" ? 0.04 : 0
  );
}

// Draw full upper/full body Shayan with beat-accurate gestures, breathing, and sway
function drawFullShayan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  palette: CharacterPalette,
  beat: StoryBeat,
  sec: number,
  viseme: VisemeCode,
  jawOpen: number,
  isBoundInChair = false
) {
  ctx.save();

  // Gentle breathing & idle sway (alive, never a statue!)
  const breath = Math.sin(sec * 2.4) * 3.5;
  const sway = isBoundInChair ? Math.sin(sec * 1.1) * 1.5 : Math.sin(sec * 1.3) * 4;
  const recoilX = beat.bodyAction === "recoil" ? -18 : beat.bodyAction === "lean_in" ? 14 : 0;

  ctx.translate(x + sway + recoilX, y);
  ctx.scale(scale, scale);

  const outline = palette.outline;

  // Legs / Chair if bound
  if (isBoundInChair) {
    // Wooden chair back & legs
    drawCelPolygon(
      ctx,
      [
        [-72, -160],
        [72, -160],
        [66, -12],
        [-66, -12],
      ],
      "#5C3A21",
      outline,
      4
    );
    drawCelPolygon(
      ctx,
      [
        [-58, -12],
        [58, -12],
        [74, 185],
        [46, 185],
        [34, 24],
        [-34, 24],
        [-46, 185],
        [-74, 185],
      ],
      "#3F2614",
      outline,
      4
    );
  } else {
    // Planted legs with slight weight shift
    const stepShift =
      beat.bodyAction === "step_to_brazier"
        ? Math.sin(Math.min(1, (sec - beat.startSec) * 1.2) * Math.PI) * 18
        : 0;
    drawCelPolygon(
      ctx,
      [
        [-44, 72],
        [-6, 72],
        [-14 - stepShift, 240],
        [-54 - stepShift, 240],
      ],
      palette.pants,
      outline,
      4
    );
    drawCelPolygon(
      ctx,
      [
        [6, 72],
        [44, 72],
        [54 + stepShift * 0.5, 240],
        [14 + stepShift * 0.5, 240],
      ],
      palette.pants,
      outline,
      4
    );
  }

  // Torso (breathing rises chest/shoulders)
  const chestY = breath;
  drawCelPolygon(
    ctx,
    [
      [-64, -76 + chestY],
      [64, -76 + chestY],
      [74, 96],
      [-74, 96],
    ],
    palette.coat,
    outline,
    4.5
  );
  // Single hard shadow on torso coat
  drawCelPolygon(
    ctx,
    [
      [14, -76 + chestY],
      [64, -76 + chestY],
      [74, 96],
      [16, 96],
    ],
    palette.coatShadow
  );

  // Shirt & Crimson Tie
  drawCelPolygon(
    ctx,
    [
      [-24, -76 + chestY],
      [24, -76 + chestY],
      [0, -10 + chestY],
    ],
    palette.shirt,
    outline,
    3.5
  );
  drawCelPolygon(
    ctx,
    [
      [-6, -70 + chestY],
      [6, -70 + chestY],
      [9, -18 + chestY],
      [0, -8 + chestY],
      [-9, -18 + chestY],
    ],
    palette.accent,
    outline,
    3
  );

  // Rope bindings if Scene 1 chair
  if (isBoundInChair) {
    drawCelPolygon(
      ctx,
      [
        [-72, 16],
        [72, 16],
        [72, 34],
        [-72, 34],
      ],
      "#C29B61",
      outline,
      3.5
    );
  }

  // Gesture-driven Arms & Hands (quick out, hold, settle follow-through)
  const gestureT = Math.max(0, Math.min(1, (sec - beat.startSec) / 0.35));
  const easeOut = 1 - Math.pow(1 - gestureT, 3);
  const g: GestureType = isBoundInChair ? "idle" : beat.gesture;
  const tremble =
    g === "fear" || g === "choked" ? Math.sin(sec * 34) * 3 : 0;

  // Left & Right Arms
  const drawArm = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    hx: number,
    hy: number,
    isShadowSide: boolean
  ) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 30;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.strokeStyle = isShadowSide ? palette.coatShadow : palette.coat;
    ctx.lineWidth = 22;
    ctx.stroke();

    // Hand
    ctx.beginPath();
    ctx.arc(hx, hy, 14, 0, Math.PI * 2);
    ctx.fillStyle = isShadowSide ? palette.skinShadow : palette.skin;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  };

  if (isBoundInChair) {
    drawArm(-60, -64 + chestY, -80, 12, -58, 30, false);
    drawArm(60, -64 + chestY, 80, 12, 58, 30, true);
  } else if (g === "explaining") {
    // Open palms explaining
    drawArm(
      -62,
      -64 + chestY,
      -98,
      -10 + chestY,
      -118 - easeOut * 14,
      -34 + Math.sin(sec * 5) * 6,
      false
    );
    drawArm(
      62,
      -64 + chestY,
      98,
      -10 + chestY,
      118 + easeOut * 14,
      -34 - Math.sin(sec * 5) * 6,
      true
    );
  } else if (g === "warning") {
    // Right index finger raised high on warning word
    drawArm(-62, -64 + chestY, -78, 10, -56, 36, false);
    drawArm(62, -64 + chestY, 92, -30, 86, -108 * easeOut, true);
    // Pointing finger
    drawCelPolygon(
      ctx,
      [
        [82, -110 * easeOut],
        [90, -110 * easeOut],
        [89, -138 * easeOut],
        [83, -138 * easeOut],
      ],
      palette.skinShadow,
      outline,
      3
    );
  } else if (g === "thinking") {
    // Hand on chin
    drawArm(-62, -64 + chestY, -68, 12, -24, 24, false);
    drawArm(62, -64 + chestY, 82, -16, 16 * easeOut, -86 * easeOut, true);
  } else if (g === "shocking_reveal" || g === "fear") {
    // Hands raised defensively near shoulders/face
    drawArm(
      -62,
      -64 + chestY,
      -104,
      -26,
      -78 + tremble,
      -96 * easeOut + tremble,
      false
    );
    drawArm(
      62,
      -64 + chestY,
      104,
      -26,
      78 + tremble,
      -96 * easeOut - tremble,
      true
    );
  } else if (g === "throwing_heart") {
    // Extending arm forward toward brazier with ash-grey heart
    const throwP = Math.max(0, Math.min(1, (sec - beat.startSec) / 2.2));
    const handX = 68 + Math.sin(throwP * Math.PI) * 78;
    const handY = -36 - Math.sin(throwP * Math.PI) * 44;
    drawArm(-62, -64 + chestY, -82, 8, -56, 36, false);
    drawArm(62, -64 + chestY, 94, -18, handX, handY, true);
    if (throwP < 0.72) {
      // Ash-grey stone heart in hand
      drawStoneHeart(ctx, handX + 10, handY - 12, 0.75, "#9CA3AF", "#4B5563", outline);
    }
  } else if (g === "choked") {
    // Both hands clutching throat defensively
    drawArm(-62, -64 + chestY, -86, -42, -18 + tremble, -76 + tremble, false);
    drawArm(62, -64 + chestY, 86, -42, 18 - tremble, -76 - tremble, true);
  } else {
    // Calm idle arms
    drawArm(-62, -64 + chestY, -80, 10, -68, 66, false);
    drawArm(62, -64 + chestY, 80, 10, 68, 66, true);
  }

  // Neck
  drawCelPolygon(
    ctx,
    [
      [-18, -104 + chestY],
      [18, -104 + chestY],
      [20, -72 + chestY],
      [-20, -72 + chestY],
    ],
    palette.skinShadow,
    outline,
    3.5
  );

  // Head
  const blink = computeBlinkAmount(sec, beat.startSec, beat.expression);
  const headTilt =
    beat.expression === "thinking"
      ? -0.08
      : beat.expression === "shocked"
        ? 0.06
        : Math.sin(sec * 1.6) * 0.025;

  drawCharacterHead(
    ctx,
    0,
    -154 + chestY * 0.75,
    1.18,
    palette,
    beat.expression,
    blink,
    viseme,
    jawOpen,
    beat.eyeline,
    false,
    headTilt
  );

  ctx.restore();
}

function drawStoneHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  fill: string,
  shadow: string,
  outline: string,
  isBloody = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.bezierCurveTo(-34, 4, -36, -24, -14, -26);
  ctx.bezierCurveTo(-3, -27, 0, -14, 0, -14);
  ctx.bezierCurveTo(0, -14, 3, -27, 14, -26);
  ctx.bezierCurveTo(36, -24, 34, 4, 0, 26);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // Single hard shadow shape
  ctx.save();
  ctx.clip();
  drawCelPolygon(
    ctx,
    [
      [4, -30],
      [40, -30],
      [40, 30],
      [-2, 30],
      [8, 6],
    ],
    shadow
  );
  if (isBloody) {
    drawCelPolygon(
      ctx,
      [
        [-14, -22],
        [-4, -22],
        [-6, 12],
        [-12, 14],
      ],
      "#DC2626"
    );
  }
  ctx.restore();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Stone crack detail
  ctx.beginPath();
  ctx.moveTo(-10, -12);
  ctx.lineTo(-2, -2);
  ctx.lineTo(-7, 8);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.restore();
}

function drawRottenMirrorHands(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  reach: number,
  sec: number
) {
  ctx.save();
  const shake = Math.sin(sec * 36) * 4;
  const outline = "#050608";
  const flesh = "#D1DBD2";
  const fleshShadow = "#829487";

  [-1, 1].forEach((side) => {
    const startX = cx + side * 260;
    const startY = cy - 90;
    const endX = cx + side * (22 + (1 - reach) * 160) + shake;
    const endY = cy - 75 + shake * 0.5;

    // Long bony arm
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(
      (startX + endX) / 2,
      startY - 60,
      endX,
      endY
    );
    ctx.strokeStyle = outline;
    ctx.lineWidth = 34;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = flesh;
    ctx.lineWidth = 24;
    ctx.stroke();

    // Clawed fingers wrapping neck
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(endX, endY + f * 9);
      ctx.lineTo(endX - side * 34, endY + f * 12 + 8);
      ctx.strokeStyle = outline;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = fleshShadow;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  });
  ctx.restore();
}

function drawSubtitles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  keywords: string[]
) {
  if (!text.trim()) return;
  ctx.save();
  const maxWidth = w * 0.86;
  const fontSize = Math.round(w * 0.044);
  ctx.font = `900 ${fontSize}px "Noto Sans Bengali", "Hind Siliguri", system-ui, sans-serif`;
  ctx.textBaseline = "middle";

  const words = text.split(/\s+/);
  const lines: string[][] = [[]];
  let currentLineWidth = 0;

  for (const word of words) {
    const ww = ctx.measureText(word + " ").width;
    if (currentLineWidth + ww > maxWidth && lines[lines.length - 1].length > 0) {
      lines.push([word]);
      currentLineWidth = ww;
    } else {
      lines[lines.length - 1].push(word);
      currentLineWidth += ww;
    }
  }

  // Keep max 3 visible lines cleanly at bottom safe zone
  const visibleLines = lines.slice(-3);
  const lineH = fontSize * 1.32;
  const startY = h * 0.84 - (visibleLines.length - 1) * (lineH * 0.5);

  visibleLines.forEach((lineWords, li) => {
    const fullLine = lineWords.join(" ");
    const totalW = ctx.measureText(fullLine).width;
    let cursorX = (w - totalW) / 2;
    const ly = startY + li * lineH;

    lineWords.forEach((word) => {
      const isKey = keywords.some((kw) =>
        word.includes(kw) || kw.includes(word.replace(/[।,!?"'—]/g, ""))
      );
      const token = word + " ";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(8, fontSize * 0.24);
      ctx.strokeStyle = "#000000";
      ctx.strokeText(token, cursorX, ly);
      ctx.fillStyle = isKey ? "#FACC15" : "#FFFFFF";
      ctx.fillText(token, cursorX, ly);
      cursorX += ctx.measureText(token).width;
    });
  });

  ctx.restore();
}

export function renderStudioFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: RenderOptions
) {
  const {
    currentSec,
    scenes,
    shayanPalette = SHAYAN_PALETTE,
    reflectionPalette = REFLECTION_PALETTE,
    showSubtitles = true,
    isActingTest = false,
  } = opts;

  ctx.clearRect(0, 0, width, height);

  // Determine active scene & beat
  let activeScene = scenes[0];
  for (const sc of scenes) {
    if (currentSec >= sc.startSec && currentSec <= sc.endSec) {
      activeScene = sc;
      break;
    }
  }
  if (!activeScene && scenes.length > 0) {
    activeScene = scenes[scenes.length - 1];
  }

  let activeBeat: StoryBeat = activeScene.beats[0];
  for (const b of activeScene.beats) {
    if (currentSec >= b.startSec && currentSec <= b.endSec) {
      activeBeat = b;
      break;
    }
  }
  if (!activeBeat && activeScene.beats.length > 0) {
    activeBeat = activeScene.beats[activeScene.beats.length - 1];
  }

  // Camera transforms (mostly still, slow push-in on biggest lines, gentle pan on step)
  ctx.save();
  let camScale = 1;
  let camX = 0;
  let camY = 0;
  if (activeBeat.cameraAction === "slow_push_in") {
    const p = Math.max(
      0,
      Math.min(
        1,
        (currentSec - activeBeat.startSec) /
          Math.max(0.5, activeBeat.endSec - activeBeat.startSec)
      )
    );
    camScale = 1 + p * 0.085;
  } else if (activeBeat.cameraAction === "gentle_pan") {
    const p = Math.max(
      0,
      Math.min(
        1,
        (currentSec - activeBeat.startSec) /
          Math.max(0.5, activeBeat.endSec - activeBeat.startSec)
      )
    );
    camX = -p * 36;
  }

  ctx.translate(width / 2 + camX, height / 2 + camY);
  ctx.scale(camScale, camScale);
  ctx.translate(-width / 2, -height / 2);

  // ═══ 1. CEL-SHADED SCENE BACKGROUNDS ═══
  // নোট: সিনের অনুপাতে (fraction) হিসাব — টাইমলাইন স্কেল হলেও একই মুহূর্তে ঘটবে
  const relT = (frac: number) =>
    activeScene.startSec + (activeScene.endSec - activeScene.startSec) * frac;
  const isBlackout =
    activeScene.orderIndex === 3 && currentSec >= relT(0.885) && currentSec < activeScene.endSec;
  const isGreenClimax = activeScene.orderIndex === 4 || activeScene.backgroundType === "green_mirror_climax";

  // Room Base Wall (flat color)
  ctx.fillStyle = isBlackout
    ? "#050608"
    : isGreenClimax
      ? "#07140E"
      : "#161B29";
  ctx.fillRect(0, 0, width, height);

  if (!isBlackout) {
    // Hard-edged diagonal wall light beam (cel-shaded, NO gradient)
    drawCelPolygon(
      ctx,
      [
        [0, 0],
        [width * 0.72, 0],
        [width * 0.38, height * 0.68],
        [0, height * 0.68],
      ],
      isGreenClimax ? "#0D291C" : "#22293D"
    );

    // Stone floor
    drawCelPolygon(
      ctx,
      [
        [0, height * 0.66],
        [width, height * 0.66],
        [width, height],
        [0, height],
      ],
      isGreenClimax ? "#091711" : "#1C1A24",
      "#08090D",
      4
    );

    // Carved stone wall lines & occult rune markings
    ctx.strokeStyle = isGreenClimax ? "#15803D" : "#2D354C";
    ctx.lineWidth = 3;
    [0.18, 0.34, 0.5].forEach((ry) => {
      ctx.beginPath();
      ctx.moveTo(0, height * ry);
      ctx.lineTo(width, height * ry);
      ctx.stroke();
    });

    // Ancient Bloodstained Mirror (Scenes 1 & 4 & Acting Test)
    if (
      activeScene.backgroundType === "mirror_chamber" ||
      activeScene.backgroundType === "green_mirror_climax" ||
      isActingTest
    ) {
      const mx = isActingTest ? width * 0.72 : width * 0.68;
      const my = height * 0.33;
      const mw = width * 0.42;
      const mh = height * 0.38;

      // Mirror green toxic light beams in Scene 4
      if (isGreenClimax) {
        drawCelPolygon(
          ctx,
          [
            [mx - mw * 0.4, my - mh * 0.4],
            [mx + mw * 0.4, my - mh * 0.4],
            [width, height * 0.9],
            [0, height * 0.9],
          ],
          "#14532D"
        );
      }

      // Ornate Mirror Frame
      drawCelPolygon(
        ctx,
        [
          [mx - mw / 2 - 22, my - mh / 2 - 26],
          [mx + mw / 2 + 22, my - mh / 2 - 26],
          [mx + mw / 2 + 22, my + mh / 2 + 22],
          [mx - mw / 2 - 22, my + mh / 2 + 22],
        ],
        "#4B3621",
        "#08090D",
        5
      );
      // Mirror glass
      ctx.fillStyle = isGreenClimax ? "#166534" : "#25313E";
      ctx.fillRect(mx - mw / 2, my - mh / 2, mw, mh);
      ctx.strokeStyle = "#08090D";
      ctx.lineWidth = 4;
      ctx.strokeRect(mx - mw / 2, my - mh / 2, mw, mh);

      // Bloodstain streak on mirror frame
      drawCelPolygon(
        ctx,
        [
          [mx - mw / 2 + 12, my - mh / 2],
          [mx - mw / 2 + 44, my - mh / 2],
          [mx - mw / 2 + 28, my - mh / 2 + 92],
        ],
        "#991B1B"
      );

      // Reflection inside mirror!
      ctx.save();
      ctx.beginPath();
      ctx.rect(mx - mw / 2, my - mh / 2, mw, mh);
      ctx.clip();

      // 0:00 - 0:03 Fast-Cut Jitter on Mirror Reflection 180-degree head turn
      let mirrorJitterX = 0;
      let mirrorJitterY = 0;
      let turnProgress = 0;
      if (activeBeat.mirrorAction === "head_turn_180") {
        const p = Math.max(
          0,
          Math.min(1, (currentSec - activeBeat.startSec) / 1.8)
        );
        turnProgress = p;
        if (p > 0.2 && p < 0.95) {
          // Fast-cut jitter ONLY on mirror reflection at 0:00-0:03
          const f = Math.floor(currentSec * 24);
          mirrorJitterX = ((f % 3) - 1) * 7;
          mirrorJitterY = (((f + 1) % 3) - 1) * 5;
        }
      } else if (
        activeBeat.mirrorAction === "creepy_grin" ||
        activeBeat.mirrorAction === "green_glow_hands"
      ) {
        turnProgress = 1;
      }

      // Reflection shoulders
      drawCelPolygon(
        ctx,
        [
          [mx - 90 + mirrorJitterX, my + mh * 0.55],
          [mx + 90 + mirrorJitterX, my + mh * 0.55],
          [mx + 60 + mirrorJitterX, my + 24],
          [mx - 60 + mirrorJitterX, my + 24],
        ],
        reflectionPalette.coat,
        reflectionPalette.outline,
        4
      );
      drawCharacterHead(
        ctx,
        mx + mirrorJitterX,
        my - 36 + mirrorJitterY,
        (width / 1080) * 1.35,
        reflectionPalette,
        "happy",
        computeBlinkAmount(currentSec + 0.9),
        "REST",
        0,
        "camera",
        true,
        turnProgress > 0.6 ? -0.1 : 0,
        turnProgress
      );
      ctx.restore();
    }

    // Scene 2: Blood-red Occult Circle & 3 Stone Hearts
    if (
      activeScene.backgroundType === "ritual_circle_hearts" ||
      activeScene.backgroundType === "brazier_deduction"
    ) {
      const cx = width * 0.5;
      const cy = height * 0.74;
      // Blood circle
      ctx.beginPath();
      ctx.ellipse(cx, cy, width * 0.38, height * 0.08, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#B91C1C";
      ctx.lineWidth = 7;
      ctx.stroke();

      // 3 Stone Hearts (Black, Red, Ash-Grey)
      const hScale = width / 1080;
      drawStoneHeart(
        ctx,
        cx - width * 0.21,
        cy - 10,
        hScale * 1.45,
        "#18181B",
        "#09090B",
        "#050608"
      );
      drawStoneHeart(
        ctx,
        cx,
        cy + 16,
        hScale * 1.45,
        "#991B1B",
        "#450A0A",
        "#050608",
        true
      );
      // Hide ash heart on floor once Shayan picks it up to throw
      const ashPickedUp =
        activeScene.orderIndex === 3 && currentSec >= relT(0.346);
      if (!ashPickedUp) {
        drawStoneHeart(
          ctx,
          cx + width * 0.21,
          cy - 10,
          hScale * 1.45,
          "#9CA3AF",
          "#4B5563",
          "#050608"
        );
      }
    }

    // Scene 3: Brass Fire Brazier
    if (activeScene.backgroundType === "brazier_deduction") {
      const bx = width * 0.76;
      const by = height * 0.64;
      const flicker = Math.sin(currentSec * 16) * 8;
      // Cel-shaded flames (flat shapes, zero gradients)
      if (currentSec < relT(0.8615)) {
        drawCelPolygon(
          ctx,
          [
            [bx - 52, by],
            [bx - 24, by - 128 + flicker],
            [bx + 4, by - 72],
            [bx + 28, by - 142 - flicker],
            [bx + 54, by],
          ],
          "#EA580C",
          "#08090D",
          3.5
        );
        drawCelPolygon(
          ctx,
          [
            [bx - 28, by],
            [bx, by - 88 - flicker * 0.5],
            [bx + 28, by],
          ],
          "#FACC15"
        );
      }
      // Brazier bowl
      drawCelPolygon(
        ctx,
        [
          [bx - 64, by],
          [bx + 64, by],
          [bx + 44, by + 44],
          [bx - 44, by + 44],
        ],
        "#92400E",
        "#08090D",
        4
      );
    }
  }

  // ═══ 2. SHAYAN CHARACTER LAYER ═══
  const inAudioSilence = currentSec >= relT(0.9615) && currentSec < activeScene.endSec;
  const lipBase = sampleLipSync(
    activeBeat.spokenText,
    activeBeat.startSec,
    activeBeat.endSec,
    currentSec,
    activeBeat.expression,
    inAudioSilence
  );
  const lip = opts.lipOverride
    ? {
        ...lipBase,
        viseme: opts.lipOverride.viseme,
        jawOpen: opts.lipOverride.jawOpen,
        isSpeaking: opts.lipOverride.jawOpen > 0.05,
      }
    : lipBase;

  const shayanScale = (width / 1080) * 1.75;
  const shayanX =
    activeScene.orderIndex === 1
      ? width * 0.34
      : activeScene.orderIndex === 3
        ? width * 0.42
        : width * 0.48;
  const shayanY =
    activeScene.orderIndex === 1 ? height * 0.57 : height * 0.56;

  drawFullShayan(
    ctx,
    shayanX,
    shayanY,
    shayanScale,
    shayanPalette,
    activeBeat,
    currentSec,
    lip.viseme,
    lip.jawOpen,
    activeBeat.bodyAction === "bound_chair"
  );

  // Scene 4 Climax: Rotten Elongated White Mirror Hands grabbing Shayan's neck!
  if (activeBeat.mirrorAction === "green_glow_hands") {
    const reach = Math.min(1, (currentSec - activeBeat.startSec) / 0.55);
    drawRottenMirrorHands(
      ctx,
      shayanX,
      shayanY - 125 * shayanScale,
      reach,
      currentSec
    );
  }

  ctx.restore(); // end camera transform

  // ═══ 3. HUD / SCREEN TEXT / VIRAL GLITCH OVERLAYS ═══
  if (activeScene.screenText) {
    ctx.save();
    const isGlitch = activeScene.orderIndex === 4;
    const gx = isGlitch ? ((Math.floor(currentSec * 24) % 4) - 2) * 3 : 0;
    const ty = isGlitch ? height * 0.16 : height * 0.11;
    const maxW = width * 0.86;
    const wrapAt = (size: number) => {
      ctx.font = `900 ${size}px system-ui, sans-serif`;
      const words = String(activeScene.screenText).split(/\s+/);
      const ls: string[] = [];
      let cur = "";
      for (const w of words) {
        const test = cur ? cur + " " + w : w;
        if (ctx.measureText(test).width > maxW && cur) { ls.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) ls.push(cur);
      return ls;
    };
    let fs = Math.round(width * (isGlitch ? 0.045 : 0.036));
    let lines = wrapAt(fs);
    while (lines.length > 2 && fs > 18) { fs -= 2; lines = wrapAt(fs); }
    ctx.font = `900 ${fs}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#000000";
    const lh = Math.round(fs * 1.16);
    lines.forEach((ln, i) => {
      const y = ty + i * lh;
      ctx.strokeText(ln, width / 2 + gx, y);
      ctx.fillStyle = isGlitch ? "#EF4444" : "#FACC15";
      ctx.fillText(ln, width / 2 + gx, y);
    });
    ctx.restore();
  }

  // ═══ 4. BOLD SUBTITLES (THICK WHITE + DARK OUTLINE + YELLOW KEYWORDS) ═══
  if (showSubtitles && activeBeat.spokenText && !inAudioSilence) {
    drawSubtitles(
      ctx,
      width,
      height,
      activeBeat.spokenText,
      activeScene.subtitleKeywords
    );
  }
}
