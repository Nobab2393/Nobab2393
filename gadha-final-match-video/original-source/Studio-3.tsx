"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioEngine } from "@/lib/toon/audio";
import { Director } from "@/lib/toon/episode";
import { CharacterSheet } from "@/lib/toon/sheet";
import { H, Stage, W } from "@/lib/toon/stage";

type Tab = "sheet" | "test" | "episode";
type Voice = "auto" | "blip" | "tts" | "off";

interface Run {
  stage: Stage | null;
  dir: Director | null;
  sheet: CharacterSheet | null;
  running: boolean;
  acc: number;
  tab: Tab;
  voice: Voice;
}

const TABS: { id: Tab; label: string; sub: string }[] = [
  { id: "sheet", label: "1 · Character Sheet", sub: "front / side / back + face states" },
  { id: "test", label: "2 · Movement Test", sub: "walk · run · jump · fall · dance · faces" },
  { id: "episode", label: "3 · Full Episode", sub: "গাধাদের ফাইনাল ম্যাচ!" },
];

export default function Studio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const runRef = useRef<Run>({ stage: null, dir: null, sheet: null, running: false, acc: 0, tab: "sheet", voice: "auto" });
  const recRef = useRef<{ rec: MediaRecorder; chunks: Blob[] } | null>(null);
  const [tab, setTab] = useState<Tab>("sheet");
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voice, setVoice] = useState<Voice>("auto");
  const [bn, setBn] = useState<boolean | null>(null);
  const [recording, setRecording] = useState(false);
  const [clock, setClock] = useState({ t: 0, total: 0 });
  const [fontsReady, setFontsReady] = useState(false);

  const getAudio = useCallback(() => {
    if (!audioRef.current) audioRef.current = new AudioEngine();
    audioRef.current.init();
    setBn(audioRef.current.hasBangla());
    return audioRef.current;
  }, []);

  const startRef = useRef<(t: Tab) => void>(() => {});

  const stopRecording = useCallback(() => {
    const r = recRef.current;
    if (r && r.rec.state !== "inactive") r.rec.stop();
  }, []);

  // build the scene objects for a tab (paused, first frame visible)
  const prepare = useCallback((t: Tab) => {
    const r = runRef.current;
    r.tab = t;
    r.running = false;
    r.acc = 0;
    r.sheet = null;
    r.stage = null;
    r.dir = null;
    setEnded(false);
    setPlaying(false);
    audioRef.current?.stopAll();
    if (t === "sheet") {
      r.sheet = new CharacterSheet();
      r.running = true;
      setPlaying(true);
    } else {
      const audio = audioRef.current || new AudioEngine();
      audioRef.current = audio;
      const stage = new Stage();
      stage.fade = 0;
      stage.fadeTarget = 0;
      stage.hero.x = 540;
      stage.hero.emote("smirk", 0.5, 6);
      stage.hero.gesture("R", "micChest");
      for (let i = 0; i < 90; i++) stage.update(1 / 60);
      r.stage = stage;
      r.dir = null;
    }
  }, []);

  const start = useCallback(
    (t: Tab) => {
      const audio = getAudio();
      const r = runRef.current;
      audio.stopAll();
      audio.setMuted(muted);
      if (t === "sheet") return;
      const stage = new Stage();
      const dir = new Director(stage, audio, t === "test" ? "test" : "episode");
      dir.voice = r.voice;
      stage.fade = t === "episode" ? 1 : 0;
      stage.hero.x = t === "episode" ? -220 : 540;
      dir.onEnd = () => {
        if (runRef.current.tab === "test") {
          startRef.current("test");
          return;
        }
        audio.stopAll();
        r.running = false;
        setPlaying(false);
        setEnded(true);
        stopRecording();
      };
      r.stage = stage;
      r.dir = dir;
      r.acc = 0;
      r.running = true;
      setClock({ t: 0, total: dir.total });
      setPlaying(true);
      setEnded(false);
    },
    [getAudio, muted, stopRecording]
  );

  useEffect(() => {
    startRef.current = start;
  }, [start]);

  useEffect(() => {
    runRef.current.voice = voice;
    if (runRef.current.dir) runRef.current.dir.voice = voice;
  }, [voice]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    prepare(tab);
  }, [tab, prepare]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await Promise.all([
          document.fonts.load('800 40px "Noto Sans Bengali"', "আ"),
          document.fonts.load('900 40px "Noto Sans Bengali"', "আ"),
          document.fonts.load('700 40px "Noto Sans Bengali"', "আ"),
        ]);
      } catch {
        /* fall back to system fonts */
      }
      if (!cancelled) setFontsReady(true);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // main loop – fixed 60 Hz simulation, render every frame
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let clockT = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const cv = canvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const r = runRef.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (r.running) {
        r.acc += dt;
        let n = 0;
        while (r.acc >= 1 / 60 && n < 6) {
          if (r.sheet) r.sheet.update(1 / 60);
          else if (r.dir) r.dir.update(1 / 60);
          r.acc -= 1 / 60;
          n++;
        }
        if (r.acc > 0.2) r.acc = 0;
      }
      if (r.sheet) r.sheet.draw(ctx);
      else if (r.stage) {
        r.stage.draw(ctx);
        if (r.dir) r.dir.drawOverlay(ctx);
      }
      if (r.dir && now - clockT > 200) {
        clockT = now;
        setClock({ t: r.dir.t, total: r.dir.total });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(
    () => () => {
      audioRef.current?.stopAll();
    },
    []
  );

  const togglePause = () => {
    const r = runRef.current;
    if (!r.dir) return;
    r.running = !r.running;
    setPlaying(r.running);
    if (!r.running) {
      audioRef.current?.cancelSpeech();
      void audioRef.current?.ctx?.suspend();
    } else void audioRef.current?.ctx?.resume();
  };

  const record = () => {
    const cv = canvasRef.current;
    if (!cv || typeof MediaRecorder === "undefined") {
      alert("This browser does not support MediaRecorder.");
      return;
    }
    const audio = getAudio();
    setTab("episode");
    runRef.current.tab = "episode";
    start("episode");
    const stream = cv.captureStream(60);
    audio.dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    const types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mimeType = types.find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 24_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "gadha-final-match-1080x1920.webm";
      a.click();
      setRecording(false);
      recRef.current = null;
    };
    rec.start(250);
    recRef.current = { rec, chunks };
    setRecording(true);
  };

  const pct = clock.total ? Math.min(100, (clock.t / clock.total) * 100) : 0;

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center gap-6 p-4 lg:flex-row lg:items-start lg:p-8">
      <section
        className="relative w-full max-w-[520px] shrink-0 overflow-hidden rounded-3xl bg-black shadow-[0_0_80px_rgba(255,79,168,0.25)] ring-4 ring-[#2a2050]"
        style={{ aspectRatio: "9 / 16", maxHeight: "92vh" }}
      >
        <canvas ref={canvasRef} width={W} height={H} className="h-full w-full" />
        {tab !== "sheet" && (!playing || ended) && (
          <button
            onClick={() => (ended || !runRef.current.dir ? start(tab) : togglePause())}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/35 text-white backdrop-blur-[1px]"
          >
            <span className="grid h-24 w-24 place-items-center rounded-full bg-[#ffe11c] text-5xl text-[#17121f] shadow-xl ring-4 ring-[#17121f]">
              {ended ? "↻" : "▶"}
            </span>
            <span className="rounded-full bg-black/60 px-4 py-1 text-sm font-semibold tracking-wide">
              {ended ? "Replay episode" : tab === "episode" ? "Play episode (sound on)" : "Run movement test"}
            </span>
          </button>
        )}
        {tab !== "sheet" && runRef.current.dir && (
          <div className="absolute inset-x-0 top-0 h-1.5 bg-black/40">
            <div className="h-full bg-[#ffe11c]" style={{ width: `${pct}%` }} />
          </div>
        )}
        {recording && (
          <div className="absolute left-3 top-4 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1 text-xs font-bold">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" /> REC 1080×1920 · 60fps
          </div>
        )}
      </section>

      <aside className="w-full max-w-md space-y-5">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff7ac0]">2D cel-shaded studio</p>
          <h1 className="mt-1 text-3xl font-black leading-tight text-[#ffe11c]">গাধাদের ফাইনাল ম্যাচ! ⚽🫏</h1>
          <p className="mt-1 text-sm text-white/70">
            Dark-humour stand-up · full-body movement · blink · expression · lip sync · a living, physical background. Rendered live at 1080×1920, 60 fps.
          </p>
        </header>

        <nav className="grid gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-2xl border-2 px-4 py-3 text-left transition ${
                tab === t.id ? "border-[#ffe11c] bg-[#2a2050]" : "border-white/10 bg-white/5 hover:bg-white/10"
              }`}
            >
              <div className="font-bold">{t.label}</div>
              <div className="text-xs text-white/60">{t.sub}</div>
            </button>
          ))}
        </nav>

        <div className="space-y-3 rounded-2xl bg-white/5 p-4">
          <div className="flex flex-wrap gap-2">
            {tab !== "sheet" && (
              <>
                <button onClick={() => start(tab)} className="rounded-full bg-[#ffe11c] px-4 py-2 text-sm font-black text-[#17121f]">
                  {runRef.current.dir ? "↻ Restart" : "▶ Play"}
                </button>
                <button onClick={togglePause} disabled={!runRef.current.dir} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold disabled:opacity-40">
                  {playing ? "❚❚ Pause" : "▶ Resume"}
                </button>
              </>
            )}
            <button onClick={() => setMuted((m) => !m)} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold">
              {muted ? "🔇 Muted" : "🔊 Sound on"}
            </button>
            {tab === "episode" && (
              <button
                onClick={recording ? stopRecording : record}
                className={`rounded-full px-4 py-2 text-sm font-black ${recording ? "bg-red-600" : "bg-[#ff4fa8] text-[#17121f]"}`}
              >
                {recording ? "■ Stop & save" : "⏺ Record video (.webm)"}
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-white/70">Voice</span>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value as Voice)}
              className="flex-1 rounded-lg border border-white/20 bg-[#1a1535] px-2 py-1.5 text-sm"
            >
              <option value="auto">Auto (Bangla voice if available)</option>
              <option value="blip">Cartoon voice (lip-sync driven)</option>
              <option value="tts">Bangla text-to-speech</option>
              <option value="off">Off (music + SFX only)</option>
            </select>
          </label>
          {bn === false && <p className="text-xs text-amber-300/90">No Bangla system voice found on this device — the lip-synced cartoon voice is used instead.</p>}
          {tab !== "sheet" && runRef.current.dir && (
            <p className="text-xs text-white/50">
              {clock.t.toFixed(1)}s / {clock.total.toFixed(1)}s
            </p>
          )}
          {!fontsReady && <p className="text-xs text-white/40">Loading Bangla font…</p>}
        </div>

        <ul className="grid gap-1.5 text-sm text-white/80">
          {[
            "Jointed IK body — planted feet, weight shifts, anticipation → action → follow-through",
            "Real blinks every 2–4 s + extra blinks on emotional beats",
            "Bangla lip sync: AA / EE / OO / M-B-P closed lips, rest between words",
            "Full-face acting: eyes, brows, cheeks, mouth morph — never sticker swaps",
            "Living world: door, fan, lamps, window rain, neon, waiter, audience reactions",
            "One declared light (stage spot, upper-left): cel shadows, contact + cast shadows",
          ].map((x) => (
            <li key={x} className="flex gap-2">
              <span className="text-[#ffe11c]">✦</span>
              {x}
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-white/45">
          Note: the full script runs ≈ 50 s at natural stand-up delivery. Browser text-to-speech cannot be captured into recordings — use the lip-synced cartoon voice for exported video.
        </p>
      </aside>
    </main>
  );
}
