import type { Line, Overlay, Panel, Project } from '../lib/anim';
import { activeShot, bn, cameraAt, clamp } from '../lib/anim';
import { RichCharacterFigure } from './QualityCharacter';
import { QualityBackground, QualityProp } from './QualityBackgrounds';

interface Word { w: string; key: boolean }
function parseWords(text: string): Word[] {
  const out: Word[] = [];
  let key = false;
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    if (raw.startsWith('[[')) key = true;
    out.push({ w: raw.replace(/\[\[|\]\]/g, ''), key });
    if (raw.includes(']]')) key = false;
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
    const brk = /[।?!…—:]$/.test(w.w);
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

function activeLine(p: Project, t: number) {
  let best: Line | undefined;
  for (const l of p.lines) if (t >= l.t0 && t <= l.t1 + 0.22) { if (!best || l.t0 > best.t0) best = l; }
  if (!best) return null;
  const { chunks, cum, total } = chunkify(best.text);
  const u = clamp((t - best.t0 - 0.05) / Math.max(0.1, best.t1 - best.t0 - 0.15));
  const pos = u * total;
  let idx = 0;
  for (let i = 0; i < chunks.length; i++) if (cum[i] <= pos) idx = i;
  return chunks[idx];
}

function panelViewport(panel: Panel) {
  if (panel.rect) return { x: panel.rect.x, y: panel.rect.y, w: panel.rect.w, h: panel.rect.h, cx: panel.rect.x + panel.rect.w / 2, cy: panel.rect.y + panel.rect.h / 2 };
  if (panel.circle) return { x: panel.circle.cx - panel.circle.r, y: panel.circle.cy - panel.circle.r, w: panel.circle.r * 2, h: panel.circle.r * 2, cx: panel.circle.cx, cy: panel.circle.cy };
  return { x: 0, y: 0, w: 1080, h: 1920, cx: 540, cy: 960 };
}

function PanelView({ panel, t, local, duration, project, uid }: { panel: Panel; t: number; local: number; duration: number; project: Project; uid: string }) {
  const vp = panelViewport(panel);
  const cam = cameraAt(panel.cam, local, duration, panel.cast ?? []);
  const clipId = `${uid}-clip`;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          {panel.rect ? <rect x={panel.rect.x} y={panel.rect.y} width={panel.rect.w} height={panel.rect.h} /> : panel.circle ? <circle cx={panel.circle.cx} cy={panel.circle.cy} r={panel.circle.r} /> : <rect x={0} y={0} width={1080} height={1920} />}
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${vp.cx} ${vp.cy}) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`}>
          <QualityBackground id={panel.bg} t={t} uid={uid} />
          {(panel.props ?? []).map((p, i) => <QualityProp key={i} p={p} t={t} />)}
          {(panel.cast ?? []).map((m, i) => (
            <RichCharacterFigure
              key={`${m.id}-${i}`}
              kind={m.id}
              x={m.x}
              y={m.y}
              s={m.s}
              t={t}
              cues={project.cues}
              lines={project.lines}
              maskOffAt={project.maskOffAt}
              redEyes={m.redEyes}
            />
          ))}
        </g>
        {panel.rect && <rect x={panel.rect.x} y={panel.rect.y} width={panel.rect.w} height={panel.rect.h} fill="none" stroke="#05050a" strokeWidth={14} />}
        {panel.circle && <circle cx={panel.circle.cx} cy={panel.circle.cy} r={panel.circle.r} fill="none" stroke="#ffd36b" strokeWidth={12} />}
      </g>
    </g>
  );
}

function OverlayView({ o, t }: { o: Overlay; t: number }) {
  const age = t - o.t0;
  const fade = clamp((o.t1 - t) / 0.25);
  if (o.kind === 'hook') {
    return (
      <div className="overlay hook" style={{ opacity: fade, transform: `scale(${1 + 0.2 * Math.max(0, 1 - age * 5)})` }}>
        <div className="hook-text">{o.text}</div>
        <div className="hook-sub">২৮ সেকেন্ডে পুরো মাল্টিভার্স থমকে যাবে</div>
      </div>
    );
  }
  if (o.kind === 'options') {
    return (
      <div className="overlay options" style={{ opacity: fade }}>
        <div className="option red"><b>১ = ডুমকে মারো</b><span>টনি স্টার্কের আত্মত্যাগ ইতিহাস থেকে মুছে যাবে</span></div>
        <div className="option gold"><b>২ = সুযোগ দাও</b><span>আমাদের পৃথিবী আজই শেষ হবে</span></div>
      </div>
    );
  }
  return null;
}

function Timer({ t }: { t: number }) {
  const left = Math.max(0, 60 - Math.floor(t - 65));
  return <div className="timer">⏱ ০:{bn(String(left).padStart(2, '0'))}</div>;
}

function Subtitle({ project, t }: { project: Project; t: number }) {
  const chunk = activeLine(project, t);
  if (!chunk) return null;
  return <div className="subtitle">{chunk.map((w, i) => <span key={i} style={{ color: w.key ? '#ffe14a' : '#fff' }}>{w.w}{' '}</span>)}</div>;
}

export function Stage({ project, t }: { project: Project; t: number }) {
  const { shot, idx } = activeShot(project, t);
  const local = t - shot.t0;
  const duration = shot.t1 - shot.t0;
  let mood = project.moods[0]?.m ?? 'none';
  for (const m of project.moods) if (t >= m.t) mood = m.m;
  const vacuum = t >= 27.95 && t < 31.4;
  const fade = clamp((t - (project.duration - 0.32)) / 0.26);
  const moodColor = mood === 'dark' ? '#080a18' : mood === 'tense' ? '#4c071c' : mood === 'tragic' ? '#19132e' : mood === 'cyber' ? '#032c39' : 'transparent';
  const moodOpacity = mood === 'none' ? 0 : mood === 'tragic' ? 0.25 : 0.18;
  const showTimer = shot.panels.some((p) => p.timer);
  return (
    <div className="stage" style={{ filter: vacuum ? 'grayscale(1) contrast(1.15)' : undefined }}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`vignette-${idx}`}>
            <stop offset="55%" stopColor="#000" stopOpacity={0} />
            <stop offset="100%" stopColor="#000" stopOpacity={0.72} />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="#030308" />
        {shot.panels.map((p, i) => <PanelView key={i} panel={p} t={t} local={local} duration={duration} project={project} uid={`p${idx}-${i}`} />)}
        {mood !== 'none' && <rect width={1080} height={1920} fill={moodColor} opacity={moodOpacity} pointerEvents="none" />}
        <rect width={1080} height={1920} fill={`url(#vignette-${idx})`} pointerEvents="none" />
      </svg>
      {showTimer && <Timer t={t} />}
      {project.overlays.filter((o) => t >= o.t0 && t < o.t1).map((o, i) => <OverlayView key={i} o={o} t={t} />)}
      <Subtitle project={project} t={t} />
      {fade > 0 && <div className="fade-black" style={{ opacity: fade }} />}
    </div>
  );
}