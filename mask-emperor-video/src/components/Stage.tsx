import { useMemo } from 'react';
import { getVisual } from '../engine/acting';
import type { Line, MouthDriver, Overlay, Project, Shot } from '../engine/types';
import { clamp } from '../engine/types';
import { CharacterFigure } from './Character';
import { Vignette } from './Scenery';

const BN = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export const bn = (n: number | string) => String(n).replace(/\d/g, (d) => BN[+d]);

interface Word { w: string; key: boolean }
function parseWords(text: string): Word[] {
  const out: Word[] = [];
  let inKey = false;
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    const starts = raw.startsWith('*');
    const ends = raw.endsWith('*') || /\*[^\w]*$/.test(raw);
    if (starts) inKey = true;
    out.push({ w: raw.replace(/\*/g, ''), key: inKey });
    if (ends && inKey) inKey = false;
  }
  return out;
}

const chunkCache = new Map<string, { chunks: Word[][]; cum: number[]; total: number }>();
function chunkify(text: string) {
  const hit = chunkCache.get(text);
  if (hit) return hit;
  const words = parseWords(text);
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  let chars = 0;
  for (const w of words) {
    cur.push(w);
    chars += w.w.length;
    const brk = /[।,?!…—:]$/.test(w.w);
    if (cur.length >= 4 || chars > 22 || brk) { chunks.push(cur); cur = []; chars = 0; }
  }
  if (cur.length) chunks.push(cur);
  const cum: number[] = [];
  let total = 0;
  for (const c of chunks) { cum.push(total); total += c.reduce((a, w) => a + w.w.length + 1, 0); }
  const out = { chunks, cum, total: Math.max(1, total) };
  chunkCache.set(text, out);
  return out;
}

function activeLine(p: Project, t: number, drive: MouthDriver): { line: Line; idx: number } | null {
  let best: Line | null = null;
  for (const l of p.lines) {
    if (t >= l.t0 && t <= l.t1 + 0.35) { if (!best || l.t0 > best.t0) best = l; }
  }
  if (!best) {
    // voice may still be talking after its window
    for (const l of p.lines) {
      if (t > l.t1 && t < l.t1 + 3 && drive(l, t) !== null) { best = l; }
    }
  }
  if (!best) return null;
  const { chunks, cum, total } = chunkify(best.text);
  const u = drive(best, t);
  const frac = u === null ? (t < best.t0 + 0.5 ? 0 : 0.999) : u;
  const pos = frac * total;
  let idx = 0;
  for (let i = 0; i < chunks.length; i++) if (cum[i] <= pos) idx = i;
  return { line: best, idx };
}

function heartPulse(p: Project, t: number) {
  for (const e of p.sfx) {
    if (e.type === 'heart' && t >= e.t && t < e.t + (e.dur ?? 1)) {
      const ph = (t - e.t) % 0.92;
      if (ph < 0.14) return 1 - ph / 0.14;
      if (ph > 0.24 && ph < 0.36) return 0.6 * (1 - (ph - 0.24) / 0.12);
    }
  }
  return 0;
}

function OverlayView({ o, t }: { o: Overlay; t: number }) {
  const age = t - o.t0;
  const pop = 1 + 0.28 * Math.max(0, 1 - age * 5);
  const fadeOut = clamp((o.t1 - t) / 0.25);
  const base: React.CSSProperties = { position: 'absolute', left: 0, right: 0, textAlign: 'center', opacity: fadeOut, pointerEvents: 'none' };
  switch (o.kind) {
    case 'title':
      return (
        <div style={{ ...base, top: '6.5%', transform: `scale(${pop})` }}>
          <div className="title-glow">{o.text}</div>
        </div>
      );
    case 'reveal':
      return (
        <div style={{ ...base, top: '9%', transform: `scale(${pop})` }}>
          <div className="reveal-text">{o.text}</div>
        </div>
      );
    case 'badge':
      return (
        <div style={{ ...base, top: '3.2%', textAlign: 'left', paddingLeft: '5%', transform: `translateX(${-Math.max(0, 1 - age * 6) * 30}%)` }}>
          <span className="badge-pill">{o.text}</span>
        </div>
      );
    case 'name':
      return (
        <div style={{ ...base, top: '17%', transform: `scale(${pop})` }}>
          <div className="name-card">
            <div style={{ fontSize: '2.6cqw', letterSpacing: '0.2em', color: '#ffe14a' }}>{o.sub}</div>
            <div style={{ fontSize: '8cqw', lineHeight: 1.1 }}>{o.text}</div>
          </div>
        </div>
      );
    case 'countdown': {
      const left = Math.max(0, 60 - Math.floor(age));
      const urgent = left <= 52;
      return (
        <div style={{ ...base, top: '3.4%', textAlign: 'right', paddingRight: '5%' }}>
          <span className="countdown" style={{ color: urgent ? '#ff3b3b' : '#ffe14a' }}>⏱ ০:{bn(String(left).padStart(2, '0'))}</span>
        </div>
      );
    }
    case 'options':
      return (
        <div style={{ ...base, top: '72.2%', padding: '0 4%', transform: `translateY(${Math.max(0, 1 - age * 5) * 12}%)` }}>
          <div className="opt-card opt-red">{o.text}</div>
          <div className="opt-card opt-blue">{o.sub}</div>
        </div>
      );
  }
}

function SubtitleView({ p, t, drive, low }: { p: Project; t: number; drive: MouthDriver; low: boolean }) {
  const a = activeLine(p, t, drive);
  if (!a) return null;
  const chunk = chunkify(a.line.text).chunks[a.idx];
  if (!chunk) return null;
  return (
    <div className="sub-wrap" style={{ bottom: low ? '2.6%' : '10.5%' }}>
      <div className="sub">
        {chunk.map((w, i) => (
          <span key={i} style={{ color: w.key ? '#ffe14a' : '#fff' }}>{w.w}{' '}</span>
        ))}
      </div>
    </div>
  );
}

export function currentShot(p: Project, t: number): { shot: Shot; idx: number } {
  let idx = p.shots.length - 1;
  for (let i = 0; i < p.shots.length; i++) if (t >= p.shots[i].t0 && t < p.shots[i].t1) { idx = i; break; }
  return { shot: p.shots[idx], idx };
}

export function Stage({ project, t, drive }: { project: Project; t: number; drive: MouthDriver }) {
  const { shot, idx } = currentShot(project, t);
  const lt = t - shot.t0;
  const cam = shot.cam ? shot.cam(t) : { z: 1, x: 540, y: 960 };
  const pulse = useMemo(() => heartPulse(project, t), [project, t]);
  const vacuum = (project.muteWindows ?? []).some(([a, b]) => t >= a && t < b);
  const fadeBlack = clamp((t - (project.duration - 0.32)) / 0.26);
  const tint = shot.look === 'cold' ? { c: '#0a2a60', o: 0.14 } : shot.look === 'warm' ? { c: '#ff8a1f', o: 0.1 } : shot.look === 'dim' ? { c: '#12081c', o: 0.2 } : null;

  return (
    <div className="stage" style={{ filter: vacuum ? 'grayscale(1) contrast(1.15)' : undefined }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
        <defs>
          <clipPath id="frame"><rect x={0} y={0} width={1080} height={1920} /></clipPath>
        </defs>
        <g clipPath="url(#frame)">
          <g transform={`translate(540,960) scale(${cam.z * (1 + pulse * 0.006)}) translate(${-cam.x},${-cam.y})`}>
            <g key={`bg${idx}`}>{shot.bg(lt, t)}</g>
            {shot.cast.map((m, i) => {
              const v = getVisual(m, t, project.lines, drive);
              const fig = <CharacterFigure key={`c${idx}-${i}`} v={v} x={m.x} y={m.y} s={m.s} flip={m.flip} tilt={m.tilt} />;
              if (!m.clip) return fig;
              const cid = `clip${idx}-${i}`;
              return (
                <g key={`cw${idx}-${i}`}>
                  <clipPath id={cid}>
                    {m.clip.type === 'rect' ? <rect x={m.clip.x} y={m.clip.y} width={m.clip.w} height={m.clip.h} /> : <circle cx={m.clip.cx} cy={m.clip.cy} r={m.clip.r} />}
                  </clipPath>
                  <rect
                    x={m.clip.type === 'circle' ? m.clip.cx - m.clip.r : m.clip.x}
                    y={m.clip.type === 'circle' ? m.clip.cy - m.clip.r : m.clip.y}
                    width={m.clip.type === 'circle' ? m.clip.r * 2 : m.clip.w}
                    height={m.clip.type === 'circle' ? m.clip.r * 2 : m.clip.h}
                    fill="none"
                  />
                  <g clipPath={`url(#${cid})`}>{fig}</g>
                  {m.ring && m.clip.type === 'circle' && <circle cx={m.clip.cx} cy={m.clip.cy} r={m.clip.r} fill="none" stroke={m.ring} strokeWidth={12} />}
                </g>
              );
            })}
            {shot.fg && <g key={`fg${idx}`}>{shot.fg(lt, t)}</g>}
          </g>
          {tint && <rect x={0} y={0} width={1080} height={1920} fill={tint.c} opacity={tint.o} />}
          <Vignette strength={vacuum ? 0.85 : 0.45} pulse={pulse} />
        </g>
      </svg>
      {project.overlays.filter((o) => t >= o.t0 && t < o.t1).map((o, i) => <OverlayView key={i} o={o} t={t} />)}
      <SubtitleView p={project} t={t} drive={drive} low={shot.subPos === 'low'} />
      {fadeBlack > 0 && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, background: '#000', opacity: fadeBlack, pointerEvents: 'none' }}
        />
      )}
    </div>
  );
}
