import { CharDef, Pose, drawCharacter, drawContactShadows, drawFaceTile, Sec } from "./rig";
import { ex, EXPR, NEUTRAL, Face, blinkAt } from "./face";
import { idleLoco, gaitPose, basePose, WALK, STRUT, SLOW, RUN, cycleLen, BUYER, SK1, SK2, blendLoco, mkHand } from "./motion";
import { castShadows } from "./shadow";
import { clamp, sstep, lerp } from "./util";
import { ANK } from "./rig";

const SEC0: Sec = { tuft: 0, bag: 0, scarf: 0, hem: 0, wind: 0 };

export function drawActorSimple(c: CanvasRenderingContext2D, d: CharDef, p: Pose, f: Face, t: number, sec: Sec = SEC0, scale = 1.1) {
  castShadows(c, 0.28, "#2a1840", (s) => drawCharacter(s, d, p, f, { pass: "shadow", time: t, blink: 0, sec, scale }));
  drawContactShadows(c, d, p, scale);
  drawCharacter(c, d, p, f, { pass: "body", time: t, blink: blinkAt(t, d.id.length * 7.3), sec, scale });
}

export const SHEET_W = 1600;
export const SHEET_H = 900;

const FACES: [string, string][] = [
  ["neutral", "idle"], ["joy", "joy"], ["angry", "angry"], ["shock", "shock"],
  ["sad", "sad"], ["greed", "greed"], ["deadpan", "deadpan"], ["smirk", "smirk"],
];

export function renderSheet(c: CanvasRenderingContext2D, d: CharDef, t: number) {
  c.clearRect(0, 0, SHEET_W, SHEET_H);
  const bg = c.createLinearGradient(0, 0, 0, SHEET_H);
  bg.addColorStop(0, "#fff4d6");
  bg.addColorStop(1, "#ffe3a8");
  c.fillStyle = bg;
  c.fillRect(0, 0, SHEET_W, SHEET_H);
  c.fillStyle = "#3a2418";
  c.font = "800 44px 'Noto Sans Bengali', sans-serif";
  c.textAlign = "left";
  c.fillText(d.name, 40, 70);
  c.font = "600 22px sans-serif";
  c.fillStyle = "#7a5a3a";
  c.fillText("FRONT · SIDE · BACK  /  FACE STATES  —  cel-shaded, one light from upper-left", 40, 104);
  // ground bands
  c.fillStyle = "#e9c98a";
  c.fillRect(0, 805, 840, 6);
  const views: ("front" | "side" | "back")[] = ["front", "side", "back"];
  const scale = 0.82;
  views.forEach((v, i) => {
    const x = 160 + i * 270;
    const idle = idleLoco(t, d.legScale, v === "side" ? "side" : "front", i);
    const p = basePose(x + (v === "side" ? 0 : 0), 805, v === "back" ? 1 : 1, v, idle);
    const f = ex("smile", 0.8, { yaw: 0.75 });
    drawActorSimple(c, d, p, f, t + i, SEC0, scale);
    c.fillStyle = "#7a5a3a";
    c.font = "700 22px sans-serif";
    c.textAlign = "center";
    c.fillText(v.toUpperCase(), x, 850);
  });
  // face states
  FACES.forEach(([name, label], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 1000 + col * 160;
    const y = 300 + row * 280;
    c.fillStyle = "rgba(255,255,255,0.55)";
    c.beginPath();
    c.roundRect(x - 74, y - 100, 148, 220, 20);
    c.fill();
    const f = ex(name, 1, { yaw: 0.35 });
    const k = Math.sin(t * 0.8 + i) * 0.5 + 0.5;
    void k;
    drawFaceTile(c, d, f, blinkAt(t, i * 3.1 + 1), t + i, x, y - 10, 0.7, false, SEC0);
    c.fillStyle = "#3a2418";
    c.font = "700 20px sans-serif";
    c.textAlign = "center";
    c.fillText(label.toUpperCase(), x, y + 108);
  });
  void EXPR;
  void NEUTRAL;
}

// ───────────── MOVEMENT TEST ─────────────
export const MT_W = 1600;
export const MT_H = 1300;

function jumpPose(u: number, leg: number) {
  const stand = idleLoco(0, leg, "side", 0);
  // anticipation -> action -> follow-through
  let h = stand.h;
  let lift = 0;
  let lean = 0.02;
  let tuck = 0;
  let arms = 0; // -1 back, +1 up
  if (u < 0.2) {
    const s = sstep(u / 0.2);
    h = stand.h - 80 * s;
    lean = 0.02 + 0.3 * s;
    arms = -s;
  } else if (u < 0.75) {
    const s = (u - 0.2) / 0.55;
    lift = Math.sin(Math.PI * s) * 190;
    h = stand.h - 80 * (1 - sstep(s * 5)) + 12;
    tuck = Math.sin(Math.PI * clamp(s * 1.1));
    lean = lerp(0.3, 0.05, sstep(s));
    arms = lerp(-1, 1, sstep(s * 2));
  } else if (u < 0.9) {
    const s = sstep((u - 0.75) / 0.15);
    h = stand.h - 95 * Math.sin(Math.PI * s * 0.9);
    lean = 0.25 * s;
    arms = 0.5 * (1 - s);
  } else {
    const s = sstep((u - 0.9) / 0.1);
    h = stand.h - 20 * (1 - s);
    lean = 0.05 * (1 - s);
  }
  const base = idleLoco(0, leg, "side", 0);
  const fL = { x: 24 + tuck * 40, y: -ANK - tuck * 90 - (u > 0.2 && u < 0.75 ? 25 : 0), a: tuck * 0.5 };
  const fR = { x: -20 + tuck * 60, y: -ANK - tuck * 75 - (u > 0.2 && u < 0.75 ? 25 : 0), a: tuck * 0.6 };
  const hand = mkHand({ x: 20 + arms * 40, y: 160 - arms * 170, curl: 0.2, spread: 0.6 });
  return { loco: { ...base, h, lean, fL, fR, hL: hand, hR: { ...hand, x: hand.x - 20 }, headTilt: -0.04 * arms }, lift };
}

export function renderMoveTest(c: CanvasRenderingContext2D, t: number) {
  c.clearRect(0, 0, MT_W, MT_H);
  c.fillStyle = "#fff0cf";
  c.fillRect(0, 0, MT_W, MT_H);
  const lanes = [
    { name: "WALK  (heel-to-toe, opposite arm swing)", g: WALK, speed: 300, face: "smile" },
    { name: "PROUD STRUT  (chest out)", g: STRUT, speed: 270, face: "smirk" },
    { name: "SLOW SAD WALK", g: SLOW, speed: 130, face: "sad" },
    { name: "RUN  (both feet leave the ground)", g: RUN, speed: 640, face: "fear" },
    { name: "JUMP  (crouch → airborne → landing squash)", g: null, speed: 0, face: "joy" },
  ];
  const laneH = MT_H / lanes.length;
  const d = BUYER;
  lanes.forEach((ln, i) => {
    const gy = i * laneH + laneH - 30;
    c.fillStyle = i % 2 ? "#ffe6b3" : "#ffdca0";
    c.fillRect(0, i * laneH, MT_W, laneH);
    c.fillStyle = "#d9a85a";
    c.fillRect(0, gy + 4, MT_W, 6);
    // scrolling ground ticks prove the feet are planted
    const period = 1400;
    const dist = ln.speed * t;
    c.fillStyle = "#b98a3e";
    for (let x = -((dist % 90) + 90); x < MT_W + 90; x += 90) c.fillRect(x, gy + 16, 40, 5);
    c.fillStyle = "#6b4a2a";
    c.font = "700 22px sans-serif";
    c.textAlign = "left";
    c.fillText(ln.name, 24, i * laneH + 32);
    const cx = 800;
    let p: Pose;
    let sec: Sec = SEC0;
    if (ln.g) {
      const ph = (dist * ln.g.duty) / (2 * ln.g.S * d.legScale);
      const lo = gaitPose(ph, ln.g, d.legScale, t);
      p = basePose(cx, gy, 1, "side", lo);
      sec = { ...SEC0, bag: -ln.speed / 900, tuft: -ln.speed / 2600, scarf: ln.speed / 3000 };
      void cycleLen;
      void period;
    } else {
      const u = (t % 2.4) / 2.4;
      const jp = jumpPose(u, d.legScale);
      p = basePose(cx, gy, 1, "side", jp.loco);
      p.lift = jp.lift;
      sec = { ...SEC0, bag: u > 0.2 && u < 0.75 ? 0.15 : 0 };
    }
    // squash/stretch is baked into the pose (knees bend, torso leans)
    const f = ex(ln.face, 0.8, { yaw: 0.6 });
    drawActorSimple(c, d, p, f, t, sec, 0.3);
  });
  void SK1;
  void SK2;
  void blendLoco;
}
