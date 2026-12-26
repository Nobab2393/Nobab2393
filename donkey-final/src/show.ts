// ───────── THE DIRECTOR: runs a Script — tracks, lip sync, camera, cutaways, subtitles, sound ─────────
import { AudioEngine } from './audio';
import { R, fill, stroke, cel, ell, rrect, limb } from './draw';
import { Expr, Look, VIS, expr, EXKEYS, drawHead } from './face';
import { visemeAt } from './lipsync';
import { Performer } from './performer';
import { RATUL_FIT, RATUL_LOOK } from './rig';
import { ARM, BODY, CAM, CamP, HEAD, Key, Line, Script, TXT } from './script';
import { FONT } from './screen';
import { GY, World, layer, poolLevel, micXY } from './world';
import { Spring, backOut, clamp, easeOut, ik2, mulberry32, noise, sat } from './util';

type Ctx = CanvasRenderingContext2D;

// ───────── audience members (reaction shots) ─────────
interface Ph { d: number; e: string; a: string }
const CUES: Record<string, Ph[][]> = {
  giggle: [
    [{ d: 0.05, e: 'grin', a: 'mouth' }],
    [{ d: 0.15, e: 'curious', a: 'still' }, { d: 0.55, e: 'smug', a: 'still' }],
    [{ d: 0.1, e: 'laugh', a: 'bounce' }],
    [{ d: 0.2, e: 'grin', a: 'bounce' }],
    [{ d: 0.3, e: 'smirk', a: 'mouth' }],
  ],
  chuckle: [
    [{ d: 0.1, e: 'smirk', a: 'still' }],
    [{ d: 0.25, e: 'grin', a: 'still' }],
    [{ d: 0.0, e: 'laugh', a: 'bounce' }],
    [{ d: 0.3, e: 'curious', a: 'still' }, { d: 0.6, e: 'grin', a: 'still' }],
    [{ d: 0.15, e: 'laugh', a: 'mouth' }],
  ],
  wait: [
    [{ d: 0.0, e: 'grin', a: 'still' }, { d: 0.5, e: 'curious', a: 'still' }],
    [{ d: 0.1, e: 'think', a: 'still' }],
    [{ d: 0.0, e: 'excited', a: 'still' }, { d: 0.55, e: 'dazed', a: 'still' }],
    [{ d: 0.2, e: 'curious', a: 'still' }],
    [{ d: 0.0, e: 'smug', a: 'still' }, { d: 0.45, e: 'deadpan', a: 'still' }],
  ],
  bigLaugh: [
    [{ d: 0.0, e: 'gasp', a: 'mouth' }, { d: 0.35, e: 'laugh', a: 'bounce' }],
    [{ d: 0.0, e: 'shock', a: 'still' }, { d: 0.55, e: 'laugh', a: 'bounce' }],
    [{ d: 0.0, e: 'gasp', a: 'mouth' }, { d: 0.25, e: 'cheer', a: 'clap' }],
    [{ d: 0.1, e: 'shock', a: 'still' }, { d: 0.4, e: 'laugh', a: 'spray' }],
    [{ d: 0.0, e: 'wince', a: 'face' }, { d: 0.5, e: 'laugh', a: 'face' }],
  ],
};
const MEMBER_LOOKS: Look[] = [
  { skin: '#e0a67c', skinShade: '#bf8159', hair: '#2a1a3a', hairShade: '#150c20', style: 'bob' },
  { skin: '#b97a52', skinShade: '#965a38', hair: '#2b2b30', hairShade: '#16161a', style: 'bald', stubble: 0.3 },
  { skin: '#c58a5c', skinShade: '#a26a42', hair: '#222222', hairShade: '#101010', style: 'cap', capCol: '#e0463d' },
  { skin: '#8f5a38', skinShade: '#6e4128', hair: '#14101a', hairShade: '#08060c', style: 'curly', stubble: 0.14 },
  { skin: '#d9a07a', skinShade: '#b67a58', hair: '#5a2e1e', hairShade: '#33190f', style: 'long' },
];
const SHIRTS = ['#7a4aa8', '#2f7f9a', '#d6613a', '#3f8a52', '#c0405e'];

class Member {
  ex: Expr = expr('neutral');
  exT: Expr = expr('neutral');
  action = 'still';
  blinkPh = -1;
  nextBlink: number;
  cueT = 0;
  phases: Ph[] = [];
  laugh = 0;
  constructor(public i: number, public look: Look, public x: number, public rnd: () => number) {
    this.nextBlink = 0.5 + rnd() * 2;
  }
  start(phases: Ph[]) {
    this.phases = phases;
    this.cueT = 0;
    this.action = 'still';
  }
  update(dt: number) {
    this.cueT += dt;
    for (const p of this.phases) if (this.cueT >= p.d) { this.exT = expr(p.e); this.action = p.a; }
    const k = 1 - Math.exp(-dt * 9);
    for (const key of EXKEYS) this.ex[key] += (this.exT[key] - this.ex[key]) * k;
    this.laugh += ((this.action === 'bounce' || this.action === 'spray' || (this.action === 'face' && this.ex.happy > 0.4) ? 1 : 0.0) - this.laugh) * (1 - Math.exp(-dt * 6));
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkPh < 0) { this.blinkPh = 0; this.nextBlink = 1.6 + this.rnd() * 2.2; }
    if (this.blinkPh >= 0) { this.blinkPh += dt / 0.2; if (this.blinkPh >= 1) this.blinkPh = -1; }
  }
  blink() {
    if (this.blinkPh < 0) return 0;
    const u = this.blinkPh;
    return u < 0.28 ? u / 0.28 : u < 0.45 ? 1 : 1 - (u - 0.45) / 0.55;
  }
}

interface Puff { x: number; y: number; vx: number; vy: number; life: number; r: number; kind: number }

export class ShowScene {
  script: Script;
  audio: AudioEngine | null;
  P: Performer;
  W: World;
  t = 0;
  real = 0;
  ptr: Record<string, number> = {};
  camS = { x: new Spring(0), y: new Spring(0), z: new Spring(1) };
  camP: CamP = CAM.wide;
  shake = 0;
  cutCue: string | null = null;
  cutUntil = 0;
  cutT = 0;
  members: Member[];
  caption = '';
  title = false;
  titleT = 0;
  ended = false;
  endT = 0;
  puffs: Puff[] = [];
  scribble = 0;
  reachT = 0;
  reachW = 0;
  lightT = 1;
  curLine: Line | null = null;
  lastLineId = '';
  stall = 0;
  spray: Puff[] = [];
  rnd = mulberry32(99);
  micGlow = 0;

  constructor(script: Script, audio: AudioEngine | null) {
    this.script = script;
    this.audio = audio;
    this.P = new Performer(RATUL_LOOK, RATUL_FIT, 125, 3);
    this.W = new World();
    const r = mulberry32(5);
    this.members = MEMBER_LOOKS.map((lk, i) => new Member(i, lk, 130 + i * 205, r));
    for (const k of ['body', 'armL', 'armR', 'head', 'face', 'prop', 'move', 'cam', 'ev']) this.ptr[k] = 0;
    this.P.snap({ yaw: 1.25 });
    this.P.placeFeet();
    this.P.onStep = (_f, sp) => audio?.sfx('step', 0.6 + Math.min(1, sp / 200) * 0.6);
    this.W.onSlam = () => audio?.sfx('slam');
    this.W.setScreen('logo');
    // first keys at t=0 are applied immediately
    this.processKeys(0);
    for (let i = 0; i < 90; i++) { this.P.update(1 / 60); this.W.update(1 / 60); }
    this.camS.z.x = 1;
    audio?.setMusic(0);
  }

  private armPre(side: 'l' | 'r', k: Key) {
    const a = ARM[k.n];
    if (!a) return;
    const P = this.P;
    const q = side;
    P.setTarget({ [q + 'x']: a.x, [q + 'y']: a.y, [q + 'z']: a.z, [q + 'Elb']: a.elb, [q + 'Curl']: a.curl, [q + 'Point']: a.point, [q + 'Spread']: a.spread, [q + 'Free']: a.free });
    P.om[side === 'l' ? 'armL' : 'armR'] = 11 * (k.w || 1);
  }

  private processKeys(dt: number) {
    void dt;
    const S = this.script, t = this.t, P = this.P;
    const adv = (name: string, arr: Key[], fn: (k: Key) => void) => {
      let i = this.ptr[name];
      while (i < arr.length && arr[i].t <= t) fn(arr[i++]);
      this.ptr[name] = i;
    };
    // keys are authored unsorted → sort once
    for (const [n, arr] of Object.entries({ body: S.body, armL: S.armL, armR: S.armR, head: S.head, face: S.face, prop: S.prop, move: S.move, cam: S.cam, ev: S.ev })) {
      if (!(arr as Key[] & { _s?: boolean })._s) { (arr as Key[]).sort((a, b) => a.t - b.t); (arr as Key[] & { _s?: boolean })._s = true; }
      void n;
    }
    adv('body', S.body, (k) => { const bp = BODY[k.n]; if (bp) { P.setTarget(bp); P.om.body = 8 * (k.w || 1); } });
    adv('armL', S.armL, (k) => this.armPre('l', k));
    adv('armR', S.armR, (k) => this.armPre('r', k));
    adv('head', S.head, (k) => { const hp = HEAD[k.n]; if (hp) { P.setTarget(hp); P.om.head = 13 * (k.w || 1); } });
    adv('face', S.face, (k) => P.setFace(expr(k.n), k.r || 7));
    adv('prop', S.prop, (k) => P.setTarget({ [k.n]: k.v || 0 }));
    adv('move', S.move, (k) => { P.goalX = k.x ?? P.rootX; P.maxSpeed = k.v || 200; });
    adv('cam', S.cam, (k) => { if (CAM[k.n]) this.camP = CAM[k.n]; });
    adv('ev', S.ev, (k) => this.event(k));
  }

  private event(k: Key) {
    const W = this.W, P = this.P, A = this.audio;
    switch (k.n) {
      case 'door': if (k.s === 'open') W.openDoor(); else W.closeDoor(); break;
      case 'screen': W.setScreen(k.s as never); break;
      case 'sfx': A?.sfx(k.s || '', k.k || 1); break;
      case 'music': A?.setMusic(k.k || 0); break;
      case 'applause': W.applause = k.k || 1; break;
      case 'laugh': W.laugh = Math.max(W.laugh, k.k || 1); break;
      case 'gasp': W.gasp = 1; break;
      case 'mic':
        if (k.s === 'take') { P.micHand = 1; W.micOnStand = false; }
        if (k.s === 'swapL') P.micHand = 2;
        if (k.s === 'handR') { P.micHand = 1; W.micOnStand = false; }
        break;
      case 'standKick': W.stand.v += 5; break;
      case 'reach': this.reachT = k.s === 'on' ? 1 : 0; break;
      case 'shake': this.shake = Math.max(this.shake, k.k || 8); break;
      case 'dust': for (let i = 0; i < 9; i++) this.puffs.push({ x: P.rootX + (i - 4) * 18, y: GY - 6, vx: (i - 4) * 26 + (this.rnd() - 0.5) * 20, vy: -30 - this.rnd() * 60, life: 0, r: 16 + this.rnd() * 14, kind: 0 }); break;
      case 'slam': W.slamImpulse(k.k || 0.5); break;
      case 'neon': W.flicker = 0.9; break;
      case 'lights': this.lightT = k.k ?? 1; break;
      case 'blink': P.blink(2.2); break;
      case 'title': this.title = k.s === 'on'; break;
      case 'cap': this.caption = k.s || ''; break;
      case 'pen': P.penHand = k.s === '1' ? 2 : 0; break;
      case 'scribble': this.scribble = k.s === '1' ? 1 : 0; break;
      case 'cut': this.startCut(k.s || 'giggle', k.k || 1); break;
      case 'end': this.ended = true; break;
    }
  }

  private startCut(cue: string, dur: number) {
    this.cutCue = cue;
    this.cutUntil = this.t + dur;
    this.cutT = 0;
    const ph = CUES[cue] || CUES.giggle;
    this.members.forEach((m, i) => m.start(ph[i % ph.length]));
    this.audio?.sfx('pop', 0.0);
    if (cue === 'bigLaugh') for (let i = 0; i < 18; i++) this.spray.push({ x: 0, y: 0, vx: 150 + this.rnd() * 220, vy: -280 - this.rnd() * 160, life: -0.55 - this.rnd() * 0.1, r: 4 + this.rnd() * 4, kind: 1 });
  }

  /** advance the whole show by dt seconds (fixed 1/60 step from the host) */
  update(dt: number) {
    this.real += dt;
    const S = this.script;
    // TTS can run longer than the nominal line: hold the script clock a moment (never more than 3s)
    let advance = true;
    if (this.audio?.useTTS && this.audio.ttsSpeaking && this.curLine && this.t > this.curLine.t0 + this.curLine.dur && this.stall < 3) { advance = false; this.stall += dt; }
    if (advance && !this.ended) this.t += dt;
    if (this.ended) this.endT += dt;
    if (this.t >= S.dur && S.loop) { this.restartLoop(); return; }
    this.processKeys(dt);
    const P = this.P, W = this.W;
    // reach toward the mic stand (right hand)
    this.reachW += (this.reachT - this.reachW) * (1 - Math.exp(-dt * 8));
    if (this.reachW > 0.01) {
      const [mx, my] = micXY(W);
      P.reach[1] = [mx - 10, GY - my - 6, 24];
      P.reachW[1] = this.reachW;
    } else P.reachW[1] = 0;
    if (this.scribble) {
      const a = ARM.write;
      P.tgt.rx = a.x + Math.sin(this.real * 21) * 10;
      P.tgt.rz = a.z + Math.cos(this.real * 17) * 8;
      P.tgt.ry = a.y + Math.sin(this.real * 13) * 5;
    }
    // lip sync — viseme at the current instant of the current line
    let cur: Line | null = null;
    for (const ln of S.lines) if (this.t >= ln.t0 && this.t <= ln.t0 + ln.dur + 0.03) { cur = ln; break; }
    if (cur && cur.id !== this.lastLineId) {
      this.lastLineId = cur.id;
      this.stall = 0;
      this.audio?.speak(cur.text, cur.who, cur.dur, cur.syll);
    }
    this.curLine = cur ?? (this.curLine && this.t < this.curLine.t0 + this.curLine.dur + 0.4 ? this.curLine : null);
    let vis = 'X', amp = 0;
    if (cur) {
      const v = visemeAt(cur.lip, this.t - cur.t0);
      vis = v.v;
      amp = v.a * cur.loud;
      // while the nominal line is over but TTS still speaks: keep the mouth alive
      P.setVis(vis, clamp(amp, 0, 1.5));
    } else if (this.audio?.useTTS && this.audio.ttsSpeaking && this.curLine) {
      P.setVis(['AA', 'E', 'O', 'EE', 'MBP'][Math.floor(this.real * 7) % 5], 0.9);
      vis = 'AA'; amp = 0.9;
    } else P.setVis('X', 1);
    if (this.audio) this.audio.voice(vis, P.mouth.open * (cur ? cur.loud : 1), cur ? cur.who : 'me', !!cur && vis !== 'X', cur ? cur.loud : 1);
    P.update(dt);
    P.micHand = P.micHand; // (kept explicit)
    this.W.lightMul += (this.lightT - this.W.lightMul) * (1 - Math.exp(-dt * 10));
    W.update(dt);
    // camera
    const cp = this.camP;
    const tx = clamp((P.rootX - 540) * cp.f * 0.9 + cp.x, -260, 260);
    const ty = cp.y + (P.p.roll > 0.6 ? 60 : 0);
    const sx = this.camS;
    sx.x.step(tx, cp.w, 0.95, dt);
    sx.y.step(ty, cp.w, 0.95, dt);
    sx.z.step(cp.z, cp.w * 0.9, 0.95, dt);
    this.shake *= Math.exp(-dt * 6.5);
    // dust puffs obey gravity + drag
    for (const q of this.puffs) { q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 90 * dt; q.vx *= Math.exp(-dt * 2.2); q.r += dt * 18; }
    this.puffs = this.puffs.filter((q) => q.life < 0.9);
    // reaction shot
    if (this.cutCue) {
      this.cutT += dt;
      for (const m of this.members) m.update(dt);
      for (const q of this.spray) { q.life += dt; if (q.life > 0) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 900 * dt; q.vx *= Math.exp(-dt * 0.6); } }
      this.spray = this.spray.filter((q) => q.life < 1.4);
      if (this.t >= this.cutUntil) { this.cutCue = null; this.spray = []; }
    }
    this.titleT = this.title ? this.titleT + dt : this.titleT;
  }

  private restartLoop() {
    const A = this.audio;
    const fresh = new ShowScene(this.script, A);
    Object.assign(this, fresh);
    this.P.onStep = (_f, sp) => A?.sfx('step', 0.6 + Math.min(1, sp / 200) * 0.6);
  }

  // ═════════════ rendering ═════════════
  render(c: Ctx) {
    R.flat = null;
    R.lx = -0.62; R.ly = -0.78;
    if (this.cutCue) this.renderReaction(c);
    else this.renderStage(c);
    this.renderOverlay(c);
  }

  private renderStage(c: Ctx) {
    const W = this.W, P = this.P;
    const cam = { x: this.camS.x.x, y: this.camS.y.x, zoom: this.camS.z.x, shake: this.shake };
    c.fillStyle = '#0b0716';
    c.fillRect(0, 0, 1080, 1920);
    c.save();
    const sk = this.shake;
    c.translate((noise(this.real * 60, 1) * sk), (noise(this.real * 58, 2) * sk));
    c.save(); layer(c, cam, 0.8, 0.85); W.drawWall(c, this.real); c.restore();
    c.save();
    layer(c, cam, 1, 1);
    W.drawStage(c);
    const level = poolLevel(P.rootX, W.lightMul);
    P.render(c, GY, level);
    R.level = 1;
    W.drawDoorLeaf(c);
    // dust
    for (const q of this.puffs) {
      const a = 1 - q.life / 0.9;
      c.globalAlpha = a * 0.7;
      fill(c, (cc) => ell(cc, q.x, q.y, q.r, q.r * 0.8), '#d8c7aa');
      c.globalAlpha = 1;
    }
    W.drawAir(c);
    c.restore();
    c.save(); layer(c, cam, 1.3, 0.6); W.drawForeground(c); c.restore();
    c.restore();
  }

  private renderReaction(c: Ctx) {
    R.lx = 0.62; R.ly = -0.78; R.level = 0.92;
    const t = this.real, u = this.cutT;
    c.fillStyle = '#150f2e';
    c.fillRect(0, 0, 1080, 1920);
    c.save();
    const zoom = 1 + sat(u / 1.5) * 0.06;
    c.translate(540, 1000); c.scale(zoom, zoom); c.translate(-540, -1000);
    const sk = this.cutCue === 'bigLaugh' ? 5 : 1.5;
    c.translate(noise(t * 50, 4) * sk * this.W.laugh, noise(t * 47, 5) * sk * this.W.laugh);
    // club interior: panelled wall, warm hanging lamps, bar shelf
    fill(c, (cc) => cc.rect(-50, 0, 1180, 1500), '#2a1d4a');
    for (let i = 0; i < 12; i++) fill(c, (cc) => cc.rect(i * 100 - 20, 0, 6, 1500), '#211640');
    fill(c, (cc) => cc.rect(-50, 760, 1180, 14), '#6a4a6a');
    fill(c, (cc) => cc.rect(-50, 560, 1180, 8), '#6a4a6a');
    for (let i = 0; i < 9; i++) { // bottles on shelves
      const bx = 60 + i * 120, bh = 70 + (i * 37) % 40;
      fill(c, (cc) => rrect(cc, bx, 760 - bh, 34, bh, 10), ['#3fa0c4', '#d6613a', '#7acb6a', '#e0b04a'][i % 4]);
      fill(c, (cc) => rrect(cc, bx + 8, 560 - bh * 0.8, 30, bh * 0.8, 10), ['#c0405e', '#e0b04a', '#3fa0c4', '#7a4aa8'][i % 4]);
    }
    for (const lx of [200, 540, 880]) {
      const sw = Math.sin(t * 1.1 + lx) * 5 + this.W.bar.x * 30;
      stroke(c, (cc) => { cc.moveTo(lx, 0); cc.lineTo(lx + sw, 250); }, 4, '#0d0a14');
      c.fillStyle = `rgba(255,205,120,${0.13 + 0.02 * Math.sin(t * 9 + lx)})`;
      c.beginPath(); c.ellipse(lx + sw, 290, 160, 120, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = `rgba(255,205,120,0.12)`;
      c.beginPath(); c.ellipse(lx + sw, 290, 100, 80, 0, 0, Math.PI * 2); c.fill();
      fill(c, (cc) => { cc.moveTo(lx + sw - 40, 260); cc.lineTo(lx + sw + 40, 260); cc.lineTo(lx + sw + 24, 220); cc.lineTo(lx + sw - 24, 220); cc.closePath(); }, '#e0a64a');
      fill(c, (cc) => ell(cc, lx + sw, 266, 18, 10), '#fff0b8');
    }
    // stage light spill from the right (same single key light, seen from the reverse angle)
    c.fillStyle = 'rgba(255,230,170,0.07)';
    c.beginPath(); c.moveTo(1080, 0); c.lineTo(1080, 1100); c.lineTo(300, 1450); c.lineTo(520, 0); c.closePath(); c.fill();
    // members
    const bl = (i: number) => this.members[i].blink();
    this.members.forEach((m, i) => this.drawMember(c, m, i, t, bl(i)));
    // table in front
    fill(c, (cc) => cc.rect(-50, 1370, 1180, 600), '#6b3d2e');
    fill(c, (cc) => cc.rect(-50, 1370, 1180, 26), '#a2653f');
    stroke(c, (cc) => { cc.moveTo(-50, 1396); cc.lineTo(1130, 1396); }, 5);
    for (let i = 0; i < 4; i++) {
      const gx = 110 + i * 280;
      const cc2 = (cx: Ctx) => { cx.moveTo(gx - 24, 1318); cx.lineTo(gx + 24, 1318); cx.lineTo(gx + 18, 1384); cx.lineTo(gx - 18, 1384); cx.closePath(); };
      cel(c, cc2, '#ffcf6b', '#d9a03a', 5, 5);
      if (i % 2 === 0) { // candle
        const cx = gx + 130;
        cel(c, (c3) => rrect(c3, cx - 14, 1320, 28, 64, 5), '#f4ead0', '#cbbd98', 4, 4);
        const fl = Math.sin(t * 13 + i) * 3;
        fill(c, (c3) => { c3.moveTo(cx - 8, 1320); c3.quadraticCurveTo(cx - 12 + fl - this.W.gust * 6, 1296, cx - 8 + fl - this.W.gust * 10, 1276); c3.quadraticCurveTo(cx + 12, 1298, cx + 8, 1320); c3.closePath(); }, '#ffb12e');
        c.fillStyle = 'rgba(255,190,90,0.12)'; c.beginPath(); c.ellipse(cx, 1310, 90, 70, 0, 0, Math.PI * 2); c.fill();
      }
    }
    this.members.forEach((m, i) => this.drawMemberHands(c, m, i, t));
    // spray from the curly guy's mouth
    for (const q of this.spray) if (q.life > 0) { const m = this.members[3]; fill(c, (cc) => ell(cc, m.x + 70 + q.x, 1050 + q.y, q.r, q.r), '#bfe6ff'); }
    c.restore();
  }

  private memberPose(m: Member, i: number, t: number) {
    const lau = m.laugh;
    const bounce = Math.sin(t * (12 + i * 0.7) + i) * lau * 11;
    const tilt = Math.sin(t * 6 + i) * lau * 0.1 + noise(t * 0.5, i) * 0.04 - (m.action === 'face' ? 0.18 : 0);
    const head = { x: m.x + noise(t * 0.4, i) * 6 + Math.sin(tilt) * -20, y: 1010 + bounce + (m.action === 'face' ? 40 : 0) };
    return { bounce, tilt, head };
  }

  private drawMember(c: Ctx, m: Member, i: number, t: number, blink: number) {
    const { bounce, tilt, head } = this.memberPose(m, i, t);
    const shirt = SHIRTS[i];
    const mix = (a: string) => a;
    // torso
    cel(c, (cc) => { cc.moveTo(m.x - 118, 1420); cc.quadraticCurveTo(m.x - 128, 1170 + bounce * 0.5, m.x - 56, 1150 + bounce * 0.5); cc.quadraticCurveTo(m.x, 1128 + bounce * 0.5, m.x + 56, 1150 + bounce * 0.5); cc.quadraticCurveTo(m.x + 128, 1170 + bounce * 0.5, m.x + 118, 1420); cc.closePath(); }, mix(shirt), '#000000', 14);
    if (!R.flat) { c.globalAlpha = 0.28; fill(c, (cc) => { cc.moveTo(m.x + 118, 1420); cc.quadraticCurveTo(m.x + 128, 1170, m.x + 56, 1150); cc.lineTo(m.x + 70, 1420); cc.closePath(); }, '#000000'); c.globalAlpha = 1; }
    // neck
    limb(c, [[head.x, head.y + 70], [m.x, 1170 + bounce * 0.4]], [20, 22], m.look.skin, m.look.skinShade, 6);
    const e: Expr = m.ex;
    const lau = m.laugh;
    const mouthOpen = lau * (0.25 + 0.75 * Math.abs(Math.sin(t * 13 + i * 2)));
    drawHead(c, {
      x: head.x, y: head.y, s: 1, yaw: (i - 2) * -0.07 + noise(t * 0.4, i + 3) * 0.1, pitch: m.action === 'face' ? 0.3 : 0, rot: tilt, look: m.look, ex: e,
      mouth: { ...VIS.X, open: mouthOpen, wide: lau * 0.4, teeth: 0.6 * lau, tongue: 0.5 * lau, round: 0, press: 0 }, blinkL: blink, blinkR: blink, qx: 0, qy: 0, t, glasses: i === 1 ? 0 : 0, loud: 1,
    });
  }

  private drawMemberHands(c: Ctx, m: Member, i: number, t: number) {
    const { head, bounce } = this.memberPose(m, i, t);
    const skin = m.look.skin, sk2 = m.look.skinShade;
    const shirt = SHIRTS[i];
    const sh: [number, number][] = [[m.x - 92, 1190 + bounce * 0.4], [m.x + 92, 1190 + bounce * 0.4]];
    const hand: [number, number][] = [[m.x - 78, 1352], [m.x + 78, 1352]];
    const a = m.action;
    if (a === 'mouth') { hand[1] = [head.x + 34, head.y + 68]; }
    if (a === 'face') { hand[0] = [head.x - 6, head.y - 30]; hand[1] = [head.x + 52, head.y + 70]; }
    if (a === 'clap') { const k = Math.sin(t * 14 + i) * 0.5 + 0.5; hand[0] = [m.x - 14 - k * 30, 1230]; hand[1] = [m.x + 14 + k * 30, 1230]; }
    if (a === 'bounce') { hand[0] = [m.x - 80, 1352 - Math.abs(Math.sin(t * 12)) * 30]; hand[1] = [m.x + 80, 1352 - Math.abs(Math.sin(t * 12 + 1)) * 30]; }
    if (a === 'spray') { hand[1] = [head.x + 40, head.y + 80]; }
    for (let s = 0; s < 2; s++) {
      const sd = s === 0 ? -1 : 1;
      const r = ik2([sh[s][0], -sh[s][1], 0], [hand[s][0], -hand[s][1], 0], 110, 105, [sd * 0.5, -1, 0]);
      const el: [number, number] = [r.mid[0], -r.mid[1]];
      limb(c, [sh[s], el, hand[s]], [24, 20, 17], shirt, '#000000', 8);
      cel(c, (cc) => ell(cc, hand[s][0], hand[s][1], 21, 19), skin, sk2, 6);
      if (a === 'still' || a === 'bounce') stroke(c, (cc) => { cc.moveTo(hand[s][0] - 8, hand[s][1] + 4); cc.lineTo(hand[s][0] + 8, hand[s][1] + 4); }, 3);
    }
  }

  // ── overlays: subtitles, title, caption, LIVE bug, end fade
  private renderOverlay(c: Ctx) {
    const t = this.t, real = this.real;
    // LIVE bug
    c.save();
    fill(c, (cc) => rrect(cc, 34, 44, 140, 50, 12), 'rgba(10,6,24,0.7)');
    c.fillStyle = '#ff4d4d';
    c.globalAlpha = 0.6 + 0.4 * Math.sin(real * 5);
    c.beginPath(); c.arc(62, 69, 10, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    c.fillStyle = '#fff';
    c.font = `700 30px ${FONT}`;
    c.textAlign = 'left';
    c.fillText('LIVE', 84, 80);
    c.restore();
    // title card
    if (this.title || (this.titleT > 0 && t < 2.4)) {
      const u = this.titleT;
      const a = this.title ? sat(u / 0.25) : sat(1 - (t - 1.95) / 0.35);
      if (a > 0.01) {
        const s = 0.7 + 0.3 * backOut(sat(u / 0.5));
        c.save();
        c.globalAlpha = a;
        c.translate(540, 700);
        c.scale(s, s);
        c.rotate(-0.03);
        c.textAlign = 'center';
        c.font = `700 104px ${FONT}`;
        c.lineJoin = 'round';
        c.lineWidth = 22; c.strokeStyle = '#16091f'; c.strokeText(TXT.title, 0, 0);
        c.fillStyle = '#ffd23f'; c.fillText(TXT.title, 0, 0);
        c.font = `700 40px ${FONT}`;
        c.lineWidth = 12; c.strokeStyle = '#16091f'; c.strokeText('স্ট্যান্ড-আপ কমেডি  •  ডার্ক হিউমার', 0, 70);
        c.fillStyle = '#ffffff'; c.fillText('স্ট্যান্ড-আপ কমেডি  •  ডার্ক হিউমার', 0, 70);
        c.restore();
      }
    }
    // caption for the movement test
    if (this.caption) {
      c.save();
      c.font = `700 30px ${FONT}`;
      const w0 = c.measureText(this.caption).width + 50;
      const k = Math.min(1, 1020 / w0);
      c.translate(540, 130);
      c.scale(k, k);
      fill(c, (cc) => rrect(cc, -w0 / 2, 0, w0, 60, 30), 'rgba(10,6,24,0.82)');
      c.fillStyle = '#ffd23f';
      c.textAlign = 'center';
      c.fillText(this.caption, 0, 41);
      c.restore();
    }
    this.drawSubs(c);
    if (this.ended) {
      const a = sat((this.endT - 0.6) / 1.2);
      c.fillStyle = `rgba(8,4,18,${a})`;
      c.fillRect(0, 0, 1080, 1920);
      c.save();
      c.globalAlpha = a;
      c.textAlign = 'center';
      c.font = `700 120px ${FONT}`;
      c.lineWidth = 22; c.strokeStyle = '#16091f'; c.lineJoin = 'round'; c.strokeText('ধন্যবাদ!', 540, 900);
      c.fillStyle = '#ffd23f'; c.fillText('ধন্যবাদ!', 540, 900);
      c.font = `700 40px ${FONT}`;
      c.fillStyle = '#ffffff'; c.fillText('গাধাদের ফাইনাল ম্যাচ  •  হাসির আড্ডা', 540, 990);
      c.restore();
    }
  }

  private drawSubs(c: Ctx) {
    const S = this.script;
    let ln: Line | null = null;
    const t = this.t;
    for (const l of S.lines) if (t >= l.t0 - 0.05 && t <= l.t0 + l.dur + 0.45) ln = l;
    if (!ln) return;
    const chunks = ln.sub.split('|');
    const lens = chunks.map((s) => s.replace(/\*/g, '').length);
    const tot = lens.reduce((a, b) => a + b, 0);
    const u = clamp((t - ln.t0) / (ln.dur * 0.98), 0, 0.999);
    let acc = 0, idx = 0;
    for (let i = 0; i < chunks.length; i++) { if (u >= acc / tot) idx = i; acc += lens[i]; }
    const text = chunks[idx];
    const since = t - (ln.t0 + (lens.slice(0, idx).reduce((a, b) => a + b, 0) / tot) * ln.dur);
    const pop = 0.92 + 0.08 * easeOut(sat(since / 0.12));
    const parts = text.split('*');
    c.save();
    c.font = `700 62px ${FONT}`;
    c.textBaseline = 'alphabetic';
    const widths = parts.map((p) => c.measureText(p).width);
    const total = widths.reduce((a, b) => a + b, 0);
    const y = 1745;
    c.translate(540, y);
    c.scale(pop, pop);
    let x = -total / 2;
    c.lineJoin = 'round';
    c.textAlign = 'left';
    parts.forEach((p, i) => {
      c.lineWidth = 16; c.strokeStyle = '#120a1c'; c.strokeText(p, x, 0);
      c.fillStyle = i % 2 ? '#ffd23f' : '#ffffff'; c.fillText(p, x, 0);
      x += widths[i];
    });
    if (ln.who !== 'me') {
      const lab = ln.who === 'doc' ? 'ডাক্তার' : 'ফ্রেন্ড';
      c.font = `700 32px ${FONT}`;
      const w = c.measureText(lab).width + 36;
      fill(c, (cc) => rrect(cc, -w / 2, -118, w, 48, 24), ln!.who === 'doc' ? '#2f7fd6' : '#d6417a');
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(lab, 0, -83);
    }
    c.restore();
  }
}
void Math;
