"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Engine, findShot, NAMES, type CamKey, type Kind, type Panel, type Project, type Shot, type Snap } from "@/lib/anim";
import { Director } from "@/lib/audio";
import Character from "./Character";
import { Bg, Prop } from "./Backgrounds";

const FPS = 24;
const WHO_COL: Record<Kind, string> = { kiran: "#17a2a2", vanta: "#8a3dff", sorin: "#c23a5a", arian: "#f2b632" };

function ease(u: number) {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function resolveKey(panel: Panel, k: CamKey, snap: Snap) {
  if (k.follow) {
    const m = panel.cast.find((c) => c.id === k.follow!.id);
    const cs = snap.chars[k.follow.id];
    if (m && cs) {
      return {
        fx: m.x + cs.dx + (k.follow.lx + cs.pose.headX) * m.s,
        fy: m.y + (m.kneel ? 150 * m.s : 0) + (k.follow.ly + cs.pose.headY) * m.s,
        z: k.z,
      };
    }
  }
  return { fx: k.fx, fy: k.fy, z: k.z };
}

function camAt(panel: Panel, u: number, snap: Snap) {
  if (!panel.cam) return { fx: 540, fy: 960, z: 1 };
  const a = resolveKey(panel, panel.cam.from, snap);
  const b = resolveKey(panel, panel.cam.to, snap);
  const e = ease(u);
  const ef = 1 - Math.pow(1 - e, 2);
  return { fx: a.fx + (b.fx - a.fx) * ef, fy: a.fy + (b.fy - a.fy) * ef, z: a.z * Math.pow(b.z / a.z, e) };
}

function PanelView({ panel, shot, snap, idx, uid, theme }: { panel: Panel; shot: Shot; snap: Snap; idx: number; uid: string; theme?: Project["theme"] }) {
  const t = snap.t;
  const u = (t - shot.t0) / Math.max(0.001, shot.t1 - shot.t0);
  const circ = panel.circle;
  const rect = panel.rect ?? { x: 0, y: 0, w: 1080, h: 1920 };
  const w = circ ? circ.r * 2 : rect.w;
  const h = circ ? circ.r * 2 : rect.h;
  const cx = circ ? circ.cx : rect.x + rect.w / 2;
  const cy = circ ? circ.cy : rect.y + rect.h / 2;
  const c = camAt(panel, u, snap);
  const fx = Math.min(Math.max(c.fx, w / (2 * c.z)), 1080 - w / (2 * c.z));
  const fy = Math.min(Math.max(c.fy, h / (2 * c.z)), 1920 - h / (2 * c.z));
  const clipId = `${uid}pc${idx}`;
  return (
    <g>
      <clipPath id={clipId}>
        {circ ? <circle cx={circ.cx} cy={circ.cy} r={circ.r} /> : <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} />}
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${cx} ${cy}) scale(${c.z}) translate(${-fx} ${-fy})`}>
          <Bg id={panel.bg} t={t} u={u} timerT0={theme === "doomsday" ? 52 : 65} />
          {panel.cast.map((m) => {
            const cs = snap.chars[m.id];
            if (!cs) return null;
            return (
              <g key={m.id}>
                <ellipse cx={m.x + cs.dx} cy={m.y + 4} rx={(m.kneel ? 150 : 100) * m.s} ry={16 * m.s} fill="#000" opacity={0.28} />
                <g transform={`translate(${m.x + cs.dx} ${m.y}) scale(${m.s})`}>
                  <Character snap={cs} kneel={m.kneel} red={m.redEyes} theme={theme} />
                </g>
              </g>
            );
          })}
          {(panel.props ?? []).map((p, i) => <Prop key={i} def={p} t={t} u={u} />)}
        </g>
      </g>
      {circ && <circle cx={circ.cx} cy={circ.cy} r={circ.r} fill="none" stroke="#fff" strokeWidth={10} />}
      {circ && <circle cx={circ.cx} cy={circ.cy} r={circ.r + 6} fill="none" stroke="#17101f" strokeWidth={6} />}
    </g>
  );
}

function Sub({ text }: { text: string }) {
  const parts = text.split(/(\[\[.*?\]\])/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[[") ? <span key={i} style={{ color: "#ffd400" }}>{p.slice(2, -2)}</span> : <span key={i}>{p}</span>,
      )}
    </>
  );
}

export interface Chapter { name: string; t: number }

export default function Stage({ project, chapters, title }: { project: Project; chapters?: Chapter[]; title?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const engineRef = useRef<Engine | null>(null);
  const audioRef = useRef<Director | null>(null);
  const tRef = useRef(0);
  const loopRef = useRef(true);
  const mutedRef = useRef(false);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(true);
  const [subs, setSubs] = useState(true);
  const [voice, setVoice] = useState<"unknown" | "ok" | "none">("unknown");

  const moodAt = useCallback((t: number) => {
    let m: (typeof project.moods)[number] | undefined;
    for (const x of project.moods) if (x.t <= t) m = x;
    return m?.m ?? "none";
  }, [project]);

  useEffect(() => {
    const eng = new Engine(project);
    const au = new Director();
    au.onVoiceStatus = setVoice;
    au.initVoices();
    engineRef.current = eng;
    audioRef.current = au;
    tRef.current = 0;
    setSnap(eng.step(0, 0.0001));
    return () => { au.stopAll(); engineRef.current = null; audioRef.current = null; };
  }, [project]);

  useEffect(() => { loopRef.current = loop; }, [loop]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const frame = 1000 / FPS;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const el = now - last;
      if (el < frame - 2) return;
      last = now;
      const eng = engineRef.current, au = audioRef.current;
      if (!eng || !au) return;
      const dt = Math.min(0.08, el / 1000);
      let prev = tRef.current;
      let t = prev + dt;
      let ended = false;
      if (t >= project.duration) {
        if (loopRef.current) {
          au.cancelSpeech();
          eng.reset(0);
          prev = -0.001;
          t = 0.0001;
        } else { t = project.duration - 0.001; ended = true; }
      }
      // events
      for (const l of eng.lines) if (l.t1 > prev && l.t1 <= t) au.cancelSpeech();
      for (const l of eng.lines) if (l.t0 > prev && l.t0 <= t) au.speak(l.plain, l.who, l.t1 - l.t0);
      for (const e of project.sfx) if (e.t > prev && e.t <= t) au.play(e.k);
      for (const m of project.moods) if (m.t > prev && m.t <= t) au.setMood(m.m);
      tRef.current = t;
      setSnap(eng.step(t, dt));
      if (ended) { setPlaying(false); au.stopAll(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, project]);

  const play = () => {
    const au = audioRef.current;
    if (!au) return;
    au.ensure();
    au.resume();
    if (tRef.current >= project.duration - 0.01) { tRef.current = 0; engineRef.current?.reset(0); }
    au.setMood(moodAt(tRef.current));
    setPlaying(true);
  };
  const pause = () => { audioRef.current?.suspend(); setPlaying(false); };
  const seek = (t: number) => {
    const eng = engineRef.current, au = audioRef.current;
    if (!eng || !au) return;
    au.cancelSpeech();
    tRef.current = t;
    eng.reset(t);
    setSnap(eng.step(t, 0.0001));
    if (playing) { au.ensure(); au.setMood(moodAt(t)); }
  };
  useEffect(() => {
    (window as Window & { __exportSeek?: (t: number) => void }).__exportSeek = seek;
    return () => { delete (window as Window & { __exportSeek?: (t: number) => void }).__exportSeek; };
  }, [seek]);
  const toggleMute = () => { const m = !mutedRef.current; mutedRef.current = m; setMuted(m); audioRef.current?.setMuted(m); };

  const t = snap?.t ?? 0;
  const shot = snap ? findShot(project, t) : undefined;
  const overlays = project.overlays.filter((o) => t >= o.t0 && t < o.t1);
  const fade = Math.max(0, (t - (project.duration - 0.14)) / 0.14);
  const pulse = 1 + Math.sin(t * 7) * 0.03;

  return (
    <div className="flex flex-col items-center gap-3">
      {title && <h2 className="text-lg font-bold text-white">{title}</h2>}
      <div
        data-record-stage
        className="relative overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/20"
        style={{ aspectRatio: "9 / 16", width: "min(100%, calc(78vh * 9 / 16))", containerType: "inline-size" }}
      >
        {snap && shot && (
          <svg viewBox="0 0 1080 1920" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
            <rect width={1080} height={1920} fill="#000" />
            {shot.panels.map((p, i) => <PanelView key={`${shot.t0}-${i}`} panel={p} shot={shot} snap={snap} idx={i} uid={uid} theme={project.theme} />)}
            {shot.panels.length > 1 && <line x1={0} y1={960} x2={1080} y2={960} stroke="#fff" strokeWidth={10} />}
          </svg>
        )}

        {overlays.map((o, i) => {
          if (o.kind === "hook")
            return (
              <div key={i} className="absolute inset-x-0 text-center" style={{ top: "5%", padding: "0 4cqw", whiteSpace: "pre-line", transform: `scale(${pulse})`, fontSize: project.theme === "doomsday" ? "6.2cqw" : "8.4cqw", lineHeight: 1.25, fontWeight: 900, color: "#ffd400", textShadow: "0 0 3cqw #ff1f2d, 0 0 6cqw #ff1f2d, 0 0.6cqw 0 #3a0008", WebkitTextStroke: "0.7cqw #2a0008", paintOrder: "stroke fill" }}>
                {o.text}
              </div>
            );
          if (o.kind === "options")
            return (
              <div key={i} className="absolute inset-x-0 flex flex-col gap-[2cqw]" style={{ top: "63%", padding: "0 5cqw" }}>
                <div style={{ background: "#2a0509e6", border: "0.9cqw solid #ff3a52", borderRadius: "3cqw", padding: "2cqw 3cqw", color: "#fff", fontSize: "5.2cqw", fontWeight: 900, lineHeight: 1.25 }}>
                  <span style={{ color: "#ff5a6e" }}>{o.optionOne ?? "১ = ভ্যান্টাকে মারো"}</span><br />
                  <span style={{ fontSize: "3.8cqw", fontWeight: 700 }}>{o.detailOne ?? "আরিয়ানের আত্মত্যাগ ইতিহাস থেকে মুছে যাবে"}</span>
                </div>
                <div style={{ background: "#2b1d05e6", border: "0.9cqw solid #ffd400", borderRadius: "3cqw", padding: "2cqw 3cqw", color: "#fff", fontSize: "5.2cqw", fontWeight: 900, lineHeight: 1.25 }}>
                  <span style={{ color: "#ffd400" }}>{o.optionTwo ?? "২ = সুযোগ দাও"}</span><br />
                  <span style={{ fontSize: "3.8cqw", fontWeight: 700 }}>{o.detailTwo ?? "আমাদের পৃথিবী আজই শেষ হবে"}</span>
                </div>
              </div>
            );
          return (
            <div key={i} className="absolute left-0 top-[3%] rounded-r-full bg-black/70 px-[3cqw] py-[1cqw] text-white" style={{ fontSize: "3.6cqw", fontWeight: 700 }}>
              {o.text}
            </div>
          );
        })}

        {subs && snap?.sub && (
          <div className="absolute inset-x-0 flex flex-col items-center" style={{ bottom: "6%", padding: "0 5cqw", gap: "1cqw" }}>
            {snap.sub.who !== "narrator" && (
              <span style={{ background: WHO_COL[snap.sub.who], color: "#fff", fontSize: "3.4cqw", fontWeight: 800, padding: "0.4cqw 2.4cqw", borderRadius: "99px", border: "0.5cqw solid #17101f" }}>
                {project.characterNames?.[snap.sub.who] ?? NAMES[snap.sub.who]}
              </span>
            )}
            <div
              className="text-center"
              style={{
                fontFamily: "'Noto Sans Bengali','Hind Siliguri','Kalpurush','Nirmala UI','Vrinda',system-ui,sans-serif",
                fontSize: "6.4cqw", lineHeight: 1.3, fontWeight: 900, color: "#fff",
                WebkitTextStroke: "1.1cqw #0a0710", paintOrder: "stroke fill", textShadow: "0 0.6cqw 0 #0a0710",
              }}
            >
              <Sub text={snap.sub.text} />
            </div>
          </div>
        )}

        {fade > 0 && <div className="absolute inset-0 bg-black" style={{ opacity: Math.min(1, fade) }} />}
        {!playing && (
          <button onClick={play} className="absolute inset-0 flex items-center justify-center bg-black/35 text-white" aria-label="Play">
            <span className="flex h-[18cqw] w-[18cqw] items-center justify-center rounded-full bg-white/90 text-[8cqw] text-black">▶</span>
          </button>
        )}
      </div>

      <div className="flex w-full max-w-[460px] flex-col gap-2">
        <input
          type="range" min={0} max={project.duration} step={0.05} value={t}
          onChange={(e) => seek(parseFloat(e.target.value))}
          className="w-full accent-yellow-400" aria-label="timeline"
        />
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          <button onClick={playing ? pause : play} className="rounded-lg bg-yellow-400 px-4 py-1.5 font-bold text-black hover:bg-yellow-300">{playing ? "⏸ থামাও" : "▶ চালাও"}</button>
          <button onClick={() => seek(0)} className="rounded-lg bg-white/15 px-3 py-1.5 text-white hover:bg-white/25">⏮ শুরু</button>
          <button onClick={toggleMute} className="rounded-lg bg-white/15 px-3 py-1.5 text-white hover:bg-white/25">{muted ? "🔇 মিউট" : "🔊 সাউন্ড"}</button>
          <label className="flex items-center gap-1 text-white/90"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />লুপ</label>
          <label className="flex items-center gap-1 text-white/90"><input type="checkbox" checked={subs} onChange={(e) => setSubs(e.target.checked)} />সাবটাইটেল</label>
          <span className="font-mono text-white/70">{t.toFixed(1)}s / {project.duration}s</span>
        </div>
        {chapters && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {chapters.map((c) => (
              <button key={c.name} onClick={() => seek(c.t)} className="rounded-full border border-white/25 px-3 py-0.5 text-xs text-white/90 hover:bg-white/15">
                {c.name} · {c.t}s
              </button>
            ))}
          </div>
        )}
        <p className="text-center text-xs text-white/60">
          {voice === "ok" && "🎙 বাংলা ভয়েস পাওয়া গেছে — ব্রাউজার TTS ব্যবহার হচ্ছে।"}
          {voice === "none" && "⚠ এই ব্রাউজারে বাংলা TTS ভয়েস নেই — সাবটাইটেল + লিপ-সিংক চলবে, ভয়েস নিঃশব্দ থাকবে (SFX/মিউজিক চলবে)।"}
          {voice === "unknown" && "ভয়েস খোঁজা হচ্ছে…"}
        </p>
      </div>
    </div>
  );
}
