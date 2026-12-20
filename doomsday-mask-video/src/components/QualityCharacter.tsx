import { useMemo } from 'react';
import type { Kind, Cue, Line } from '../lib/anim';
import type { CastCue, CastMember, CharKey, Emo, Line as RichLine, MouthDriver } from '../engine/types';
import { getVisual } from '../engine/acting';
import { CharacterFigure } from './LegacyCharacter';
import { getCharacterState } from './Character';

const KEY: Record<Kind, CharKey> = { doom: 'tyrant', tony: 'arin', peter: 'kai', strange: 'orren' };
const EMO: Record<string, Emo> = {
  normal: 'normal', cold: 'cold', angry: 'angry', sad: 'sad', shocked: 'shocked', fear: 'fear',
  thinking: 'thinking', cry: 'grief', smirk: 'mad', happy: 'happy',
};
type RichGestureName = import('../engine/types').GestName;
const GESTURE: Record<string, RichGestureName> = {
  maskUp: 'toMask', maskOff: 'maskOff', aim: 'aim', switch: 'device', book: 'grab',
  raiseArms: 'defend', stop: 'stop', chin: 'chin', facepalm: 'face', freeze: 'freeze',
  gasp: 'gasp', heart: 'heart', point: 'point', fist: 'fist', raiseFinger: 'warn', openPalms: 'explain',
};

export const richLines: RichLine[] = [];
const richLineIds = new Map<string, string>();
export function registerRichLines(lines: Line[]) {
  if (richLines.length) return richLines;
  lines.forEach((l, i) => {
    const id = `doomsday-line-${i}`;
    richLineIds.set(`${l.who}:${l.t0}`, id);
    richLines.push({
      id,
      who: l.who === 'narrator' ? 'narrator' : KEY[l.who],
      t0: l.t0,
      t1: l.t1,
      text: l.text.replace(/\[\[/g, '*').replace(/\]\]/g, '*'),
      style: l.who === 'peter' ? 'tremble' : l.who === 'strange' ? 'shout' : l.who === 'doom' ? 'cold' : l.style,
    });
  });
  return richLines;
}

export const timelineMouth: MouthDriver = (line, t) => {
  if (t < line.t0 || t > line.t1) return null;
  return (t - line.t0) / Math.max(0.001, line.t1 - line.t0);
};

function cueFor(cues: Cue[], kind: Kind, t: number): CastCue {
  const own = cues.filter((c) => c.c === kind);
  const emos = own.filter((c) => c.emo && c.t0 <= t);
  const emo: [number, Emo][] = emos.length ? [[0, EMO[emos[0].emo!]]] : [[0, 'normal']];
  for (const c of emos.slice(1)) emo.push([c.t0, EMO[c.emo!]]);
  const gest: NonNullable<CastCue['gest']> = [];
  const blinks: number[] = [];
  const look: [number, number, number][] = [];
  const dx: [number, number][] = [];
  for (const c of own) {
    if (c.g) {
      const name = GESTURE[c.g];
      if (name) gest.push({ t: c.t0, name, dur: Math.max(0.15, (c.t1 ?? c.t0 + 0.8) - c.t0) });
    }
    if (c.blink) blinks.push(c.t0);
    if (c.look) {
      const [x, y] = c.look === 'L' ? [-0.7, 0] : c.look === 'R' ? [0.7, 0] : c.look === 'down' ? [0, 0.7] : [0, 0];
      look.push([c.t0, x, y]);
    }
    if (c.dx !== undefined) dx.push([c.t0, c.dx]);
    if (c.head === 'nod') gest.push({ t: c.t0, name: 'nod', dur: Math.max(0.2, (c.t1 ?? c.t0 + 0.8) - c.t0) });
    if (c.head === 'shake') gest.push({ t: c.t0, name: 'shakeHead', dur: Math.max(0.2, (c.t1 ?? c.t0 + 0.8) - c.t0) });
  }
  return { emo, gest, blinks, look: look.length ? look : [[0, 0, 0]], dx: dx.length ? dx : [[0, 0]] };
}

export function RichCharacterFigure({ kind, x, y, s, t, cues, lines, maskOffAt, redEyes }: {
  kind: Kind; x: number; y: number; s: number; t: number; cues: Cue[]; lines: Line[]; maskOffAt: number; redEyes?: boolean;
}) {
  const simple = getCharacterState(cues, lines, kind, t);
  const cast: CastMember = useMemo(() => ({
    key: KEY[kind],
    x,
    y: y - 480,
    s,
    cue: cueFor(cues, kind, t),
  }), [kind, x, y, s, cues, t]);
  const extras: CastMember['extras'] = {};
  if (kind === 'doom') {
    extras.hood = true;
    extras.scar = true;
    extras.dark = true;
    extras.red = !!redEyes;
    extras.mask = t < maskOffAt ? 'on' : t < maskOffAt + 1.4 ? 'fly' : 'off';
    extras.maskP = (t - maskOffAt) / 1.4;
  }
  if (kind === 'peter') {
    extras.blood = true;
    extras.bruise = true;
    extras.tears = simple.emo.tilt < -10 ? 1 : 0;
  }
  const activeGesture = simple.gesture?.name;
  if (activeGesture === 'switch') extras.holding = 'device';
  if (activeGesture === 'book') extras.holding = 'book';
  cast.extras = extras;
  const visual = getVisual(cast, t, registerRichLines(lines), timelineMouth);
  // The rich rig's local origin is its torso centre, so lift it into the supplied shot's floor position.
  return <CharacterFigure v={visual} x={x} y={y - 480} s={s} />;
}
