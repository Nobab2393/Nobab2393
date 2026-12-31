// Frame renderer: pure function (episode, t) -> pixels. Camera follows the action, layers scroll with parallax,
// every character is rigged + lit by the same key light, subtitles are burned in (bold white, key words yellow).
import { V, clamp, lerp, rotV, sstep, vec, vnoise, fract, hash } from "./math";
import { Ctx, ENV, circle, capsule, shape, rrect, mix, ink, line } from "./cel";
import { ANK, CharId, Pose } from "./pose";
import { DESIGNS, FaceState, HeldFn, buildRig, drawCharacter, Rig } from "./character";
import { blinkAt, faceAt, lipAt } from "./face";
import { Episode, LIPS, camAt, gestureAt, moveAt, MoveState } from "./episode";
import { GROUND_Y, Cam, WorldState, drawAtmosphere, drawDesk, drawDocChair, drawForeground, drawPatChair, drawRoom, drawShadows, layer, propShadow } from "./world";

export const FW = 540;
export const FH = 960;
export interface RenderOpts {
  speechEnd?: Record<number, number>; // when TTS reports a line finished early, mouth closes then
  frame?: number; subtitles?: boolean; hideChars?: boolean;
}

// ---------- secondary motion: hair / gamcha / stethoscope / cloth follow the body a beat late ----------
function dragOf(ep: Episode, id: CharId, t: number): V {
  const X = (tt: number) => moveAt(ep.moves[id], id, tt);
  const dt = 0.03;
  const vel = (tt: number) => {
    const a = X(tt);
    const b = X(tt - dt);
    return { x: (a.x - b.x) / dt, y: (a.pose.hip.y - b.pose.hip.y) / dt };
  };
  const v0 = vel(t);
  let sx = 0;
  let sy = 0;
  let ws = 0;
  for (const off of [0.03, 0.07, 0.12, 0.18, 0.26]) {
    const w = Math.exp(-off / 0.13);
    const v = vel(t - off);
    sx += v.x * w;
    sy += v.y * w;
    ws += w;
  }
  const lx = sx / ws;
  const ly = sy / ws;
  const wob = Math.sin(t * 2.3 + (id === "doctor" ? 1 : 3)) * 0.6;
  return { x: clamp((lx - v0.x) * 0.07 - v0.x * 0.012 + 1.2 + wob, -22, 22), y: clamp((ly - v0.y) * 0.03, -8, 8) };
}

export interface CharFrame { id: CharId; rig: Rig; ms: MoveState; fs: FaceState; drag: V; held: { N?: string; F?: string }; }

export function charFrame(ep: Episode, id: CharId, t: number, opts: RenderOpts = {}): CharFrame {
  const d = DESIGNS[id];
  const ms = moveAt(ep.moves[id], id, t);
  const g = gestureAt(ep.gest[id], t);
  const seed = ep.seeds[id];
  const fo = faceAt(ep.faces[id], t);
  const face = { ...fo.face };
  // character habits (asymmetry: no mirror-symmetric mannequin faces)
  if (id === "doctor") {
    face.browRL += 0.07;
    face.smile += 0.03;
    face.skew += 0.08;
  } else {
    face.browRR -= 0.05;
    face.browAL += 0.06;
    face.tilt += 0.03;
  }
  face.browRL += vnoise(t * 0.7, seed) * 0.05;
  face.browRR += vnoise(t * 0.6, seed + 4) * 0.05;
  // lip-sync ONLY while this character speaks their own dialogue
  let mouth = { o: 0, w: 1, teeth: 0, env: 0 };
  let energy = 1;
  for (const l of ep.lines) {
    if (l.kind !== "dialogue" || l.who !== id) continue;
    if (t >= l.t0 - 0.05 && t <= l.t1 + 0.2) {
      const r = lipAt(LIPS[l.id], t, opts.speechEnd?.[l.id]);
      mouth = { o: r.v.o, w: r.v.w, teeth: r.v.teeth, env: r.env };
      energy = l.energy;
      break;
    }
  }
  const speaking = mouth.env > 0.05;
  const blinkExtra = ep.faces[id].filter((c) => ["shocked", "scared", "terrified", "sad", "pain"].includes(c.emo)).map((c) => c.t + 0.14);
  const blink = blinkAt(t, seed, blinkExtra);
  const look: [number, number] = [
    fo.look[0] + vnoise(t * 1.3, seed + 2) * 0.07,
    fo.look[1] + vnoise(t * 1.1, seed + 7) * 0.06 + (blink < 0.9 ? 0.05 : 0),
  ];
  // pose = move + gesture deltas + expression-driven head motion
  const pose: Pose = { ...ms.pose };
  pose.lean += g.d.lean;
  pose.tilt += g.d.tilt + face.tilt;
  pose.turn += g.d.turn;
  pose.shrug += g.d.shrug;
  pose.curl += g.d.curl;
  const nodPulse = speaking ? 0 : Math.pow(Math.max(0, Math.sin(t * 2.1 + seed * 3)), 12) * 2.2; // listener nods
  pose.headOff = vec(pose.headOff.x + g.d.hx - face.back, pose.headOff.y + g.d.hy + face.nod * 0.5 + nodPulse - (speaking ? mouth.o * energy * 1.4 : 0));
  if (speaking) pose.tilt += Math.sin(t * 5.3 + seed) * 0.025 * mouth.env;
  const rig = buildRig(d, pose, ms.face, ms.x, ms.groundY, g.N, g.F);
  const drag = dragOf(ep, id, t);
  return { id, rig, ms, fs: { face, look, blink, t, mouth, energy }, drag, held: ep.held(id, t) };
}

// ---------- held props ----------
const heldFn = (kind: string | undefined, t: number): HeldFn | undefined => {
  if (!kind) return undefined;
  if (kind === "pen")
    return (c, wr, hc, ang, S) => {
      const dir = vec(Math.cos(ang), Math.sin(ang));
      const a = vec(hc.x - dir.x * 12 * S, hc.y - dir.y * 12 * S - 3);
      const b = vec(hc.x + dir.x * 20 * S, hc.y + dir.y * 20 * S + 5);
      shape(c, capsule(a, b, 2.6, 1.8), { fill: "#2a3a90", shade: "#1a2060", shift: 1.5, outline: "#12123a", lw: 1.2 });
      c.fillStyle = "#e9c46a";
      c.beginPath();
      c.arc(b.x, b.y, 1.6, 0, 7);
      c.fill();
    };
  return (c, wr, hc, ang, S) => {
    c.save();
    c.translate(hc.x, hc.y);
    c.rotate(ang - Math.PI / 2);
    shape(c, rrect(-15, -3, 30, 41, 2), { fill: "#fffaf0", shade: "#d6d0ea", shift: 4, outline: "#6a6580", lw: 1.6 });
    for (let k = 0; k < 5; k++) {
      c.fillStyle = "#8a85a0";
      c.fillRect(-11, 4 + k * 6.5, 22 - (k === 4 ? 10 : 0), 1.7);
    }
    c.fillStyle = "#d6463f";
    c.fillRect(2, 28, 11, 6);
    c.restore();
    void t;
  };
};

// ---------- subtitles ----------
const norm = (w: string) => w.replace(/[।?!,.…—\-"]+/g, "").toLowerCase();
function subtitles(c: Ctx, ep: Episode, t: number) {
  const active = ep.lines.filter((l) => t >= l.t0 - 0.05 && t <= l.t1 + 0.3);
  if (!active.length) return;
  const l = active[active.length - 1];
  const fade = sstep((t - (l.t0 - 0.05)) / 0.1) * (1 - sstep((t - (l.t1 + 0.1)) / 0.2));
  const words = l.text.split(/\s+/);
  c.save();
  c.globalAlpha = fade;
  c.font = '700 27px "Hind Siliguri","Noto Sans Bengali","Nirmala UI",sans-serif';
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  const maxW = FW - 56;
  const lines: string[][] = [[]];
  let cur = 0;
  const sp = c.measureText(" ").width;
  for (const w of words) {
    const wd = c.measureText(w).width;
    if (cur + wd > maxW && lines[lines.length - 1].length) {
      lines.push([]);
      cur = 0;
    }
    lines[lines.length - 1].push(w);
    cur += wd + sp;
  }
  const lh = 36;
  const y0 = FH * 0.905 - (lines.length - 1) * lh;
  const label = l.kind === "vo" ? "নারেটর (VO)" : l.who === "doctor" ? "ডাক্তার" : "রোগী";
  c.font = '700 14px "Hind Siliguri",sans-serif';
  const lw = c.measureText(label).width + 22;
  c.fillStyle = l.kind === "vo" ? "rgba(120,70,200,0.92)" : l.who === "doctor" ? "rgba(40,110,200,0.92)" : "rgba(30,150,120,0.92)";
  c.beginPath();
  c.roundRect(FW / 2 - lw / 2, y0 - lh - 12, lw, 22, 11);
  c.fill();
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.fillText(label, FW / 2, y0 - lh + 4);
  c.font = '700 27px "Hind Siliguri","Noto Sans Bengali","Nirmala UI",sans-serif';
  c.textAlign = "left";
  lines.forEach((ln, i) => {
    const lwid = ln.reduce((s, w) => s + c.measureText(w).width, 0) + sp * (ln.length - 1);
    let x = FW / 2 - lwid / 2;
    const y = y0 + i * lh;
    for (const w of ln) {
      const key = l.key.some((k) => norm(k) === norm(w));
      c.lineWidth = 7;
      c.lineJoin = "round";
      c.strokeStyle = "rgba(22,8,34,0.95)";
      c.strokeText(w, x, y);
      c.fillStyle = key ? "#ffd83a" : "#ffffff";
      c.fillText(w, x, y);
      x += c.measureText(w).width + sp;
    }
  });
  c.restore();
}

function endCard(c: Ctx, ep: Episode, t: number) {
  const k = sstep((t - (ep.duration - 3.0)) / 1.2);
  if (k <= 0) return;
  c.save();
  c.fillStyle = `rgba(30,12,44,${0.88 * k})`;
  c.fillRect(0, 0, FW, FH);
  c.globalAlpha = k;
  c.textAlign = "center";
  c.fillStyle = "#ffd83a";
  c.font = '700 64px "Hind Siliguri",sans-serif';
  c.lineWidth = 8;
  c.strokeStyle = "#1a0a26";
  c.strokeText("সমাপ্ত", FW / 2, FH / 2 - 10);
  c.fillText("সমাপ্ত", FW / 2, FH / 2 - 10);
  c.fillStyle = "#fff";
  c.font = '700 24px "Hind Siliguri",sans-serif';
  c.fillText(ep.title, FW / 2, FH / 2 + 38);
  c.fillStyle = "#cdb9f0";
  c.font = '500 16px "Hind Siliguri",sans-serif';
  c.fillText(ep.subtitle, FW / 2, FH / 2 + 66);
  c.restore();
}

// ---------- MAIN ----------
export function renderFrame(c: Ctx, ep: Episode, t: number, o: RenderOpts = {}) {
  const W = FW;
  const H = FH;
  const camBase = camAt(ep.shots, t);
  let sx = 0;
  let sy = 0;
  for (const s of ep.shakes) {
    const dt = t - s.t;
    if (dt >= 0 && dt < s.dur) {
      const a = s.amp * Math.exp(-dt * 7);
      sx += Math.sin(dt * 71) * a;
      sy += Math.cos(dt * 83) * a * 0.8;
    }
  }
  const cam: Cam = { x: camBase.x + sx / camBase.z, y: camBase.y + sy / camBase.z, z: camBase.z };
  const ws: WorldState = ep.world(t);
  c.save();
  c.fillStyle = "#2a1636";
  c.fillRect(0, 0, W, H);
  drawRoom(c, ws, cam, W, H);

  const doc = charFrame(ep, "doctor", t, o);
  const pat = charFrame(ep, "patient", t, o);

  layer(c, cam, W, H, 1, () => {
    // ground shadows (cast away from the key light, contact shadows follow every foot)
    propShadow(c, ws.docChairX - 20, 44, 0.26);
    propShadow(c, ws.patChairX - 30, 46, 0.26);
    propShadow(c, 520, 150, 0.3);
    for (const ch of [doc, pat]) {
      const r = ch.rig;
      const foot = (p: V) => ({ p, lift: Math.max(0, GROUND_Y - p.y - ANK * r.S * 0.9) });
      drawShadows(c, { x: r.rootX, shadowCenter: r.hipC.x, spread: ch.ms.seated ? 72 : 58, foots: [foot(r.ankN), foot(r.ankF)], k: r.shadowK });
    }
    drawDocChair(c, ws);
    drawCharacter(c, doc.rig, { t, drag: doc.drag, lit: 0.12, face: doc.fs, heldN: heldFn(doc.held.N, t), heldF: heldFn(doc.held.F, t) });
    drawDesk(c, ws, t);
    drawPatChair(c, ws);
    // patient: lit more when near the window beam, darker deep in the room
    const lit = clamp(0.1 + (pat.rig.rootX - 180) * -0.0004, -0.2, 0.2);
    drawCharacter(c, pat.rig, { t, drag: pat.drag, lit, face: pat.fs, heldN: heldFn(pat.held.N, t), heldF: heldFn(pat.held.F, t) });
  });
  drawForeground(c, ws, cam, W, H);
  drawAtmosphere(c, t, W, H, o.frame ?? Math.floor(t * 24));
  if (o.subtitles !== false) subtitles(c, ep, t);
  endCard(c, ep, t);
  c.restore();
}
void lerp; void rotV; void fract; void hash; void circle; void mix; void ink; void line; void ENV;
