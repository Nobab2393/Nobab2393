// Character sheet: front / side / back views + face states, all idling (breathing, blinking).
import { Actor, HERO } from './actor';
import { INK, TAU, type Ctx } from './core';
import { drawHead, faceOf } from './face';
import { FONT } from './screenfx';
import { W, H } from './stage';

const FACES = ['neutral', 'deadpan', 'joy', 'laugh', 'smirk', 'sad', 'cry', 'angry', 'fear', 'shock', 'disgust', 'thinking', 'shame', 'suspicious', 'cunning', 'helpless'];
const LABEL: Record<string, string> = { neutral: 'NEUTRAL', deadpan: 'DEADPAN', joy: 'JOY', laugh: 'LAUGH', smirk: 'SMIRK', sad: 'SAD', cry: 'CRY', angry: 'ANGRY', fear: 'FEAR', shock: 'SHOCK', disgust: 'DISGUST', thinking: 'THINKING', shame: 'SHAME', suspicious: 'SUSPICIOUS', cunning: 'CUNNING', helpless: 'HELPLESS' };

export class CharacterSheet {
  t = 0;
  views: { a: Actor; label: string; x: number }[];
  constructor() {
    const mk = (x: number, turn: number, back: boolean, seed: number) => {
      const a = new Actor(HERO, x, 800, seed);
      a.spec = { ...HERO, scale: 0.78 };
      a.turnIdle = turn;
      a.back = back;
      a.turn = turn;
      a.emote('smirk', 0.5, 6);
      a.gesture('R', 'micOut');
      a.gesture('L', 'rest');
      if (back) a.micHolder = null;
      return a;
    };
    this.views = [
      { a: mk(200, 0, false, 3), label: 'FRONT', x: 200 },
      { a: mk(540, 0.9, false, 5), label: 'SIDE (3/4)', x: 540 },
      { a: mk(880, 0, true, 8), label: 'BACK', x: 880 },
    ];
  }
  update(dt: number) {
    this.t += dt;
    this.views.forEach((v) => {
      v.a.update(dt, this.t);
      v.a.setViseme(0, 1, 0);
    });
  }
  draw(ctx: Ctx) {
    const t = this.t;
    ctx.fillStyle = '#f3e7cf';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? '#efe0c3' : '#f6ecd8';
      ctx.fillRect(0, i * 140, W, 70);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `900 76px ${FONT}`;
    ctx.lineWidth = 14;
    ctx.strokeStyle = INK;
    ctx.strokeText('CHARACTER SHEET', W / 2, 96);
    ctx.fillStyle = '#ffe11c';
    ctx.fillText('CHARACTER SHEET', W / 2, 96);
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = INK;
    ctx.fillText('রনি — The Stand-up Comic · 2D cel-shaded', W / 2, 172);
    // views
    this.views.forEach((v) => {
      ctx.fillStyle = 'rgba(30,20,50,0.14)';
      ctx.beginPath();
      ctx.ellipse(v.x, 806, 150, 22, 0, 0, TAU);
      ctx.fill();
      v.a.draw(ctx);
      ctx.font = `900 40px ${FONT}`;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.strokeText(v.label, v.x, 860);
      ctx.fillText(v.label, v.x, 860);
    });
    // palette
    const pal: [string, string][] = [['skin', HERO.skin], ['hair', HERO.head.hair], ['jacket', HERO.jacket], ['tee', HERO.tee], ['jeans', HERO.pants], ['shoes', HERO.shoes], ['gold', HERO.gold]];
    pal.forEach(([n, c], i) => {
      const x = 120 + i * 140;
      ctx.beginPath();
      ctx.arc(x, 935, 34, 0, TAU);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.font = `800 24px ${FONT}`;
      ctx.fillStyle = INK;
      ctx.fillText(n.toUpperCase(), x, 990);
    });
    // face states
    ctx.font = `900 44px ${FONT}`;
    ctx.fillStyle = INK;
    ctx.fillText('FACE STATES — every emotion readable', W / 2, 1040);
    FACES.forEach((f, i) => {
      const cx = 140 + (i % 4) * 267;
      const cy = 1172 + Math.floor(i / 4) * 190;
      const face = { ...faceOf(f) };
      const bl = Math.min(1, (((t + i * 0.7) % 3.3) < 0.12 ? 1 : 0));
      face.eyeL *= 1 - bl;
      face.eyeR *= 1 - bl;
      face.pupX += Math.sin(t * 0.7 + i) * 0.1;
      face.browL += Math.sin(t * 1.2 + i) * 0.05;
      ctx.fillStyle = '#fff7e6';
      ctx.beginPath();
      ctx.roundRect(cx - 124, cy - 98, 248, 188, 24);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      drawHead(ctx, HERO.head, face, { x: cx, y: cy + 8, r: 56, rot: 0, turn: 0, t });
      ctx.font = `900 22px ${FONT}`;
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(LABEL[f], cx, cy + 76);
    });
    ctx.font = `700 26px ${FONT}`;
    ctx.fillStyle = '#6a5a7a';
    ctx.fillText('same face · hair · clothes · proportions in every scene', W / 2, 1880);
  }
}
