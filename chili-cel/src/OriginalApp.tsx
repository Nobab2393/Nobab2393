import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CUES, SCENES, SOUND_EVENTS, TOTAL } from './timeline';
import { Character, EXPR, type ExprName, type PoseName } from './components/Character';
import { Scene1, Scene2, Scene3, Scene4 } from './components/Scenes';
import { playSfx, speak, stopSpeech, unlockAudio } from './lib/audio';

const EXPR_SHEET: [ExprName, string][] = [
  ['calm', 'শান্ত'],
  ['greedy', 'লোভ'],
  ['smirk', 'বাঁকা হাসি'],
  ['worried', 'চিন্তা'],
  ['scared', 'ভয়'],
  ['shock', 'বিস্ময়'],
  ['pain', 'ঝাল-জ্বালা'],
  ['cry', 'কান্না'],
  ['sad', 'দুঃখ'],
  ['fake', 'ভদ্র হাসি'],
  ['furious', 'রাগ'],
  ['sly', 'সন্দেহ'],
];

const POSE_SHEET: { pose: PoseName; label: string; walk?: boolean; chili?: boolean }[] = [
  { pose: 'idle', label: 'দাঁড়ানো (শ্বাস)' },
  { pose: 'walk', label: 'হাঁটা', walk: true },
  { pose: 'eat', label: 'মুখে মরিচ', chili: true },
  { pose: 'fear', label: 'হাত তোলা' },
];

function sceneIndexOf(t: number) {
  let idx = 0;
  SCENES.forEach((s, i) => {
    if (t >= s.start) idx = i;
  });
  return idx;
}

function SubtitleText({ text, keys = [] }: { text: string; keys?: string[] }) {
  if (keys.length === 0) return <>{text}</>;
  const re = new RegExp(`(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  return (
    <>
      {text.split(re).map((part, i) =>
        keys.includes(part) ? (
          <span key={i} className="text-[#ffd400]">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function formatSec(ms: number) {
  return `${(ms / 1000).toFixed(1)}s / ${TOTAL / 1000}s`;
}

export default function App() {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);

  const tRef = useRef(0);
  const pushedRef = useRef(0);
  const sfxRef = useRef(sfxOn);
  sfxRef.current = sfxOn;

  // Master clock: advances while playing, pushes React state at ~30fps, fires sound effects.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(now - prev, 100);
      prev = now;
      const from = tRef.current;
      const to = Math.min(from + dt, TOTAL);
      tRef.current = to;
      if (sfxRef.current) {
        for (const e of SOUND_EVENTS) {
          if (e.t > from && e.t <= to) playSfx(e.kind, e.freq);
        }
      }
      if (to >= TOTAL || to - pushedRef.current >= 33) {
        pushedRef.current = to;
        setT(to);
      }
      if (to >= TOTAL) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const seek = useCallback((ms: number) => {
    tRef.current = ms;
    pushedRef.current = ms;
    setT(ms);
  }, []);

  const play = () => {
    unlockAudio();
    if (tRef.current >= TOTAL) seek(0);
    setPlaying(true);
  };
  const pause = () => {
    setPlaying(false);
    stopSpeech();
  };

  // Narrator voice-over: one cue at a time, spoken by the narrator only (no character lip sync).
  const cueIdx = CUES.findIndex((c) => t >= c.start && t < c.end);
  useEffect(() => {
    if (!playing || !voiceOn || cueIdx < 0) return;
    const cue = CUES[cueIdx];
    speak(cue.text, cue.rate ?? 1);
    return () => stopSpeech();
  }, [cueIdx, playing, voiceOn]);

  const sceneIdx = useMemo(() => sceneIndexOf(t), [t]);
  const scene = SCENES[sceneIdx];
  const l = t - scene.start;
  const cue = cueIdx >= 0 ? CUES[cueIdx] : null;

  const renderScene = () => {
    switch (sceneIdx) {
      case 0:
        return <Scene1 l={l} />;
      case 1:
        return <Scene2 l={l} />;
      case 2:
        return <Scene3 l={l} />;
      default:
        return <Scene4 l={l} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950 text-white">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-rose-300">2D cel-shaded · 9:16 · 30 সেকেন্ড</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">পৃথিবীর সবচেয়ে ঝাল মরিচ 🌶️</h1>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-[auto_1fr]">
          {/* ---------- Phone stage ---------- */}
          <section className="mx-auto flex flex-col items-center gap-4">
            <div
              className={`relative overflow-hidden rounded-[28px] border-[6px] border-slate-950 bg-black shadow-2xl shadow-rose-900/40 ${
                playing ? '' : 'paused'
              }`}
              style={{ width: 'min(88vw, 360px, calc(74vh * 9 / 16))', aspectRatio: '9 / 16' }}
            >
              <div key={sceneIdx} className="scene-in absolute inset-0">
                {renderScene()}
              </div>

              {/* top: progress by scene */}
              <div className="absolute inset-x-3 top-3 z-20 flex gap-1">
                {SCENES.map((s, i) => {
                  const span = s.end - s.start;
                  const fill = i < sceneIdx ? 100 : i === sceneIdx ? Math.min(100, ((t - s.start) / span) * 100) : 0;
                  return (
                    <div key={s.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
                      <div className="h-full bg-rose-400" style={{ width: `${fill}%` }} />
                    </div>
                  );
                })}
              </div>
              <div className="absolute left-3 top-8 z-20 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white">
                {String(scene.id).padStart(2, '0')} · {scene.title}
              </div>
              <div className="absolute right-3 top-8 z-20 rounded-full bg-black/60 px-2.5 py-1 text-[10px] text-white/90">
                🎙 ভয়েসওভার · মুখ লিপ-সিঙ্ক নেই
              </div>

              {/* bold subtitles, bottom */}
              {cue && (
                <div
                  key={cueIdx}
                  className="sub-in sub-outline pointer-events-none absolute inset-x-3 bottom-[6%] z-30 text-center text-[21px] font-black leading-snug text-white"
                >
                  <SubtitleText text={cue.text} keys={cue.keys} />
                </div>
              )}
            </div>

            {/* ---------- Controls ---------- */}
            <div className="flex w-full max-w-[360px] flex-col gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={playing ? pause : play}
                  className="flex-1 rounded-2xl bg-rose-500 px-4 py-3 font-black text-white shadow-lg shadow-rose-900/50 transition hover:bg-rose-400 active:scale-95"
                >
                  {playing ? '⏸ থামাও' : t >= TOTAL ? '🔁 আবার দেখো' : '▶ চালাও'}
                </button>
                <button
                  onClick={() => {
                    unlockAudio();
                    seek(0);
                    setPlaying(true);
                  }}
                  className="rounded-2xl bg-white/10 px-4 py-3 font-bold hover:bg-white/20"
                  aria-label="শুরু থেকে"
                >
                  ⟲
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={TOTAL}
                step={10}
                value={t}
                onChange={(e) => seek(Number(e.target.value))}
                className="w-full accent-rose-400"
                aria-label="টাইমলাইন"
              />
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>{formatSec(t)}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setVoiceOn((v) => !v)}
                    aria-pressed={voiceOn}
                    className={`rounded-full px-3 py-1 font-semibold ${voiceOn ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/10'}`}
                  >
                    🎙 ভয়েস {voiceOn ? 'চালু' : 'বন্ধ'}
                  </button>
                  <button
                    onClick={() => setSfxOn((v) => !v)}
                    aria-pressed={sfxOn}
                    className={`rounded-full px-3 py-1 font-semibold ${sfxOn ? 'bg-sky-500/30 text-sky-200' : 'bg-white/10'}`}
                  >
                    🎵 সাউন্ড {sfxOn ? 'চালু' : 'বন্ধ'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ---------- Side panel: character sheet, timeline, rules ---------- */}
          <aside className="space-y-6">
            <div className="rounded-3xl bg-white/5 p-5 ring-1 ring-white/10">
              <h2 className="text-lg font-black">চরিত্র শিট · রহিম</h2>
              <p className="mb-4 text-xs text-slate-300">
                একই মুখ, একই চুল, একই পোশাক। প্রতিটি অভিব্যক্তি ব্লিঙ্কসহ জীবন্ত। নিচে মুখের অবস্থা:
              </p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {EXPR_SHEET.map(([name, label]) => (
                  <div key={name} className="rounded-2xl bg-slate-900/60 p-2 text-center ring-1 ring-white/10">
                    <div className="mx-auto h-24 w-16">
                      <Character expr={name} className="h-full w-full" />
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-slate-200">{label}</div>
                    <div className="text-[9px] text-slate-400">
                      {EXPR[name].mouth === 'closed' ? 'মুখ বন্ধ' : 'সংলাপে লিপ-সিঙ্ক'}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-4 gap-3">
                {POSE_SHEET.map((p) => (
                  <div key={p.pose} className="rounded-2xl bg-slate-900/60 p-2 text-center ring-1 ring-white/10">
                    <div className="mx-auto h-20 w-12">
                      <Character pose={p.pose} walk={p.walk} chili={p.chili} className="h-full w-full" />
                    </div>
                    <div className="mt-1 text-[10px] text-slate-200">{p.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-white/5 p-5 ring-1 ring-white/10">
              <h2 className="mb-3 text-lg font-black">স্ক্রিপ্ট টাইমলাইন</h2>
              <ol className="space-y-2">
                {SCENES.map((s, i) => (
                  <li key={s.id}>
                    <button
                      onClick={() => seek(s.start)}
                      className={`w-full rounded-2xl px-4 py-3 text-left transition ${
                        i === sceneIdx ? 'bg-rose-500/30 ring-1 ring-rose-300' : 'bg-slate-900/60 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{s.title}</span>
                        <span className="text-xs text-slate-300">
                          {(s.start / 1000).toString().padStart(2, '0')}s – {(s.end / 1000).toString().padStart(2, '0')}s
                        </span>
                      </div>
                      <div className="text-xs text-slate-300">{s.desc}</div>
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-3xl bg-white/5 p-5 text-sm leading-relaxed text-slate-200 ring-1 ring-white/10">
              <h2 className="mb-2 text-lg font-black">কীভাবে কাজ করছে</h2>
              <ul className="list-disc space-y-1 pl-5 text-xs">
                <li>ভয়েসওভারে (বর্ণনাকারী) কোনো চরিত্রের মুখ নড়ে না; রহিম শুধু চোখ, ভ্রু, গাল ও শরীর দিয়ে অভিনয় করে।</li>
                <li>এই ভিডিওতে কোনো চরিত্রের নিজস্ব সংলাপ নেই, তাই লিপ-সিঙ্ক কোথাও নেই।</li>
                <li>প্রতি ~৩ সেকেন্ডে স্বাভাবিক ব্লিঙ্ক; হাঁটা, ঝাঁকুনি, অশ্রু, ঘাম ও ধোঁয়া চলতে থাকে।</li>
                <li>পটভূমিতে ফ্যান ঘোরে, বাল্ব ঝিকিমিকি করে, মরিচের গাছ দোলে, জানালার মেঘ ভাসে, ঘড়ির কাঁটা চলে।</li>
                <li>স্লো-মোশনে ঠান্ডা নীল আলো, হার্টবিটসহ ফ্রিজ-ফ্রেম, তারপর মেম সাউন্ড ও ভাঙা হার্ট।</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
