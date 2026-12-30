/* eslint-disable @typescript-eslint/no-explicit-any */
// Character sheet + movement test (shown before the full video)
import { clamp, ease, seg, setLight, expr, lerp, TAU, OUT, FKey } from "./core";
import { Ctx } from "./rig";
import { actor, walkCycle, idlePose, G, LOOKS, WalkStyle } from "./anim";
import { W, H, GY, FONT, Cam, beginCam, haatBack, haatCrowdMid, haatFront, grade, sparkText } from "./world";
import { goatA } from "./scenes1";

function label(ctx: Ctx, text: string, x: number, y: number, size = 28, col = "#2a1f33") {
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore();
}
const FACES: [string, string][] = [["smug", "স্মাগ"], ["shock", "শক"], ["fear", "ভয়"], ["sad", "দুঃখ"], ["cry", "কান্না"], ["angry", "রাগ"], ["joy", "হাসি"], ["disgust", "ঘৃণা"]];

/** landscape 1600x1000 character sheet — front / side / back + face states, alive (breathing, blinking) */
export function drawSheet(ctx: Ctx, t: number) {
  setLight(1, 0.7);
  ctx.save();
  ctx.fillStyle = "#f7e9bd"; ctx.fillRect(0, 0, 1600, 1000);
  ctx.fillStyle = "#eed9a0"; for (let i = 0; i < 20; i++) ctx.fillRect(0, i * 52, 1600, 2);
  label(ctx, "ক্যারেক্টার শিট — ১৫ লাখ টাকার ছাগল কাণ্ড", 800, 40, 40);
  const views: [string, number, boolean][] = [["সামনে", 0, false], ["পাশে", 1, false], ["পেছনে", 0.3, true]];
  const chars: [string, string, number][] = [["ifat", "ইফাত — দ্য ক্লাউট-চেজার", 60], ["matiur", "মতিউর সাহেব — দ্য ব্যুরোক্র্যাট", 600]];
  chars.forEach(([id, name, x0]) => {
    label(ctx, name, x0 + 240, 90, 28);
    views.forEach(([vn, yaw, back], i) => {
      const x = x0 + 70 + i * 170;
      actor(ctx, id, { ...idlePose(t + i, i), x, ground: 520, scale: 0.78, yaw, back, shades: id === "ifat" ? "on" : "none", facing: 1 }, { t, keys: [[0, id === "ifat" ? "smug" : "worry"]], seed: i + 1 });
      label(ctx, vn, x, 548, 22);
    });
    // face states (heads only, close-ups)
    FACES.forEach(([f, bn], i) => {
      const cx = x0 + 40 + (i % 4) * 130, cy = 620 + Math.floor(i / 4) * 150; const s = 0.9;
      ctx.save(); ctx.beginPath(); ctx.roundRect(cx - 58, cy - 62, 116, 130, 18); ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.clip();
      actor(ctx, id, { x: cx - 4, ground: cy + 385 * s - 10, scale: s, yaw: 0.35, facing: 1, shades: id === "ifat" && f === "smug" ? "up" : "none", ...idlePose(t, 3) }, { t, face: (() => { const k = (Math.sin(t * 1.3 + i) + 1) * 0.08 + 0.92; return expr(f, k); })(), seed: i });
      ctx.restore(); label(ctx, bn, cx, cy + 82, 20);
    });
  });
  // the goat
  label(ctx, "ছাগল — দ্য রিয়েল G.O.A.T", 1330, 90, 28);
  goatA(ctx, { x: 1110, ground: 520, scale: 0.78, t, keys: [[0, "smug"]], chew: t, swing: Math.sin(t * 2) * 0.1 });
  goatA(ctx, { x: 1470, ground: 520, scale: 0.78, facing: -1, t, keys: [[0, "laugh"]], tag: "cuffs", laugh: 1, bounce: Math.sin(t * 22) * 0.4, chew: 0, seed: 3 });
  label(ctx, "ছাগল (দামের ট্যাগ)", 1170, 548, 22); label(ctx, "ফাইনাল সিন (হাতকড়া)", 1440, 548, 22);
  FACES.slice(0, 8).forEach(([f, bn], i) => {
    const cx = 1150 + (i % 4) * 110, cy = 620 + Math.floor(i / 4) * 150;
    ctx.save(); ctx.beginPath(); ctx.roundRect(cx - 54, cy - 60, 108, 124, 16); ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.clip();
    goatA(ctx, { x: cx - 78, ground: cy + 140, scale: 0.55, t, keys: [[0, f]], chew: 0, tag: "none", seed: i });
    ctx.restore(); label(ctx, bn, cx, cy + 80, 20);
  });
  // extras strip
  ["oldman", "farmer", "clerk", "investigator", "peon", "reporterF", "reporterM"].forEach((id, i) => {
    actor(ctx, id, { ...idlePose(t + i, i), x: 160 + i * 215, ground: 990, scale: 0.3, yaw: 0.5, facing: 1 }, { t, keys: [[0, ["pleased", "smug", "worry", "sly", "bored", "think", "joy"][i]]], seed: i + 20 });
  });
  ctx.restore();
}

const TEST_STYLES: [WalkStyle, string][] = [["normal", "স্বাভাবিক হাঁটা"], ["strut", "ফুটানি স্ট্রাট"], ["sad", "দুঃখী ধীর হাঁটা"], ["angry", "রাগী দ্রুত হাঁটা"], ["sneak", "চুপিসারে টিপটো"], ["heavy", "ভারী বোঝা বহন"]];
const SEG = 3.6;
/** vertical movement test: gait styles, jump with anticipation/squash, goat walk, parallax crowd */
export function sceneMoveTest(ctx: Ctx, t: number) {
  setLight(1, 0.8);
  const tt = t % (SEG * TEST_STYLES.length);
  const loops = Math.floor(t / (SEG * TEST_STYLES.length));
  // distance travelled: integrate per style (walk 2.4s + action 1.2s)
  const scale = 1.5;
  let dist = loops * 9999; let acc = 0;
  const WALK = 2.4;
  let idx = Math.min(TEST_STYLES.length - 1, Math.floor(tt / SEG));
  for (let i = 0; i < idx; i++) acc += walkCycle(1, TEST_STYLES[i][0]).speed * scale * WALK;
  const lt_ = tt - idx * SEG;
  const style = TEST_STYLES[idx][0];
  const w = walkCycle(Math.min(lt_, WALK), style, "test-" + idx);
  const walking = lt_ < WALK;
  const x = dist + acc + w.speed * scale * Math.min(lt_, WALK);
  const cam: Cam = { x: x + 60, y: 960, z: 1.1, shake: 0 };
  beginCam(ctx, cam, t);
  haatBack(ctx, cam, t, {});
  haatCrowdMid(ctx, cam, t);
  // jump / gesture during the "action" part
  let pose: any;
  let lift = 0, squash = 0;
  if (walking) pose = { ...w.pose };
  else {
    const a = lt_ - WALK; // 0..1.2
    const crouch = ease(seg(a, 0, 0.28)), air = seg(a, 0.28, 0.82), land = seg(a, 0.82, 1.2);
    if (a < 0.28) pose = { ...idlePose(t, 1), lL: [0.9 * crouch, 1.8 * crouch], lR: [0.9 * crouch, 1.8 * crouch], aL: [-0.6 * crouch, 0.4], aR: [-0.6 * crouch, 0.4], lean: 0.25 * crouch, squash: crouch * 0.8 };
    else if (a < 0.82) { lift = Math.sin(air * Math.PI) * 190; pose = { ...idlePose(t, 1), lL: [-0.35, 0.9], lR: [0.45, 0.6], aL: [2.5, 0.4], aR: [2.5, 0.4], handL: "open", handR: "open", lean: -0.05, squash: -0.6 * Math.sin(air * Math.PI) }; }
    else { const k = 1 - land; pose = { ...idlePose(t, 1), lL: [0.7 * k, 1.5 * k], lR: [0.7 * k, 1.5 * k], aL: [0.6 * k, 0.5], aR: [0.6 * k, 0.5], lean: 0.18 * k, squash: Math.sin(Math.min(1, land * 2.4) * Math.PI) * 0.9 * (1 - land * 0.3) }; }
    pose.lift = lift;
  }
  const look = idx === 5 ? "matiur" : "ifat";
  const hold = idx === 5 && walking ? { aL: [1.25, 1.35], aR: [1.3, 1.4], handL: "open", handR: "open", lean: -0.14 } : {};
  const emo: FKey[] = [[0, ["pleased", "smug", "sad", "angry", "sly", "dread"][idx]]];
  const j: any = actor(ctx, look, { ...pose, ...hold, x, ground: GY, scale, facing: 1, yaw: 0.5, shades: idx === 1 ? "on" : "none" }, { t, keys: emo, seed: idx });
  if (idx === 5 && walking) { ctx.fillStyle = "#c49a5a"; const bx = (j.handL.x + j.handR.x) / 2 + 22, by = (j.handL.y + j.handR.y) / 2 + 6; ctx.fillRect(bx - 66, by - 44, 132, 96); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.strokeRect(bx - 66, by - 44, 132, 96); }
  // the goat trots behind with a real gait
  const gw = t * 3.0;
  goatA(ctx, { x: x - 300 + Math.sin(t * 0.4) * 30, scale: 0.9, t, walk: gw, moving: 1, chew: t, keys: [[0, "smug"]], seed: 3, ground: GY - 30, tag: "price" });
  haatFront(ctx, cam, t);
  ctx.restore();
  grade(ctx, "#ffe0a8", 0.2);
  // HUD
  ctx.save(); ctx.fillStyle = "rgba(15,8,25,0.75)"; ctx.beginPath(); ctx.roundRect(60, 150, 960, 110, 26); ctx.fill(); ctx.restore();
  label(ctx, "মুভমেন্ট টেস্ট • " + (walking ? TEST_STYLES[idx][1] : "লাফ + ল্যান্ডিং স্কোয়াশ"), 540, 205, 38, "#ffe14a");
  void sparkText; void W; void H; void TAU; void lerp; void clamp; void G; void LOOKS; void grade; void expr;
}
