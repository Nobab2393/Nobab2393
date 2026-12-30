"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Arif } from "./Character";
import { Backdrop, FloorScratch, GasFront } from "./Scene";
import { Frame, Line, StoryData, clamp, evaluate, lerp, makeBlinks, smooth } from "@/lib/studio/engine";
import { EPISODE_DEFS, TEST_DEFS, buildEpisode, buildTest } from "@/lib/studio/story";
import { Sound, loadAll } from "@/lib/studio/audio";

const FPS = 24;
const FONT = "'Noto Sans Bengali', sans-serif";

function wrap(text: string, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if ([...next].length > max && cur) {
      out.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

function Subtitle({ line }: { line: Line }) {
  const mask = new Array(line.text.length).fill(false);
  for (const k of line.keys) {
    let from = 0;
    for (;;) {
      const i = line.text.indexOf(k, from);
      if (i < 0) break;
      for (let j = i; j < i + k.length; j++) mask[j] = true;
      from = i + k.length;
    }
  }
  const words = [...line.text.matchAll(/\S+/g)].map((m) => {
    const idx = m.index ?? 0;
    let hit = 0;
    for (let j = idx; j < idx + m[0].length; j++) if (mask[j]) hit++;
    return { w: m[0], y: hit >= m[0].length * 0.5 };
  });
  // greedy wrap on the word list
  const rows: { w: string; y: boolean }[][] = [];
  let cur: { w: string; y: boolean }[] = [];
  let len = 0;
  for (const wd of words) {
    const l = [...wd.w].length + 1;
    if (len + l > 27 && cur.length) {
      rows.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(wd);
    len += l;
  }
  if (cur.length) rows.push(cur);
  const y0 = rows.length === 1 ? 1710 : 1650;
  return (
    <g style={{ fontFamily: FONT }}>
      {line.speaker === "arif" && (
        <g>
          <rect x={420} y={y0 - 104} width={240} height={46} rx={23} fill="#0b2c33" stroke="#7ff3ff" strokeWidth={3} />
          <text x={540} y={y0 - 70} textAnchor="middle" fontSize={30} fontWeight={800} fill="#7ff3ff">আরিফ</text>
        </g>
      )}
      {rows.map((row, i) => (
        <text
          key={i}
          xmlSpace="preserve"
          x={540}
          y={y0 + i * 86}
          textAnchor="middle"
          fontSize={66}
          fontWeight={900}
          stroke="#0a0a0a"
          strokeWidth={15}
          strokeLinejoin="round"
          paintOrder="stroke"
          fill="#fff"
        >
          {row.map((wd, j) => (
            <tspan key={j} fill={wd.y ? "#ffe21f" : "#ffffff"}>
              {wd.w}
              {j < row.length - 1 ? " " : ""}
            </tspan>
          ))}
        </text>
      ))}
    </g>
  );
}

function Overlays({ fr, t, story }: { fr: Frame; t: number; story: StoryData }) {
  const p = fr.props;
  const k = clamp((t - 1.9) / 0.6);
  const tk = smooth(k);
  const flick = 0.85 + 0.15 * Math.sin(t * 31);
  const urgent = p.timerText <= "00:10";
  const glitchRows = useMemo(() => {
    if (p.glitch <= 0) return [] as { y: number; h: number; dx: number; c: string }[];
    const seed = Math.floor(t * 24);
    const r = (n: number) => {
      const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return Array.from({ length: 9 }).map((_, i) => ({
      y: r(i) * 1850,
      h: 8 + r(i + 20) * 90,
      dx: (r(i + 40) - 0.5) * 120,
      c: r(i + 60) > 0.5 ? "#19e5ff" : "#ff2e4d",
    }));
  }, [p.glitch, t]);
  return (
    <g>
      {/* cold dark-cyan grade + vignette */}
      <rect width={1080} height={1920} fill="#06222b" opacity={0.28} style={{ mixBlendMode: "multiply" }} />
      <rect width={1080} height={1920} fill="url(#vig)" />
      {p.alarm > 0 && <rect width={1080} height={1920} fill="#ff1a2b" opacity={0.05 + 0.07 * (0.5 + 0.5 * Math.sin(t * 6.3))} />}

      {/* digital timer */}
      {p.timerMode !== "hidden" && (
        <g style={{ fontFamily: "'Courier New', ui-monospace, monospace" }} textAnchor="middle" fontWeight={900}>
          {tk < 1 && (
            <g opacity={(1 - tk) * 0.8 * flick}>
              <text x={540} y={lerp(610, 190, tk)} fontSize={lerp(300, 90, tk)} fill="#ff1c2d" filter="url(#glow)">{p.timerText}</text>
              <text x={540} y={lerp(610, 190, tk)} fontSize={lerp(300, 90, tk)} fill="#ff5a66">{p.timerText}</text>
            </g>
          )}
          <g opacity={tk}>
            <rect x={380} y={96} width={320} height={116} rx={20} fill="#1a0407" stroke="#ff1c2d" strokeWidth={5} opacity={0.9} />
            <text x={540} y={188} fontSize={92} fill="#ff1c2d" filter="url(#glow)" opacity={urgent ? flick : 1}>{p.timerText}</text>
            <text x={540} y={188} fontSize={92} fill="#ff6772">{p.timerText}</text>
          </g>
        </g>
      )}

      {/* glitch */}
      {glitchRows.map((g, i) => (
        <rect key={i} x={g.dx} y={g.y} width={1080} height={g.h} fill={g.c} opacity={0.28} />
      ))}

      {/* subtitles */}
      {fr.line && p.blackout === 0 && <Subtitle line={fr.line} />}

      {/* black-out + end card */}
      {p.blackout > 0 && <rect x={-10} y={-10} width={1100} height={1940} fill="#000" />}
      {p.endCard > 0 && (
        <g opacity={p.endCard} style={{ fontFamily: FONT }} textAnchor="middle">
          <text x={540 + (Math.sin(t * 40) > 0.85 ? 6 : 0)} y={640} fontSize={96} fontWeight={900} fill="#19e5ff" opacity={0.6}>TO BE CONTINUED</text>
          <text x={540} y={640} fontSize={96} fontWeight={900} fill="#fff" stroke="#000" strokeWidth={10} paintOrder="stroke">TO BE CONTINUED</text>
          <text x={540} y={860} fontSize={62} fontWeight={900} fill="#ffe21f" stroke="#000" strokeWidth={12} paintOrder="stroke">PART 2</text>
          <text x={540} y={940} fontSize={62} fontWeight={900} fill="#ffe21f" stroke="#000" strokeWidth={12} paintOrder="stroke">COMING NEXT</text>
          <text x={540} y={1100} fontSize={58} fontWeight={900} fill="#fff" stroke="#000" strokeWidth={12} paintOrder="stroke">Comment your Guess!</text>
          {[
            ["#e5283a", 370],
            ["#2f7cf0", 540],
            ["#2a2a33", 710],
          ].map(([c, x]) => (
            <circle key={String(c)} cx={Number(x)} cy={1230} r={44} fill={String(c)} stroke="#fff" strokeWidth={6} />
          ))}
          <circle cx={540} cy={1380} r={26} fill="#fff" stroke="#fff" strokeWidth={4} opacity={0.5 + 0.5 * Math.sin(t * 8)} />
        </g>
      )}
      {story.title === "" && null}
    </g>
  );
}

export type PlayerKind = "test" | "episode";

export default function Player({ kind }: { kind: PlayerKind }) {
  const defs = kind === "test" ? TEST_DEFS : EPISODE_DEFS;
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [progress, setProgress] = useState(0);
  const [voiceOk, setVoiceOk] = useState(0);
  const [story, setStory] = useState<StoryData | null>(null);
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  const tRef = useRef(0);
  const playingRef = useRef(false);
  const soundRef = useRef<Sound | null>(null);
  const sfxIdx = useRef(0);
  const storyRef = useRef<StoryData | null>(null);
  const mutedRef = useRef(false);
  const lastQ = useRef(-1);

  // load voices → build the timeline from real audio durations
  useEffect(() => {
    let alive = true;
    (async () => {
      const audio = await loadAll(defs, (d, n) => alive && setProgress(d / n));
      if (!alive) return;
      const ok = Object.values(audio).filter(Boolean).length;
      setVoiceOk(ok);
      const s = kind === "test" ? buildTest(audio) : buildEpisode(audio);
      storyRef.current = s;
      setStory(s);
      setStatus("ready");
    })();
    return () => {
      alive = false;
      playingRef.current = false;
      soundRef.current?.close();
      soundRef.current = null;
    };
  }, [kind, defs]);

  const blinks = useMemo(() => (story ? makeBlinks(story.acting.blinks, story.blinkSeed, story.duration) : []), [story]);
  const frame = useMemo(() => (story ? evaluate(story, now, blinks) : null), [story, now, blinks]);

  const syncAudioTo = useCallback((t: number) => {
    const s = storyRef.current;
    const snd = soundRef.current;
    if (!s) return;
    let i = 0;
    while (i < s.sfx.length && s.sfx[i].t < t) i++;
    sfxIdx.current = i;
    if (!snd) return;
    snd.stopVoices();
    if (mutedRef.current) return;
    const cur = s.lines.find((l) => t >= l.start && t < l.start + l.dur - 0.05);
    if (cur) snd.playLine(cur, t - cur.start);
  }, []);

  // main loop
  useEffect(() => {
    if (!story) return;
    let raf = 0;
    let last = performance.now();
    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (ts - last) / 1000);
      last = ts;
      const s = storyRef.current;
      if (!s) return;
      if (playingRef.current) {
        const prev = tRef.current;
        let t = prev + dt;
        const snd = soundRef.current;
        if (snd && !mutedRef.current) {
          for (const l of s.lines) if (prev < l.start && t >= l.start) snd.playLine(l, 0);
        }
        if (snd) {
          while (sfxIdx.current < s.sfx.length && s.sfx[sfxIdx.current].t <= t) {
            const ev = s.sfx[sfxIdx.current++];
            if (t - ev.t < 0.25 && !mutedRef.current) snd.sfx(ev.type);
          }
        }
        if (t >= s.duration) {
          t = s.duration;
          playingRef.current = false;
          setPlaying(false);
          snd?.stopVoices();
          snd?.setLayers({ drone: 0, music: 0, hiss: 0 });
        }
        tRef.current = t;
      }
      const snd = soundRef.current;
      if (snd && playingRef.current) {
        const p = s.props(tRef.current);
        snd.setLayers(mutedRef.current ? { drone: 0, music: 0, hiss: 0 } : p.layers);
      }
      const q = Math.floor(tRef.current * FPS);
      if (q !== lastQ.current) {
        lastQ.current = q;
        setNow(q / FPS);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [story]);

  const play = async () => {
    const s = storyRef.current;
    if (!s) return;
    if (!soundRef.current) soundRef.current = new Sound();
    await soundRef.current.resume();
    if (tRef.current >= s.duration - 0.05) tRef.current = 0;
    syncAudioTo(tRef.current);
    playingRef.current = true;
    setPlaying(true);
  };
  const pause = () => {
    playingRef.current = false;
    setPlaying(false);
    soundRef.current?.stopVoices();
    soundRef.current?.setLayers({ drone: 0, music: 0, hiss: 0 });
  };
  const restart = async () => {
    tRef.current = 0;
    lastQ.current = -1;
    await play();
  };
  const seek = (v: number) => {
    tRef.current = v;
    lastQ.current = -1;
    if (playingRef.current) syncAudioTo(v);
  };
  const toggleMute = () => {
    const m = !mutedRef.current;
    mutedRef.current = m;
    setMuted(m);
    if (m) soundRef.current?.stopVoices();
    else if (playingRef.current) syncAudioTo(tRef.current);
  };

  if (status === "loading" || !story || !frame) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-cyan-200">
        <div className="h-2 w-64 overflow-hidden rounded-full bg-cyan-950">
          <div className="h-full bg-cyan-400 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p className="text-sm">বাংলা ভয়েস লোড হচ্ছে… {Math.round(progress * 100)}%</p>
      </div>
    );
  }

  const A = frame.arif;
  const cam = frame.cam;
  const camT = `translate(540 960) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`;
  const arifT = `translate(${A.x} 1430) scale(${A.scale}) rotate(${A.rootRot} 0 0)`;

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="relative overflow-hidden rounded-2xl border border-cyan-900 bg-black shadow-[0_0_60px_rgba(0,200,255,0.15)]"
        style={{ aspectRatio: "9 / 16", height: "min(78vh, 780px)" }}
      >
        <svg viewBox="0 0 1080 1920" className="h-full w-full" role="img" aria-label={story.title}>
          <defs>
            <radialGradient id="vig" cx="50%" cy="50%" r="75%">
              <stop offset="55%" stopColor="#000" stopOpacity={0} />
              <stop offset="100%" stopColor="#000" stopOpacity={0.7} />
            </radialGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={9} />
            </filter>
          </defs>
          <g transform={camT}>
            <Backdrop p={frame.props} t={now} />
            <g transform={arifT}>
              <Arif f={A} t={now} />
            </g>
            <GasFront p={frame.props} t={now} />
            <FloorScratch k={frame.props.scratch} />
          </g>
          <Overlays fr={frame} t={now} story={story} />
        </svg>
      </div>

      <div className="flex w-full max-w-md flex-col gap-2 text-cyan-100">
        <input
          type="range"
          min={0}
          max={story.duration}
          step={1 / FPS}
          value={now}
          onChange={(e) => seek(Number(e.target.value))}
          className="w-full accent-cyan-400"
          aria-label="timeline"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-2">
            {playing ? (
              <button onClick={pause} className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-black hover:bg-cyan-400">⏸ পজ</button>
            ) : (
              <button onClick={play} className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-black hover:bg-cyan-400">▶ প্লে</button>
            )}
            <button onClick={restart} className="rounded-lg border border-cyan-700 px-3 py-2 text-sm hover:bg-cyan-950">↺ শুরু থেকে</button>
            <button onClick={toggleMute} className="rounded-lg border border-cyan-700 px-3 py-2 text-sm hover:bg-cyan-950">{muted ? "🔇" : "🔊"}</button>
          </div>
          <span className="font-mono text-xs text-cyan-300">
            {now.toFixed(1)}s / {story.duration.toFixed(1)}s · 24fps · 9:16
          </span>
        </div>
        {voiceOk < defs.length && (
          <p className="rounded-lg border border-amber-700/60 bg-amber-950/40 p-2 text-xs text-amber-200">
            ⚠ {defs.length - voiceOk}টি লাইনের বাংলা ভয়েস লোড হয়নি (ইন্টারনেট/ভয়েস সার্ভিস)। ওই লাইনগুলোতে আনুমানিক টাইমিংয়ে লিপ-সিংক ও সাবটাইটেল চলবে, কিন্তু শব্দ থাকবে না।
          </p>
        )}
      </div>
    </div>
  );
}

// Exported for the offline frame renderer; original Player remains unchanged.
export { Overlays };
