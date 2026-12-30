"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildFilm, buildTest, DURATION, TEST_DURATION, type Story } from "@/engine/story";
import { renderSheet, renderStory, W, H } from "@/engine/render";
import { AudioEngine, hasBanglaVoice, type VoiceMode } from "@/engine/audio";

type Mode = "sheet" | "test" | "film";
const CHARS = [
  { id: "rakib", bn: "রাকিব", en: "The Customer", color: "#ff6a3c" },
  { id: "rahim", bn: "রহিম মামা", en: "Shopkeeper 1", color: "#2fa066" },
  { id: "karim", bn: "করিম মামা", en: "Shopkeeper 2", color: "#2a8086" },
];
const WHO: Record<string, { n: string; c: string }> = {
  hook: { n: "রাকিব", c: "#ff8a5c" },
  rakib: { n: "রাকিব", c: "#ff8a5c" },
  rahim: { n: "রহিম", c: "#4fd18b" },
  karim: { n: "করিম", c: "#4fc3cc" },
};
const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

export default function Studio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>("film");
  const [charId, setCharId] = useState("rakib");
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [quality, setQuality] = useState(0.7);
  const [voice, setVoice] = useState<VoiceMode>("synth");
  const [music, setMusic] = useState(true);
  const [subs, setSubs] = useState(true);
  const [ready, setReady] = useState(false);
  const [bn, setBn] = useState(false);
  const [rec, setRec] = useState<"idle" | "rec" | "done">("idle");
  const [film, setFilm] = useState<Story | null>(null);
  const [fps, setFps] = useState(0);

  const test = useMemo(() => (mode === "test" ? buildTest(charId) : null), [mode, charId]);
  const story: Story | null = mode === "film" ? film : mode === "test" ? test : null;

  // ---- refs mirrored for the render loop
  const S = useRef({ mode, charId, playing, quality, subs, story, voice, music });
  S.current = { mode, charId, playing, quality, subs, story, voice, music };
  const tRef = useRef(0);
  const dirty = useRef(true);
  const audio = useRef<AudioEngine | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const finishing = useRef(false);

  useEffect(() => {
    setFilm(buildFilm());
    const load = async () => {
      try {
        await Promise.all([
          document.fonts.load('800 70px "Baloo Da 2"', "মামা ডিম কত করে"),
          document.fonts.load('800 70px "Baloo Da 2"', "Abc 123"),
          document.fonts.load('700 36px "Noto Sans Bengali"', "মামা"),
        ]);
      } catch {
        /* fall back to system fonts */
      }
      setReady(true);
    };
    load();
    const upd = () => setBn(hasBanglaVoice());
    upd();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.addEventListener?.("voiceschanged", upd);
    return () => {
      if (typeof speechSynthesis !== "undefined") speechSynthesis.removeEventListener?.("voiceschanged", upd);
    };
  }, []);

  // canvas resolution
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = Math.round(W * quality);
    c.height = Math.round(H * quality);
    dirty.current = true;
  }, [quality, ready]);

  const dur = mode === "film" ? DURATION : TEST_DURATION;

  const ensureAudio = useCallback(async () => {
    if (!audio.current) audio.current = new AudioEngine();
    await audio.current.resume();
    audio.current.setVoice(S.current.voice);
    audio.current.setMusic(S.current.music);
    return audio.current;
  }, []);

  const stopAll = useCallback(() => {
    audio.current?.stop();
    setPlaying(false);
  }, []);

  const finishRecording = useCallback(() => {
    if (recorder.current && recorder.current.state !== "inactive") {
      setTimeout(() => recorder.current?.stop(), 500);
    }
  }, []);

  const play = useCallback(async () => {
    const st = S.current;
    if (!st.story) return;
    if (tRef.current >= st.story.duration - 0.02) tRef.current = 0;
    const a = await ensureAudio();
    a.start(st.story, tRef.current);
    finishing.current = false;
    setPlaying(true);
  }, [ensureAudio]);

  const pause = useCallback(() => {
    stopAll();
  }, [stopAll]);

  const seek = useCallback(
    async (v: number) => {
      tRef.current = v;
      dirty.current = true;
      setT(v);
      if (S.current.playing && S.current.story && audio.current) audio.current.start(S.current.story, v);
    },
    []
  );

  // switching modes stops playback
  useEffect(() => {
    audio.current?.stop();
    setPlaying(false);
    tRef.current = 0;
    setT(0);
    dirty.current = true;
  }, [mode, charId]);

  useEffect(() => {
    audio.current?.setVoice(voice);
  }, [voice]);
  useEffect(() => {
    audio.current?.setMusic(music);
  }, [music]);

  // ---- main loop
  useEffect(() => {
    if (!ready) return;
    let raf = 0;
    let last = performance.now();
    let lastUi = 0;
    let frames = 0;
    let fpsT = performance.now();
    let low = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const c = canvasRef.current;
      if (!c) return;
      const st = S.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const isSheet = st.mode === "sheet";
      if (st.playing && st.story) {
        const a = audio.current;
        if (a && a.running && a.ctx.state === "running") {
          tRef.current = Math.max(tRef.current, a.tStart + (a.ctx.currentTime - a.a0));
        } else tRef.current += dt;
        if (tRef.current >= st.story.duration) {
          if (st.mode === "test" && !recorder.current) {
            tRef.current = 0;
            a?.start(st.story, 0);
          } else {
            tRef.current = st.story.duration - 0.001;
            a?.stop();
            setPlaying(false);
            if (!finishing.current) {
              finishing.current = true;
              finishRecording();
            }
          }
        }
      }
      if (!(isSheet || st.playing || dirty.current)) return;
      dirty.current = false;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const q = c.width / W;
      ctx.setTransform(q, 0, 0, q, 0, 0);
      if (isSheet) renderSheet(ctx, st.charId, now / 1000);
      else if (st.story) renderStory(ctx, st.story, tRef.current, { subs: st.subs });
      frames++;
      if (now - fpsT > 1000) {
        const f = Math.round((frames * 1000) / (now - fpsT));
        setFps(f);
        // auto step-down when the machine cannot hold the frame rate (never while exporting)
        if (st.playing && !recorder.current && f < 34) {
          if (++low >= 2) {
            low = 0;
            setQuality((q) => (q > 0.55 ? 0.5 : q));
          }
        } else low = 0;
        frames = 0;
        fpsT = now;
      }
      if (now - lastUi > 100) {
        lastUi = now;
        setT(tRef.current);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, finishRecording]);

  // keep rendering when options change while paused
  useEffect(() => {
    dirty.current = true;
  }, [subs, film, test]);

  // ---- export (1080x1920 @60fps WebM, with the synthesized soundtrack + character voices)
  const record = useCallback(async () => {
    const c = canvasRef.current;
    if (!c || !S.current.story || S.current.mode !== "film") {
      setMode("film");
      return;
    }
    setQuality(1);
    await new Promise((r) => setTimeout(r, 120));
    const a = await ensureAudio();
    if (S.current.voice === "tts") setVoice("synth");
    a.setVoice("synth");
    const vs = c.captureStream(60);
    const mix = new MediaStream([...vs.getVideoTracks(), ...a.dest.stream.getAudioTracks()]);
    const mimes = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mimeType = mimes.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const r = new MediaRecorder(mix, { mimeType, videoBitsPerSecond: 20_000_000, audioBitsPerSecond: 192_000 });
    chunks.current = [];
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.onstop = () => {
      const blob = new Blob(chunks.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const el = document.createElement("a");
      el.href = url;
      el.download = "chorittohin-murgir-dim-1080x1920.webm";
      el.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      recorder.current = null;
      setRec("done");
    };
    recorder.current = r;
    tRef.current = 0;
    r.start(250);
    setRec("rec");
    a.start(S.current.story!, 0);
    finishing.current = false;
    setPlaying(true);
  }, [ensureAudio]);

  const cur = story;
  const activeBeat = cur?.beats.find((b) => t >= b.t0 && t < b.t1);

  return (
    <div className="min-h-screen bg-[#120c1c] text-white" style={{ fontFamily: '"Noto Sans Bengali", system-ui, sans-serif' }}>
      <header className="border-b border-white/10 bg-gradient-to-r from-[#2a1140] via-[#1a1030] to-[#3a1a12] px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.3em] text-amber-300">2D Cel-Shaded Animation Studio</div>
            <h1 className="text-2xl font-extrabold md:text-3xl">চরিত্রহীন মুরগির ডিম! 🥚💀</h1>
          </div>
          <div className="flex gap-2 text-xs text-white/70">
            <span className="rounded-full bg-white/10 px-3 py-1">9:16 · 1080×1920 · 60 fps</span>
            <span className="rounded-full bg-white/10 px-3 py-1">বাংলা</span>
            <span className="rounded-full bg-white/10 px-3 py-1">{fps ? `${fps} fps live` : "ready"}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-6 lg:grid-cols-[auto_1fr]">
        {/* ---------------- phone */}
        <section className="flex flex-col items-center gap-3">
          <div className="relative rounded-[38px] border-[10px] border-[#05030a] bg-black shadow-[0_30px_80px_rgba(255,120,40,0.18)]">
            <canvas ref={canvasRef} className="block rounded-[28px]" style={{ height: "min(84vh, 900px)", aspectRatio: "9 / 16", background: "#fdf0d5" }} />
            {!ready && <div className="absolute inset-0 flex items-center justify-center rounded-[28px] bg-black/70 text-lg font-bold">ফন্ট লোড হচ্ছে…</div>}
            {ready && mode !== "sheet" && !playing && (
              <button onClick={play} className="absolute inset-0 flex items-center justify-center rounded-[28px] bg-black/25 transition hover:bg-black/10" aria-label="Play">
                <span className="flex h-24 w-24 items-center justify-center rounded-full bg-amber-400 text-4xl text-black shadow-xl">▶</span>
              </button>
            )}
            {rec === "rec" && <div className="absolute left-4 top-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold">● REC 1080p</div>}
          </div>
          {mode !== "sheet" && story && (
            <div className="w-full max-w-[520px]">
              <input
                type="range"
                min={0}
                max={story.duration}
                step={0.01}
                value={t}
                onChange={(e) => seek(parseFloat(e.target.value))}
                className="w-full accent-amber-400"
              />
              <div className="flex items-center justify-between text-sm text-white/70">
                <span>{fmt(t)}</span>
                <div className="flex gap-2">
                  <button onClick={playing ? pause : play} className="rounded-lg bg-amber-400 px-4 py-1.5 font-bold text-black">
                    {playing ? "⏸ Pause" : "▶ Play"}
                  </button>
                  <button
                    onClick={() => {
                      seek(0);
                    }}
                    className="rounded-lg bg-white/10 px-3 py-1.5"
                  >
                    ⏮
                  </button>
                </div>
                <span>{fmt(story.duration)}</span>
              </div>
            </div>
          )}
        </section>

        {/* ---------------- panels */}
        <section className="flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["sheet", "1", "Character Sheet", "front · side · back · face states"],
                ["test", "2", "Movement Test", "walk · run · jump · slam · take"],
                ["film", "3", "Full Video", "the 36 s reel, beat by beat"],
              ] as [Mode, string, string, string][]
            ).map(([m, n, a, b]) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-2xl border p-3 text-left transition ${mode === m ? "border-amber-400 bg-amber-400/15" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
              >
                <div className="text-xs font-bold text-amber-300">STEP {n}</div>
                <div className="font-extrabold">{a}</div>
                <div className="text-xs text-white/60">{b}</div>
              </button>
            ))}
          </div>

          {(mode === "sheet" || mode === "test") && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="mb-2 text-sm font-bold text-white/70">Character</div>
              <div className="flex flex-wrap gap-2">
                {CHARS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCharId(c.id)}
                    className={`rounded-xl border px-4 py-2 text-left ${charId === c.id ? "bg-white/15" : "bg-white/5 hover:bg-white/10"}`}
                    style={{ borderColor: charId === c.id ? c.color : "rgba(255,255,255,0.1)" }}
                  >
                    <div className="font-extrabold" style={{ color: c.color }}>
                      {c.bn}
                    </div>
                    <div className="text-xs text-white/60">{c.en}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "sheet" && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-white/80">
              <b className="text-amber-300">Locked design.</b> Front / side / back turnarounds, six live face states (blinking, lip-sync loop on the first), and the colour
              palette. Every scene and every episode uses these exact faces, hair, clothes, proportions and colours — only the lighting tints them. Proportions are fixed
              while moving: limb lengths are constants of the rig, solved with two-bone IK at every elbow and knee.
            </div>
          )}

          {mode === "test" && cur && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="mb-2 text-sm font-bold text-white/70">Movement reel — click to jump</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {cur.beats.map((b) => (
                  <button
                    key={b.title}
                    onClick={() => seek(b.t0)}
                    className={`rounded-xl border p-3 text-left ${activeBeat === b ? "border-amber-400 bg-amber-400/15" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
                  >
                    <div className="text-sm font-extrabold">{b.title}</div>
                    <div className="text-xs text-white/60">{b.note}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "film" && cur && (
            <>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="mb-2 text-sm font-bold text-white/70">Beat sheet</div>
                <div className="grid gap-2">
                  {cur.beats.map((b) => (
                    <button
                      key={b.title}
                      onClick={() => seek(b.t0)}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left ${activeBeat === b ? "border-amber-400 bg-amber-400/15" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
                    >
                      <span className="w-20 shrink-0 text-xs font-bold text-amber-300">
                        {b.t0.toFixed(0)}–{b.t1.toFixed(0)}s
                      </span>
                      <span>
                        <span className="block text-sm font-extrabold">{b.title}</span>
                        <span className="block text-xs text-white/60">{b.note}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="mb-2 text-sm font-bold text-white/70">Dialogue (lip-sync follows these exact syllables)</div>
                <div className="grid max-h-72 gap-1 overflow-auto pr-1">
                  {cur.lines.map((l) => {
                    const on = t >= l.t0 && t < l.t0 + l.dur;
                    const w = WHO[l.who] ?? WHO.rakib;
                    return (
                      <button
                        key={l.id}
                        onClick={() => seek(Math.max(0, l.t0 - 0.4))}
                        className={`flex gap-3 rounded-lg px-3 py-1.5 text-left text-sm ${on ? "bg-amber-400/20" : "hover:bg-white/10"}`}
                      >
                        <span className="w-12 shrink-0 text-xs tabular-nums text-white/40">{l.t0.toFixed(1)}</span>
                        <span className="w-14 shrink-0 font-bold" style={{ color: w.c }}>
                          {w.n}
                        </span>
                        <span className={l.style === "thought" ? "italic text-cyan-200" : ""}>{l.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {mode !== "sheet" && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="mb-3 text-sm font-bold text-white/70">Playback options</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Voice
                  <select value={voice} onChange={(e) => setVoice(e.target.value as VoiceMode)} className="rounded-lg bg-[#241a36] px-3 py-2">
                    <option value="synth">Character voices (synth, viseme-locked)</option>
                    <option value="tts">{bn ? "Browser বাংলা voice (TTS)" : "Browser TTS (no Bangla voice found — will approximate)"}</option>
                    <option value="off">Voices off (subtitles only)</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Preview quality
                  <select value={quality} onChange={(e) => setQuality(parseFloat(e.target.value))} className="rounded-lg bg-[#241a36] px-3 py-2">
                    <option value={0.5}>Fast — 540×960</option>
                    <option value={0.7}>Balanced — 756×1344</option>
                    <option value={1}>Ultra — 1080×1920</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={music} onChange={(e) => setMusic(e.target.checked)} className="accent-amber-400" /> Background music (cuts dead at the punchline)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={subs} onChange={(e) => setSubs(e.target.checked)} className="accent-amber-400" /> Bold subtitles
                </label>
              </div>
              {mode === "film" && (
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                  <button onClick={record} disabled={rec === "rec"} className="rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-5 py-2.5 font-extrabold disabled:opacity-50">
                    {rec === "rec" ? "Recording… (plays in real time)" : "⬇ Export 1080×1920 · 60 fps WebM"}
                  </button>
                  <span className="text-xs text-white/50">
                    Export records the canvas + soundtrack + synthesized character voices live. Browser TTS cannot be captured by the browser, so the export always uses the
                    synth voices.
                  </span>
                </div>
              )}
            </div>
          )}

          <details className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/80">
            <summary className="cursor-pointer font-bold text-white">What is running under the hood</summary>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {[
                "Jointed rig: neck, shoulders, elbows, wrists, spine, hips, knees, ankles (2-bone IK)",
                "Gait phase = distance ÷ stride → feet plant, never skate; run has a real flight phase",
                "Anticipation → action → follow-through: crouch, jump, squash landing, wind-up slam",
                "Hair tuft, bag, gamcha, lungi hem: secondary motion from delayed samples",
                "Blink every 2–4 s per character (seeded, never in sync) + emotional extra blinks",
                "Face acting: brows, lids, squint, pupils, gaze, cheeks, nose, blush, sweat, tears, vein",
                "Expressions morph between keys — micro-expressions flash before the mask goes on",
                "Bangla text → visemes: M/B/P close the lips, aa opens wide, oo rounds, ee stretches",
                "One sun (upper-left): cel crescents on every surface, flat cast + contact shadows",
                "Living world: parallax sky/skyline/buildings/trees/wires/foreground, wind in one direction",
                "Fans spin, curtains billow, laundry drips, smoke leans downwind, crows & pigeons scatter",
                "Slam physics: eggs jolt, one rolls off, falls under gravity and splats; cat leaps away",
                "Rickshaws: wheels roll at ground speed, puller pedals with IK legs, puddle splashes",
                "Soundtrack: synth bed ducked under voices, foot-plant steps, SFX, silence on the punchline",
              ].map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="text-amber-300">✔</span>
                  {x}
                </li>
              ))}
            </ul>
          </details>
        </section>
      </main>
    </div>
  );
}
