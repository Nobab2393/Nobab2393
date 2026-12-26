// Director: reads the script beat by beat and acts it – lip sync, expression, gestures, camera, crowd, sound.
import type { Actor } from './actor';
import type { AudioEngine } from './audio';
import { VIS, buildLine, lineWeight, visAt, type Line } from './lipsync';
import { FONT } from './screenfx';
import { H, W, type Stage } from './stage';
import type { Ctx } from './core';

interface DC { h: Actor; s: Stage; a: AudioEngine; d: Director }
type Act = (c: DC) => void;
type When = 's' | 'e' | number | `w${number}`;
interface Cue {
  who: 'H' | 'D' | 'F' | 'N';
  text?: string;
  dur?: number; // for non-speech beats
  gap?: number;
  acts?: [When, Act][];
  t0: number;
  t1: number;
  line?: Line;
  pages?: { text: string; key: boolean }[][][];
}
type CueDef = Omit<Cue, 't0' | 't1'>;

const UNIT = 0.0555; // seconds per lip-sync weight unit (fast stand-up delivery)
const PITCH = { H: 118, D: 88, F: 156, N: 118 } as const;
const TAG: Record<string, { text: string; col: string } | undefined> = {
  D: { text: 'ডাক্তার (অভিনয়)', col: '#e0414f' },
  F: { text: 'ফ্রেন্ড (অভিনয়)', col: '#2f8fe0' },
};

export class Director {
  t = 0;
  cues: Cue[] = [];
  timeline: { t: number; f: Act; fired: boolean }[] = [];
  total = 0;
  done = false;
  caption = '';
  captionSub = '';
  voice: 'auto' | 'blip' | 'tts' | 'off' = 'auto';
  mode: 'episode' | 'test';
  hint = { i: 0 };
  activeIdx = -1;
  firedUnits = new Set<string>();
  lastCueSpoken = -1;
  speaking = false;
  emoCue = 0;
  onEnd?: () => void;

  constructor(public s: Stage, public a: AudioEngine, mode: 'episode' | 'test') {
    this.mode = mode;
    this.build(mode === 'episode' ? episodeScript() : testScript());
    s.sfx = (n, k) => a.sfx(n, k);
  }

  private build(defs: CueDef[]) {
    let t = 0.3;
    for (const def of defs) {
      t += def.gap ?? 0.12;
      const dur = def.text ? Math.max(0.8, lineWeight(def.text) * UNIT) : def.dur ?? 1;
      const cue: Cue = { ...def, t0: t, t1: t + dur };
      if (def.text) cue.line = buildLine(def.text, t, dur);
      this.cues.push(cue);
      for (const [when, f] of def.acts ?? []) {
        let at = t;
        if (when === 'e') at = t + dur - 0.05;
        else if (typeof when === 'number') at = t + (def.text ? when : when);
        else if (typeof when === 'string' && when.startsWith('w') && cue.line) {
          const w = cue.line.words[Number(when.slice(1))];
          at = w ? w.t0 : t;
        }
        this.timeline.push({ t: at, f, fired: false });
      }
      t += dur;
    }
    this.total = t + 0.4;
    this.timeline.sort((a, b) => a.t - b.t);
  }

  // helpers used by the script
  mic(pos: 'mouth' | 'chest' | 'low' | 'out') {
    const h = this.s.hero;
    const g = pos === 'mouth' ? 'micMouth' : pos === 'chest' ? 'micChest' : pos === 'out' ? 'micOut' : 'micLow';
    if (h.micHolder) h.gesture(h.micHolder, g);
  }
  free(g: string) {
    const h = this.s.hero;
    h.gesture(h.micHolder === 'R' ? 'L' : 'R', g);
  }

  reset() {
    this.t = 0;
    this.done = false;
    this.timeline.forEach((x) => (x.fired = false));
    this.firedUnits.clear();
    this.activeIdx = -1;
    this.caption = '';
    this.captionSub = '';
  }

  update(dt: number) {
    if (this.done) {
      this.s.update(dt);
      return;
    }
    this.t += dt;
    const c: DC = { h: this.s.hero, s: this.s, a: this.a, d: this };
    for (const ev of this.timeline) {
      if (!ev.fired && ev.t <= this.t) {
        ev.fired = true;
        ev.f(c);
      }
    }
    // lip sync + voice
    const h = this.s.hero;
    let spoke = false;
    for (let i = 0; i < this.cues.length; i++) {
      const cue = this.cues[i];
      if (!cue.line) continue;
      if (this.t >= cue.t0 - 0.02 && this.t <= cue.t1 + 0.05) {
        if (this.lastCueSpoken !== i) {
          this.lastCueSpoken = i;
          this.activeIdx = i;
          const useTts = this.voice === 'tts' || (this.voice === 'auto' && this.a.hasBangla());
          if (useTts) {
            const txt = (cue.text || '').replace(/\*/g, '').replace(/[‘’“”]/g, '').replace(/—/g, ', ');
            const natural = txt.length * 0.075;
            this.a.speak(txt, natural / Math.max(0.6, cue.t1 - cue.t0), cue.who === 'D' ? 0.75 : cue.who === 'F' ? 1.25 : 1);
          }
        }
        const v = visAt(cue.line, this.t, this.hint);
        if (v) {
          const m = VIS[v];
          h.setViseme(m.open, m.wide, 1);
          spoke = true;
          const u = cue.line.units;
          const idx = this.hint.i;
          const key = i + ':' + idx;
          const useBlip = this.voice === 'blip' || (this.voice === 'auto' && !this.a.hasBangla());
          if (useBlip && !this.firedUnits.has(key)) {
            this.firedUnits.add(key);
            const un = u[idx];
            const q = cue.text!.trim().endsWith('?') || cue.text!.includes('?!');
            const pitch = PITCH[cue.who] * (1 + (q ? 0.18 * ((this.t - cue.t0) / (cue.t1 - cue.t0)) : 0) + 0.06 * Math.sin(idx * 0.7));
            this.a.voiceUnit(un.vis, pitch, Math.min(0.2, un.t1 - un.t0), cue.who === 'D' ? 1.1 : 1);
          }
        }
        break;
      }
    }
    this.speaking = spoke;
    if (!spoke) h.setViseme(0, 1, 0);
    this.s.update(dt);
    if (this.t > this.total) {
      this.done = true;
      this.onEnd?.();
    }
  }

  // --------------------------------------------------------- subtitles & captions
  drawOverlay(ctx: Ctx) {
    if (this.mode === 'test') {
      if (this.caption) {
        ctx.save();
        ctx.font = `900 64px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 14;
        ctx.strokeStyle = '#17121f';
        ctx.strokeText(this.caption, W / 2, 1560);
        ctx.fillStyle = '#ffe11c';
        ctx.fillText(this.caption, W / 2, 1560);
        ctx.font = `800 38px ${FONT}`;
        ctx.lineWidth = 9;
        ctx.strokeText(this.captionSub, W / 2, 1636);
        ctx.fillStyle = '#fff';
        ctx.fillText(this.captionSub, W / 2, 1636);
        ctx.restore();
      }
      return;
    }
    const cue = this.cues.find((c) => c.line && this.t >= c.t0 - 0.05 && this.t <= c.t1 + 0.45);
    if (!cue || !cue.line || !cue.text) return;
    const size = 66;
    ctx.save();
    ctx.font = `900 ${size}px ${FONT}`;
    if (!cue.pages) {
      const maxW = W - 130;
      const lines: { text: string; key: boolean; idx: number }[][] = [[]];
      let cur = '';
      cue.line.words.forEach((w, i) => {
        const test = cur ? cur + ' ' + w.text : w.text;
        if (ctx.measureText(test).width > maxW && cur) {
          lines.push([]);
          cur = w.text;
        } else cur = test;
        lines[lines.length - 1].push({ text: w.text, key: w.key, idx: i });
      });
      const pages: { text: string; key: boolean; idx: number }[][][] = [];
      for (let i = 0; i < lines.length; i += 2) pages.push(lines.slice(i, i + 2));
      cue.pages = pages as unknown as Cue['pages'];
    }
    const pages = cue.pages as unknown as { text: string; key: boolean; idx: number }[][][];
    const curWord = cue.line.words.reduce((a, w, i) => (this.t >= w.t0 - 0.05 ? i : a), 0);
    let page = pages[0];
    for (const p of pages) if (p.some((l) => l.some((w) => w.idx <= curWord))) page = p;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const tag = TAG[cue.who];
    const baseY = 1585 - (page.length - 1) * 42;
    if (tag) {
      ctx.font = `900 36px ${FONT}`;
      const tw = ctx.measureText(tag.text).width + 40;
      ctx.fillStyle = tag.col;
      ctx.beginPath();
      ctx.roundRect(W / 2 - tw / 2, baseY - 112, tw, 52, 26);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#17121f';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(tag.text, W / 2, baseY - 85);
      ctx.textAlign = 'left';
    }
    ctx.font = `900 ${size}px ${FONT}`;
    page.forEach((line, li) => {
      const full = line.map((w) => w.text).join(' ');
      const sp = ctx.measureText(' ').width;
      const totalW = ctx.measureText(full).width;
      let x = W / 2 - totalW / 2;
      const y = baseY + li * 88;
      line.forEach((w) => {
        ctx.lineWidth = 16;
        ctx.strokeStyle = '#17121f';
        ctx.strokeText(w.text, x, y);
        ctx.fillStyle = w.key ? '#ffe11c' : '#ffffff';
        ctx.fillText(w.text, x, y);
        x += ctx.measureText(w.text).width + sp;
      });
    });
    ctx.restore();
  }
}

// =============================================================== THE EPISODE
function episodeScript(): CueDef[] {
  const T = (who: Cue['who'], text: string, acts: [When, Act][] = [], gap = 0.15): CueDef => ({ who, text, acts, gap });
  const B = (dur: number, acts: [When, Act][], gap = 0): CueDef => ({ who: 'N', dur, acts, gap });
  return [
    // ---------------------------------------------------------- 0. entrance
    B(4.7, [
      ['s', ({ h, s, a, d }) => {
        s.fadeTarget = 0; s.fadeRate = 1.1; s.showScene('title'); a.startAmbient(); a.startMusic(); a.sfx('applause', 1);
        h.walkTo(520, 'strut'); h.emote('joy', 0.85, 8); h.gesture('L', 'wave'); h.setLook(0.1, 0); d.mic('low');
        s.crowdNow('clap', 1, 4);
      }],
      [2.5, ({ h, d }) => { h.gesture('L', 'rest'); d.mic('chest'); h.emote('deadpan', 1, 3); h.blink(2); }],
      [3.7, ({ h, d, s }) => { h.fwdTarget = 0.7; d.mic('mouth'); h.setLook(0, 0); s.zoom(1.07, 930); s.crowdNow('think', 1, 0.8); }],
    ]),
    // ---------------------------------------------------------- 1. THE HOOK
    T('H', 'আচ্ছা, রাতে স্বপ্নে *আপনারা* কী *দেখেন*?', [
      ['s', ({ h, d }) => { h.emote('deadpan', 1, 5); d.free('explain'); }],
      ['w3', ({ h }) => { h.beat('L', 0.8); h.emote('suspicious', 0.6, 10); }],
      ['w5', ({ h }) => { h.beat('L', 1); h.emote('thinking', 0.8, 9); }],
    ]),
    T('H', 'ক্রাশ? ভূত? নাকি *ক্যারিয়ারের* *ভবিষ্যৎ*?', [
      ['w0', ({ h, d, s }) => { d.free('count1'); h.emote('love', 0.7, 10); s.crowdNow('chuckle', 0.7, 1); }],
      ['w1', ({ h, d, s }) => { d.free('count2'); h.emote('fear', 0.6, 14); s.crowdNow('ooh', 0.7, 1); }],
      ['w3', ({ h, d }) => { d.free('count3'); h.emote('sad', 0.9, 7); h.blink(2); }],
      ['e', ({ s }) => s.crowdNow('chuckle', 0.9, 1.4)],
    ], 0.3),
    B(0.95, [
      ['s', ({ h, d, s, a }) => { h.fwdTarget = 0; d.free('chin'); h.emote('deadpan', 1, 5); h.setLook(0.5, -0.4); d.mic('chest'); a.sfx('chuckle', 1); s.crowdNow('laugh', 0.6, 1.2); }],
      [0.6, ({ h }) => { h.blink(1); h.setLook(0, 0); }],
    ]),
    T('H', '…আমার এক ফ্রেন্ড গত এক সপ্তাহ ধরে *স্বপ্নে* *দেখতেছে*—', [
      ['s', ({ h, d, s }) => { h.emote('whisper', 1, 9); h.fwdTarget = 0.85; d.mic('mouth'); d.free('rest'); s.zoom(1.12, 910); h.setLook(0.2, 0); }],
      ['w2', ({ h }) => { h.beat('R', 0.6); h.blink(1); }],
      ['w7', ({ h, s }) => { h.setLook(0.3, -0.9); h.emote('thinking', 0.9, 9); s.watchScreen(true); }],
    ], 0.2),
    T('H', 'একদল *গাধা* মাঠে নেমে ফুল *পেশাদার* *ফুটবল* খেলতেছে!', [
      ['s', ({ h, s, d }) => { s.showScene('football', 0.2); h.turnIdle = 0.6; h.fwdTarget = 0; h.emote('deadpan', 1, 8); d.free('point'); s.zoom(1.0, 960); }],
      ['w1', ({ h, s }) => { h.beat('L', 1.1); h.emote('shock', 0.7, 16); s.crowdNow('pointwatch', 1, 3); }],
      ['w5', ({ h }) => { h.emote('excited', 0.5, 10); h.blink(1); }],
      ['e', ({ s }) => s.crowdNow('chuckle', 1, 1.2)],
    ], 0.12),
    B(1.15, [
      ['s', ({ h, s, d, a }) => { h.turnIdle = 0; h.setLook(0, 0.02); d.free('rest'); d.mic('chest'); s.watchScreen(false); h.emoteMix('deadpan', 'smirk', 0.4, 4); a.sfx('chuckle', 1); s.crowdNow('laugh', 0.9, 1.6); }],
      [0.8, ({ h }) => h.blink(1)],
    ]),
    // ---------------------------------------------------------- 2. THE ESCALATION
    T('H', 'অবস্থা এমন— *গাধারা* নাকি *নেইমারের* মতো *ডাইভ* দিচ্ছে,', [
      ['s', ({ h, s, d }) => {
        s.showScene('football', 3.5); s.startWaiter();
        h.gesture('B', 'micChest'); h.emote('thinking', 0.6, 10); h.walkTo(660, 'walk', 0.8);
      }],
      [0.5, ({ h, d }) => { h.micHolder = 'L'; h.gesture('L', 'micMouth'); h.gesture('R', 'explain'); void d; }],
      ['w4', ({ h }) => { h.emote('smirk', 0.9, 10); h.beat('R', 1); }],
      ['w6', ({ h, s }) => { h.stumble(); h.emote('shock', 0.7, 22); s.shake(3); }],
    ], 0.3),
    T('H', '*রেফারিরে* *লাথি* মারছে!', [
      ['s', ({ h }) => { h.emote('excited', 0.8, 12); h.gesture('R', 'fist'); }],
      ['w1', ({ h, a, s }) => { h.beat('R', 1.4); h.emote('shock', 1, 24); a.sfx('thud', 0.8); s.shake(6); }],
      ['e', ({ s }) => s.crowdNow('chuckle', 1, 1.2)],
    ], 0.1),
    T('H', '*ডিপ্রেশনে* পইড়া ও গেছে *সাইকিয়াট্রিস্টের* কাছে।', [
      ['s', ({ h, s }) => { s.showScene('clinic'); h.walkTo(420, 'sad', 0.9); h.emote('sad', 0.9, 5); h.gesture('R', 'micLow'); h.micHolder = 'L'; h.gesture('L', 'micChest'); h.fwdTarget = -0.4; h.setLook(0.2, 0.6); }],
      ['w3', ({ h }) => { h.gesture('R', 'shrug'); h.emote('plead', 0.5, 6); }],
      ['w4', ({ h, s }) => { s.watchScreen(true); h.setLook(0.3, -0.7); h.turnIdle = 0.5; h.gesture('R', 'point'); }],
    ], 0.2),
    T('H', 'ডাক্তার তো শুনেই *আতঙ্কে* শেষ!', [
      ['s', ({ h, s, d }) => { h.turnIdle = 0; h.setLook(0, 0); h.fwdTarget = 0; h.emote('suspicious', 0.8, 10); d.mic('chest'); h.gesture('R', 'rest'); s.watchScreen(false); }],
      ['w3', ({ h, s }) => { h.emote('terror', 0.95, 30); h.gesture('R', 'handsUp'); h.gesture('L', 'handsUp'); h.micHolder = null; h.walkTo(h.x - 70, 'sneak', 0.8); s.crowdNow('gasp', 1, 0.9); s.shake(3); }],
      ['w4', ({ h, s }) => { h.blink(2); s.crowdNow('laugh', 0.8, 1.4); }],
    ], 0.2),
    T('D', 'কয়, ‘*তোর* *ব্রেন* তো ভাই পুরা *ড্যামেজ!*’', [
      ['s', ({ h }) => { h.emote('angry', 0.8, 16); h.micHolder = 'R'; h.gesture('R', 'micMouth'); h.gesture('L', 'finger'); h.turnIdle = -0.25; }],
      ['w1', ({ h }) => { h.beat('L', 1.3); h.emote('rage', 0.7, 20); }],
      ['w6', ({ h, s, a }) => { h.gesture('L', 'headHold'); h.emote('panic', 0.9, 26); h.shake(1.2); h.nod(0.6); s.crowdNow('laugh', 1.1, 2.2); a.sfx('laugh', 1); s.shake(2); }],
    ], 0.25),
    B(1.35, [
      ['s', ({ h, d }) => { h.turnIdle = 0; h.emoteMix('panic', 'deadpan', 0.7, 6); h.gesture('L', 'rest'); d.mic('chest'); h.setLook(0.4, 0.3); }],
      [0.7, ({ h }) => { h.emote('deadpan', 1, 5); h.setLook(0, 0); h.blink(2); }],
    ]),
    // ---------------------------------------------------------- 3. THE TWIST
    T('H', 'ডাক্তার সাথে সাথে হাই-ডোজের একটা *স্লিপিং* *পিল* লেইখা বলল,', [
      ['s', ({ h, s }) => { s.showScene('rx'); h.emote('cunning', 0.6, 8); h.walkTo(520, 'walk', 0.7); h.gesture('R', 'micChest'); h.gesture('L', 'write'); h.fwdTarget = 0.3; }],
      ['w5', ({ h, s }) => { h.beat('L', 0.7); h.emote('suspicious', 0.8, 9); s.watchScreen(true); }],
      ['w8', ({ h, d }) => { h.gesture('L', 'rest'); d.mic('mouth'); h.emote('deadpan', 0.8, 6); }],
    ], 0.3),
    T('D', '‘এই নে *ওষুধ!* আজ *রাতেই* খাবি! খাওয়া মাত্রই সব *স্বপ্ন* *বন্ধ,* তোর ব্রেন *শান্ত* হয়ে যাবে!’', [
      ['s', ({ h, s }) => { s.watchScreen(false); h.emote('angry', 0.6, 14); h.gesture('L', 'pinch'); h.turnIdle = -0.2; h.fwdTarget = 0.5; }],
      ['w2', ({ h }) => { h.beat('L', 1.2); h.emote('smirk', 0.6, 12); }],
      ['w4', ({ h }) => { h.gesture('L', 'finger'); h.emote('angry', 0.7, 14); h.beat('L', 0.8); }],
      ['w7', ({ h }) => { h.gesture('L', 'stop'); h.emote('smirk', 0.9, 10); }],
      ['w9', ({ h }) => { h.beat('L', 1); h.blink(1); }],
      ['w13', ({ h, s }) => { h.gesture('L', 'explain'); h.emote('love', 0.5, 5); s.crowdNow('chuckle', 1, 1.4); }],
    ], 0.2),
    // ---------------------------------------------------------- 4. THE DARK PUNCHLINE
    T('H', 'আমার ফ্রেন্ড প্রেসক্রিপশন সরায়া দিয়া কয়, ‘*ডাক্তার* *সাব,* ওষুধটা *কাল* *থেকে* খাই?’', [
      ['s', ({ h, s, d }) => { s.showScene('bet'); h.turnIdle = 0; h.emote('deadpan', 0.8, 8); h.gesture('L', 'rest'); d.mic('chest'); h.fwdTarget = 0.4; s.zoom(1.1, 920); }],
      ['w3', ({ h }) => { h.gesture('L', 'stop'); h.beat('L', 0.8); }],
      ['w6', ({ h }) => { h.emote('helpless', 1, 9); h.gesture('L', 'rubNeck'); h.setLook(0.5, 0.4); h.micHolder = 'R'; h.gesture('R', 'micMouth'); }],
      ['w9', ({ h }) => { h.emote('excited', 0.7, 10); h.gesture('L', 'explain'); h.setLook(0, -0.1); }],
    ], 0.2),
    T('H', 'ডাক্তার কয়, ‘*কেন?!*’', [
      ['s', ({ h }) => { h.emote('shock', 0.9, 30); h.gesture('L', 'handsUp'); h.setLook(0, 0); }],
      ['w2', ({ h, s, a }) => { h.emote('terror', 1, 40); h.walkTo(h.x - 40, 'sneak', 0.7); s.shake(4); s.crowdNow('gasp', 1, 1); a.sfx('gasp', 1); }],
    ], 0.2),
    T('F', 'কয়, ‘আরে ভাই, আজ তো ওদের *ফাইনাল* *ম্যাচ!*’', [
      ['s', ({ h, s, d }) => { s.showScene('final'); h.turnIdle = 0; h.emote('excited', 1, 12); h.gesture('L', 'explain'); d.mic('mouth'); h.beat('L', 1); }],
      ['w6', ({ h }) => { h.beat('L', 1.5); h.emote('joy', 0.8, 12); }],
      ['w7', ({ h }) => { h.gesture('L', 'fist'); h.beat('L', 1); }],
    ], 0.15),
    // --- the Double Punchline pause: audience thinks the joke is over
    B(1.25, [
      ['s', ({ h, s, a, d }) => { h.emoteMix('excited', 'deadpan', 0.9, 5); h.gesture('L', 'rest'); d.mic('chest'); h.fwdTarget = 0.2; a.sfx('chuckle', 1); s.crowdNow('chuckle', 0.9, 1.4); }],
      [0.3, ({ h, s }) => { h.emote('deadpan', 1.0, 4); s.zoom(1.32, 800, 14, 7); }],
      [0.75, ({ h }) => { h.blink(1); h.setLook(0.1, 0); }],
    ]),
    T('H', '*তাছাড়া* আমি পুরো *সেভিংস* এক নম্বর *গাধাটার* ওপর *বাজি* ধরছি…', [
      ['s', ({ h, d }) => { h.emote('deadpan', 1, 5); d.mic('mouth'); h.fwdTarget = 0.5; h.setLook(0, 0); }],
      ['w3', ({ h, s }) => { h.emote('deadpan', 1, 5); s.crowdNow('ooh', 0.8, 1.2); }],
      ['w8', ({ h }) => { h.gesture('L', 'rub'); h.emoteMix('deadpan', 'cunning', 0.35, 6); }],
      ['e', ({ s, a }) => { s.crowdNow('gasp', 0.8, 0.8); a.sfx('ooh', 1); }],
    ], 0.05),
    T('H', '*হারলে* কালকে ঘুমের ওষুধের ডোজটা একটু *বাড়ায়া* *দিয়েন,* একবারে যাতে *পরপারে* যাই!’', [
      ['s', ({ h }) => { h.gesture('L', 'rest'); h.emote('deadpan', 1, 4); h.fwdTarget = 0.7; h.blink(1); }],
      ['w6', ({ h }) => { h.beat('L', 0.4); h.emoteMix('deadpan', 'sad', 0.25, 4); }],
      ['w10', ({ h, s }) => { s.showScene('afterlife'); h.gesture('L', 'finger'); h.emote('deadpan', 1, 3); h.blink(1); }],
    ], 0.2),
    // ---------------------------------------------------------- the deadpan shrug + laughter
    B(7.2, [
      ['s', ({ h, s }) => { h.emote('deadpan', 1, 3); h.gesture('L', 'rest'); s.zoom(1.32, 800, 14, 7); }],
      [0.55, ({ h, d }) => { d.mic('low'); h.fwdTarget = 0; h.gesture('L', 'shrug'); h.emote('deadpan', 1, 6); h.setLook(0, 0); }],
      [0.85, ({ h, s, a }) => { h.blink(1); a.sfx('rimshot', 1); a.sfx('bigLaugh', 1); s.crowdNow('laugh', 1.2, 4.8); s.stomp(1.3); s.shake(4); s.lightFlash = 0.6; }],
      [1.5, ({ s }) => { s.zoom(1.0, 960, 16, 8); s.stomp(0.8); }],
      [2.6, ({ s, a }) => { s.stomp(0.7); a.sfx('stomp', 1); }],
      [3.8, ({ h }) => { h.emoteMix('deadpan', 'smirk', 0.45, 3); h.gesture('L', 'rest'); }],
      [4.4, ({ s }) => s.waiterLeave()],
      [5.8, ({ s, a }) => { s.fadeTarget = 1; s.fadeRate = 0.9; a.setMusicLevel(0.0); }],
    ], 0.1),
  ];
}

// =============================================================== MOVEMENT TEST
function testScript(): CueDef[] {
  const seg = (dur: number, cap: string, sub: string, f: Act): CueDef => ({
    who: 'N', dur, gap: 0,
    acts: [['s', (c) => { c.d.caption = cap; c.d.captionSub = sub; f(c); }]],
  });
  const faces = ['joy', 'laugh', 'sad', 'cry', 'angry', 'rage', 'fear', 'shock', 'disgust', 'smirk', 'thinking', 'shame', 'suspicious', 'love', 'cunning', 'sleepy', 'deadpan'];
  const gests = ['explain', 'point', 'finger', 'stop', 'count1', 'count2', 'count3', 'chin', 'heart', 'shrug', 'handsUp', 'rub', 'fist', 'facepalm'];
  const visSeq = ['AA', 'EE', 'OO', 'M', 'E', 'O', 'AA', 'M'] as const;
  const rep = (n: number, step: number, f: (i: number, c: DC) => void): [When, Act][] =>
    Array.from({ length: n }, (_, i) => [i * step, (c: DC) => f(i, c)] as [When, Act]);
  return [
    { who: 'N', dur: 3.2, gap: 0.2, acts: [['s', ({ h, s, d, a }) => {
      s.fadeTarget = 0; s.showScene('standby'); a.startAmbient(); a.startMusic(); h.x = 540; h.emote('neutral'); d.caption = 'IDLE · BREATHE · BLINK'; d.captionSub = 'weight shifts, hair + chain follow-through, eyes look around'; h.setLook(0.5, 0); s.spotTarget = 1;
    }], [1.3, ({ h }) => h.setLook(-0.5, 0.1)], [2.4, ({ h }) => h.setLook(0, 0)]] },
    seg(3.4, 'WALK', 'alternating legs · arm swing · hip sway · heel-to-toe · planted feet', ({ h }) => { h.emote('joy', 0.5); h.walkTo(800, 'walk'); }),
    seg(3.6, 'PROUD STRUT', 'chest out, chin up', ({ h }) => { h.emote('smirk'); h.walkTo(300, 'strut'); }),
    seg(3.4, 'SLOW SAD WALK', 'heavy steps, head down', ({ h }) => { h.emote('sad'); h.walkTo(620, 'sad'); }),
    seg(4.0, 'SNEAKY TIPTOE', 'crouched, high knees, side-eye', ({ h }) => { h.emote('suspicious'); h.walkTo(880, 'sneak'); }),
    seg(2.6, 'RUN', 'lean · pumping arms · both feet leave the ground · dust', ({ h }) => { h.emote('excited'); h.walkTo(120, 'run'); }),
    { who: 'N', dur: 3.4, gap: 0, acts: [['s', ({ h, d }) => { d.caption = 'JUMP'; d.captionSub = 'crouch → stretch → airborne tuck → landing squash'; h.emote('angry', 0.5); h.walkTo(540, 'walk'); }], [1.6, ({ h }) => h.jump()], [2.7, ({ h }) => h.emote('joy', 0.8)]] },
    { who: 'N', dur: 3.6, gap: 0, acts: [['s', ({ h, d }) => { d.caption = 'TRIP & RECOVER'; d.captionSub = 'balance lost · arms flail · foot catches · relief'; h.emote('neutral'); h.walkTo(380, 'angry', 0.8); }], [1.5, ({ h }) => { h.stumble(); h.emote('shock', 1, 24); }], [2.6, ({ h }) => h.emote('shame', 0.6, 8)]] },
    { who: 'N', dur: 6.2, gap: 0, acts: [['s', ({ h, d }) => { d.caption = 'DANCE'; d.captionSub = 'on the beat · knees · hips · arms · head bob'; h.walkTo(540, 'walk'); h.emote('joy'); }], [1.4, ({ h }) => { h.dancing = true; h.emote('laugh', 0.7, 8); }], [5.6, ({ h }) => { h.dancing = false; h.gesture('B', 'rest'); h.emote('neutral'); }]] },
    { who: 'N', dur: faces.length * 0.9 + 0.4, gap: 0, acts: [['s', ({ d }) => { d.caption = 'FACE ACTING'; }], ...rep(faces.length, 0.9, (i, { h, d }) => { h.emote(faces[i], 1, 9); d.captionSub = faces[i].toUpperCase() + ' — eyes · brows · cheeks · mouth act together'; })] },
    { who: 'N', dur: visSeq.length * 0.55 + 0.4, gap: 0, acts: [['s', ({ d, h }) => { d.caption = 'LIP SYNC'; h.emote('neutral'); }], ...rep(visSeq.length, 0.55, (i, { h, d }) => { const v = VIS[visSeq[i]]; h.setViseme(v.open, v.wide, 1); d.captionSub = 'mouth shape: ' + visSeq[i]; })] },
    { who: 'N', dur: gests.length * 0.85 + 0.6, gap: 0, acts: [['s', ({ h, d }) => { h.setViseme(0, 1, 0); d.caption = 'STORY GESTURES'; h.emote('smirk', 0.5); h.micHolder = 'R'; }], ...rep(gests.length, 0.85, (i, { h, d }) => { h.gesture('L', gests[i]); h.beat('L', 0.8); d.captionSub = gests[i]; })] },
    { who: 'N', dur: 1.2, gap: 0, acts: [['s', ({ h, s }) => { h.gesture('B', 'rest'); h.emote('neutral'); s.fadeTarget = 0; }]] },
  ];
}
void H;
