"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AudioEngine } from "@/engine/audio";
import { SHEET_PAGES, SHOTS, TEST_LEN, ambAt, renderFilm, renderOverlay, renderSheet, renderTest } from "@/engine/film";
import { CUES, DIALOGUE, TL, TOTAL, VO } from "@/engine/script";
import { H, W } from "@/engine/core";

type Mode = "sheet" | "test" | "film";
const MODES: { id: Mode; label: string; sub: string }[] = [
  { id: "sheet", label: "১ · ক্যারেক্টার শিট", sub: "সামনে / পাশে / পেছনে + ফেস স্টেট" },
  { id: "test", label: "২ · মুভমেন্ট টেস্ট", sub: "১৩ সেকেন্ড: হাঁটা, লাফ, দৌড়, এক্সপ্রেশন, লিপ-সিঙ্ক" },
  { id: "film", label: "৩ · পুরো ভিডিও", sub: `আনুমানিক ${Math.round(TOTAL)} সেকেন্ড · ৯:১৬ · ৬০fps` },
];
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function Player() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const tRef = useRef(0);
  const lastRef = useRef(0);
  const playingRef = useRef(false);
  const modeRef = useRef<Mode>("film");
  const pageRef = useRef(0);
  const loopRef = useRef(true);
  const recRef = useRef<{ mr: MediaRecorder; chunks: Blob[] } | null>(null);
  const ambRef = useRef("");
  const sheetT = useRef(0);

  const [mode, setMode] = useState<Mode>("film");
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [page, setPage] = useState(0);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(true);
  const [voice, setVoice] = useState<"unknown" | "yes" | "no">("unknown");
  const [recording, setRecording] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);

  const len = mode === "film" ? TOTAL : mode === "test" ? TEST_LEN : 0;

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);
  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  useEffect(() => {
    const load = async () => {
      try {
        await Promise.all([
          document.fonts.load('800 40px "Noto Sans Bengali"', "ছাগল"),
          document.fonts.load('700 40px "Noto Sans Bengali"', "টাকা"),
          document.fonts.load('600 40px "Noto Sans Bengali"', "টাকা"),
        ]);
      } catch {}
      setFontsReady(true);
    };
    void load();
  }, []);

  const stopSpeech = () => audioRef.current?.stopSpeech();

  const fireEvents = useCallback((a: number, b: number) => {
    const au = audioRef.current;
    if (!au || !au.ctx) return;
    for (const c of CUES) if (c.t > a && c.t <= b) au.sfx(c.k, c.v ?? 1);
    for (const v of VO) if (v.t0 > a && v.t0 <= b) au.speak(v.text, v.t1 - v.t0, 0.85);
    for (const d of DIALOGUE) if (d.t0 > a && d.t0 <= b) au.speak(d.text, d.t1 - d.t0, d.who === "ifat" ? 1.3 : 0.65, d.who === "motiur" ? 1.05 : 1);
  }, []);

  const finishRecording = useCallback(() => {
    const r = recRef.current;
    if (!r) return;
    r.mr.stop();
  }, []);

  // main render loop
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let prev = performance.now();
    let uiAcc = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      sheetT.current += dt;
      const m = modeRef.current;
      const au = audioRef.current;
      if (playingRef.current && m !== "sheet") {
        const L = m === "film" ? TOTAL : TEST_LEN;
        const a = tRef.current;
        let b = a + dt;
        if (b >= L) {
          if (recRef.current) {
            b = L - 0.001;
            playingRef.current = false;
            setPlaying(false);
            setTimeout(finishRecording, 250);
          } else if (loopRef.current) {
            fireEvents(a, L);
            b = b - L;
            lastRef.current = -0.001;
            stopSpeech();
          } else {
            b = L - 0.001;
            playingRef.current = false;
            setPlaying(false);
          }
        }
        if (m === "film") fireEvents(lastRef.current < b ? lastRef.current : -1, b);
        lastRef.current = b;
        tRef.current = b;
        if (m === "film" && au?.ctx) {
          const s = ambAt(b);
          if (ambRef.current !== s.amb) {
            ambRef.current = s.amb;
            au.setAmb(s.amb);
          }
          au.setMusic(s.music);
        }
      }
      try {
        const sc = cv.width / W;
        ctx.setTransform(sc, 0, 0, sc, 0, 0);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();
        if (m === "sheet") renderSheet(ctx, sheetT.current, pageRef.current);
        else if (m === "test") renderTest(ctx, tRef.current, tRef.current);
        else {
          renderFilm(ctx, tRef.current);
          renderOverlay(ctx, tRef.current);
        }
        ctx.restore();
      } catch {
        // a bad frame must never kill the loop: reset the context state and carry on
        cv.width = cv.width;
      }
      uiAcc += dt;
      if (uiAcc > 0.1) {
        uiAcc = 0;
        setT(tRef.current);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fireEvents, finishRecording, fontsReady]);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  const ensureAudio = () => {
    if (!audioRef.current) audioRef.current = new AudioEngine();
    audioRef.current.init();
    audioRef.current.setMuted(muted);
    setVoice(audioRef.current.hasVoice ? "yes" : "no");
    setTimeout(() => audioRef.current && setVoice(audioRef.current.hasVoice ? "yes" : "no"), 800);
  };

  const play = () => {
    ensureAudio();
    if (modeRef.current === "sheet") return;
    if (tRef.current >= len - 0.05) {
      tRef.current = 0;
      lastRef.current = -0.001;
    }
    // re-speak the sentence we paused in (if early enough)
    if (modeRef.current === "film") {
      const au = audioRef.current!;
      const cur = VO.find((v) => tRef.current > v.t0 + 0.05 && tRef.current < v.t1 - 1.0);
      if (cur && tRef.current - cur.t0 < (cur.t1 - cur.t0) * 0.45) au.speak(cur.text, cur.t1 - tRef.current, 0.85);
    }
    playingRef.current = true;
    setPlaying(true);
  };
  const pause = () => {
    playingRef.current = false;
    setPlaying(false);
    stopSpeech();
    audioRef.current?.killAmb();
    ambRef.current = "";
    audioRef.current?.setMusic(0);
  };
  const seek = (v: number) => {
    tRef.current = v;
    lastRef.current = v;
    stopSpeech();
    setT(v);
  };
  const switchMode = (m: Mode) => {
    pause();
    tRef.current = 0;
    lastRef.current = -0.001;
    setT(0);
    setMode(m);
    modeRef.current = m;
  };
  const toggleMute = () => {
    const nm = !muted;
    setMuted(nm);
    audioRef.current?.setMuted(nm);
  };

  const record = async () => {
    const cv = canvasRef.current;
    if (!cv || recording) return;
    if (typeof MediaRecorder === "undefined") {
      alert("এই ব্রাউজারে রেকর্ডিং সাপোর্ট নেই (Chrome/Edge ব্যবহার করুন)।");
      return;
    }
    pause();
    ensureAudio();
    setMode("film");
    modeRef.current = "film";
    cv.width = W;
    cv.height = H;
    const stream = cv.captureStream(60);
    const at = audioRef.current?.rec?.stream.getAudioTracks()[0];
    if (at) stream.addTrack(at);
    const types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mimeType = types.find((x) => MediaRecorder.isTypeSupported(x));
    const mr = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14_000_000 });
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "15-lakh-chagol-kando-1080x1920.webm";
      a.click();
      recRef.current = null;
      setRecording(false);
      cv.width = 720;
      cv.height = 1280;
      audioRef.current?.killAmb();
      audioRef.current?.setMusic(0);
      ambRef.current = "";
    };
    recRef.current = { mr, chunks };
    setRecording(true);
    tRef.current = 0;
    lastRef.current = -0.001;
    mr.start(500);
    playingRef.current = true;
    setPlaying(true);
  };

  const chapter = (g: number) => {
    seek(g);
    if (!playingRef.current) play();
  };
  const curShot = SHOTS.find((s) => t >= s.t0 && t < s.t1) ?? SHOTS[SHOTS.length - 1];

  return (
    <div className="flex flex-col items-center gap-4 lg:flex-row lg:items-start lg:justify-center">
      <div className="flex w-full max-w-[460px] flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => switchMode(m.id)}
              className={`rounded-xl border-2 px-2 py-2 text-left text-xs font-bold leading-tight transition ${mode === m.id ? "border-yellow-300 bg-yellow-300 text-purple-950" : "border-purple-400/40 bg-purple-900/50 text-purple-100 hover:bg-purple-800/70"}`}
            >
              <div className="text-[13px]">{m.label}</div>
              <div className="mt-0.5 text-[10px] font-medium opacity-80">{m.sub}</div>
            </button>
          ))}
        </div>

        <div className="relative mx-auto aspect-[9/16] w-full overflow-hidden rounded-[28px] border-[6px] border-black bg-black shadow-[0_20px_60px_rgba(0,0,0,0.6)]" style={{ maxHeight: "78vh", width: "min(100%, calc(78vh * 9 / 16))" }}>
          <canvas ref={canvasRef} width={720} height={1280} className="h-full w-full" />
          {!playing && mode !== "sheet" && !recording && (
            <button onClick={play} className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[1px]" aria-label="প্লে">
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-yellow-300 text-5xl text-purple-950 shadow-xl">▶</span>
            </button>
          )}
          {recording && <div className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">● রেকর্ডিং… {fmt(t)}</div>}
        </div>

        {mode === "sheet" ? (
          <div className="flex flex-wrap justify-center gap-2">
            {SHEET_PAGES.map((p, i) => (
              <button key={p} onClick={() => setPage(i)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${page === i ? "bg-yellow-300 text-purple-950" : "bg-purple-900/70 text-purple-100 hover:bg-purple-800"}`}>
                {p}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <button onClick={playing ? pause : play} className="h-10 w-10 shrink-0 rounded-full bg-yellow-300 font-black text-purple-950">
                {playing ? "❚❚" : "▶"}
              </button>
              <input type="range" min={0} max={len} step={0.05} value={Math.min(t, len)} onChange={(e) => seek(parseFloat(e.target.value))} className="h-2 w-full accent-yellow-300" />
              <span className="w-24 shrink-0 text-right text-xs tabular-nums text-purple-200">
                {fmt(t)} / {fmt(len)}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-purple-200">
              <span className="rounded-full bg-purple-900/70 px-3 py-1">{mode === "film" ? `দৃশ্য: ${curShot.label}` : "মুভমেন্ট টেস্ট"}</span>
              <div className="flex gap-2">
                <button onClick={toggleMute} className="rounded-full bg-purple-900/70 px-3 py-1 font-bold hover:bg-purple-800">
                  {muted ? "🔇 মিউট" : "🔊 সাউন্ড"}
                </button>
                <button onClick={() => setLoop(!loop)} className={`rounded-full px-3 py-1 font-bold ${loop ? "bg-yellow-300 text-purple-950" : "bg-purple-900/70 hover:bg-purple-800"}`}>
                  🔄 লুপ
                </button>
                {mode === "film" && (
                  <button onClick={record} disabled={recording} className="rounded-full bg-red-500 px-3 py-1 font-bold text-white hover:bg-red-400 disabled:opacity-50">
                    ⏺ WebM রেকর্ড
                  </button>
                )}
              </div>
            </div>
            {voice === "no" && <p className="rounded-lg bg-orange-500/20 px-3 py-2 text-xs text-orange-200">আপনার ব্রাউজারে বাংলা টিটিএস ভয়েস পাওয়া যায়নি — Chrome/Edge (Android বা Windows) এ বাংলা ভয়েস সহ চালালে ন্যারেশন শোনা যাবে। সাবটাইটেল ও সাউন্ড-ইফেক্ট চলবে।</p>}
          </>
        )}
      </div>

      {mode === "film" && (
        <div className="w-full max-w-[460px] rounded-2xl border border-purple-400/30 bg-purple-950/60 p-4 lg:max-w-[300px]">
          <h3 className="mb-2 text-sm font-black text-yellow-300">দৃশ্য তালিকা (ক্লিক করে যান)</h3>
          <ol className="max-h-[70vh] space-y-1 overflow-auto pr-1 text-sm">
            {SHOTS.map((s) => (
              <li key={s.id}>
                <button onClick={() => chapter(s.t0)} className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition ${curShot.id === s.id ? "bg-yellow-300 font-bold text-purple-950" : "text-purple-100 hover:bg-purple-800/70"}`}>
                  <span>{s.label}</span>
                  <span className="text-[11px] tabular-nums opacity-70">{fmt(s.t0)}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[11px] leading-relaxed text-purple-300">
            লিপ-সিঙ্ক শুধু দুটি লাইনে ({fmt(TL.b3[0] + 1.3)} ও {fmt(TL.r2[1])}); বাকি সব জায়গায় ন্যারেটরের গলা, সবার মুখ বন্ধ।
          </p>
        </div>
      )}
    </div>
  );
}
