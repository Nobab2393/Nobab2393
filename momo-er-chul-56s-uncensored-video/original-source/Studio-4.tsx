"use client";
/* eslint-disable */
import { useCallback, useEffect, useRef, useState } from "react";
import { renderStory, DURATION, LINES, SCENES, SFX_EVENTS } from "@/engine/story";
import { renderSheet, renderTest, SHEET_CHARS } from "@/engine/sheet";
import { visemeAt } from "@/engine/face";
import { AudioEngine } from "@/engine/audio";
import { LOOKS } from "@/engine/rig";

type Mode = "sheet" | "test" | "video";
const TABS: { id: Mode; label: string; sub: string }[] = [
  { id: "sheet", label: "১ · ক্যারেক্টার শিট", sub: "Character sheet" },
  { id: "test", label: "২ · মুভমেন্ট টেস্ট", sub: "Movement test" },
  { id: "video", label: "৩ · পূর্ণ ভিডিও", sub: "Full video · 56s" },
];

export default function Studio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const [mode, setMode] = useState<Mode>("video");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [sound, setSound] = useState(true);
  const [volume, setVolume] = useState(0.9);
  const [charIdx, setCharIdx] = useState(0);
  const [res, setRes] = useState(1);
  const [recording, setRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [msg, setMsg] = useState("");

  const st = useRef({ mode: "video" as Mode, playing: false, T: 0, last: 0, charIdx: 0, res: 1, recording: false, lastSfx: 0, lastLine: -1, frames: 0, fpsT: 0 });
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => { st.current.mode = mode; }, [mode]);
  useEffect(() => { st.current.charIdx = charIdx; }, [charIdx]);
  useEffect(() => { st.current.res = res; const c = canvasRef.current; if (c && !st.current.recording) { c.width = Math.round(1080 * res); c.height = Math.round(1920 * res); } }, [res]);
  useEffect(() => { if (audioRef.current) { audioRef.current.enabled = sound; if (!sound) audioRef.current.stopSpeech(); } }, [sound]);
  useEffect(() => { audioRef.current?.setVolume(volume); }, [volume]);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) audioRef.current = new AudioEngine();
    audioRef.current.init();
    audioRef.current.enabled = sound;
    audioRef.current.setVolume(volume);
    return audioRef.current;
  }, [sound, volume]);

  const stopRecording = useCallback(() => {
    const r = recRef.current;
    if (r && r.state !== "inactive") r.stop();
  }, []);

  // main render loop
  useEffect(() => {
    let raf = 0;
    const fontReady = (document as any).fonts?.load ? Promise.all([
      (document as any).fonts.load('900 58px "Noto Sans Bengali"'), (document as any).fonts.load('800 40px "Noto Sans Bengali"'), (document as any).fonts.load('700 30px "Noto Sans Bengali"'),
    ]).catch(() => {}) : Promise.resolve();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const s = st.current;
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext("2d")!;
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 0;
      s.last = now;
      if (s.playing) s.T += dt;
      const audio = audioRef.current;
      if (s.mode === "video" && s.T >= DURATION) {
        s.T = DURATION - 0.001;
        if (s.recording) { stopRecording(); }
        s.playing = false; setPlaying(false);
        audio?.stopSpeech();
      }
      const sc = c.width / 1080;
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      let info: any = null;
      const T = s.T;
      try {
        if (s.mode === "video") info = renderStory(ctx, T);
        else if (s.mode === "sheet") renderSheet(ctx, T, s.charIdx);
        else renderTest(ctx, T);
      } catch (e) { console.error(e); }
      // audio sync
      if (audio && audio.ctx && s.playing) {
        if (s.mode === "video") {
          audio.music(T);
          audio.steps(info, info?.camX ?? 0, T);
          for (const ev of SFX_EVENTS) if (ev.t > s.lastSfx && ev.t <= T && T - ev.t < 0.25) audio.play(ev.k);
          let active: any = null, ai = -1;
          LINES.forEach((l, i) => { if (T >= l.t0 && T <= l.t1) { active = l; ai = i; } });
          if (ai !== s.lastLine) { if (active && T - active.t0 < 0.6) audio.speakLine(active, T); else audio.stopSpeech(); s.lastLine = ai; }
          audio.babble(active ? visemeAt(active, T) : null, active);
        } else if (s.mode === "test") {
          audio.music(T * 0 + (T % 18) * 0.5 + 40);
        }
      }
      s.lastSfx = T;
      s.frames++;
      if (now - s.fpsT > 1000) { setFps(s.frames); s.frames = 0; s.fpsT = now; setTime(T); }
    };
    fontReady.then(() => { raf = requestAnimationFrame(loop); });
    return () => cancelAnimationFrame(raf);
  }, [stopRecording]);

  useEffect(() => {
    const c = canvasRef.current;
    if (c) { c.width = 1080; c.height = 1920; }
  }, []);

  const togglePlay = () => {
    const a = ensureAudio();
    const s = st.current;
    if (!s.playing && s.mode === "video" && s.T >= DURATION - 0.01) { s.T = 0; a.resetTracking(); s.lastLine = -1; }
    s.playing = !s.playing;
    s.lastSfx = s.T;
    if (!s.playing) a.stopSpeech(); else { a.resetTracking(); s.lastLine = -1; }
    setPlaying(s.playing);
  };
  const seek = (t: number) => {
    const s = st.current;
    s.T = t; s.lastSfx = t; s.lastLine = -1; setTime(t);
    audioRef.current?.stopSpeech(); audioRef.current?.resetTracking();
  };
  const restart = () => { seek(0); };
  const switchMode = (m: Mode) => {
    const s = st.current;
    s.mode = m; setMode(m); s.T = 0; s.lastSfx = 0; s.lastLine = -1;
    audioRef.current?.stopSpeech();
    s.playing = m !== "sheet" ? true : true; setPlaying(true);
    ensureAudio();
  };

  const startExport = () => {
    const a = ensureAudio();
    const c = canvasRef.current!;
    const s = st.current;
    if (s.recording) return;
    setDownloadUrl(null);
    switchMode("video");
    c.width = Math.round(1080 * res); c.height = Math.round(1920 * res);
    const vs = (c as any).captureStream(60) as MediaStream;
    const as = a.dest!.stream;
    as.getAudioTracks().forEach((t: any) => vs.addTrack(t));
    const types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mime = types.find((t) => (window as any).MediaRecorder?.isTypeSupported(t)) || "";
    const rec = new MediaRecorder(vs, { mimeType: mime || undefined, videoBitsPerSecond: res >= 2 ? 45_000_000 : res > 1 ? 28_000_000 : 16_000_000 });
    chunks.current = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks.current, { type: "video/webm" });
      setDownloadUrl(URL.createObjectURL(blob));
      s.recording = false; setRecording(false); setMsg("রেন্ডার শেষ — ডাউনলোড করুন");
    };
    recRef.current = rec;
    s.recording = true; setRecording(true);
    setMsg(`রেকর্ড হচ্ছে… ${c.width}×${c.height} @60fps (শেষ পর্যন্ত অপেক্ষা করুন)`);
    seek(0);
    rec.start(250);
    s.playing = true; setPlaying(true);
  };

  const curLine = LINES.find((l) => time >= l.t0 && time <= l.t1);
  const scene = SCENES.find((q) => time >= q[0] && time < q[1]) || SCENES[SCENES.length - 1];

  return (
    <main className="min-h-screen bg-[#17121f] text-white" style={{ fontFamily: '"Noto Sans Bengali","Hind Siliguri","Nirmala UI",system-ui,sans-serif' }}>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">২ডি সেল-শেডেড অ্যানিমেশন স্টুডিও</h1>
          <p className="text-sm text-white/60">মোমোর চুল · ৯:১৬ · ৬০ fps · পূর্ণ শরীরের অ্যানিমেশন · জীবন্ত ব্যাকগ্রাউন্ড · ব্লিঙ্ক + লিপ-সিঙ্ক</p>
        </div>
        <div className="flex gap-2">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => switchMode(t.id)} className={`rounded-xl px-4 py-2 text-left text-sm font-bold transition ${mode === t.id ? "bg-[#ffe14a] text-black" : "bg-white/10 hover:bg-white/20"}`}>
              <div>{t.label}</div>
              <div className="text-[11px] font-medium opacity-70">{t.sub}</div>
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-5 lg:grid-cols-[minmax(0,420px)_1fr]">
        <section>
          <div className="overflow-hidden rounded-2xl border-4 border-black bg-black shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
            <canvas ref={canvasRef} className="block h-auto w-full" style={{ aspectRatio: "9 / 16" }} />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button onClick={togglePlay} className="rounded-xl bg-[#ffe14a] px-5 py-2 font-black text-black">{playing ? "⏸ থামুন" : "▶ চালান"}</button>
            <button onClick={restart} className="rounded-xl bg-white/10 px-4 py-2 font-bold hover:bg-white/20">⟲</button>
            <button onClick={() => setSound((v) => !v)} className="rounded-xl bg-white/10 px-4 py-2 font-bold hover:bg-white/20">{sound ? "🔊" : "🔇"}</button>
            <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(+e.target.value)} className="w-24 accent-yellow-300" />
            <span className="ml-auto text-xs text-white/50">{fps} fps</span>
          </div>
          {mode === "video" && (
            <div className="mt-3">
              <input type="range" min={0} max={DURATION} step={0.01} value={Math.min(time, DURATION)} onChange={(e) => seek(+e.target.value)} className="w-full accent-yellow-300" />
              <div className="flex justify-between text-xs text-white/60"><span>{time.toFixed(1)}s</span><span>{scene[2]}</span><span>{DURATION}s</span></div>
            </div>
          )}
          {mode === "sheet" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {SHEET_CHARS.map((k, i) => (
                <button key={k} onClick={() => setCharIdx(i)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${charIdx === i ? "bg-[#ffe14a] text-black" : "bg-white/10 hover:bg-white/20"}`}>{(LOOKS as any)[k].name.split(" ")[0]}</button>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl bg-white/5 p-4">
            <h2 className="mb-2 text-lg font-black">🎬 ভিডিও এক্সপোর্ট</h2>
            <p className="mb-3 text-sm text-white/65">৫৬ সেকেন্ডের পুরো ভিডিও রিয়েল-টাইমে রেকর্ড হয়ে WebM ফাইল হিসেবে নামবে (ছবি + SFX + মিউজিক)। ব্রাউজারের বাংলা TTS কণ্ঠ রেকর্ডে ধরা যায় না — এর জায়গায় লিপ-সিঙ্ক-চালিত ভয়েস-ব্যাবল রেকর্ড হয়।</p>
            <div className="flex flex-wrap items-center gap-3">
              <select value={res} onChange={(e) => setRes(+e.target.value)} disabled={recording} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold">
                <option value={1} className="text-black">1080×1920 · 60fps (মসৃণ)</option>
                <option value={1.3333} className="text-black">1440×2560 · 60fps</option>
                <option value={2} className="text-black">2160×3840 · 60fps (4K, শক্তিশালী পিসি দরকার)</option>
              </select>
              <button onClick={startExport} disabled={recording} className="rounded-xl bg-[#e8483d] px-5 py-2 font-black disabled:opacity-50">{recording ? "রেকর্ড হচ্ছে…" : "● রেন্ডার ও রেকর্ড"}</button>
              {recording && <button onClick={stopRecording} className="rounded-xl bg-white/10 px-4 py-2 font-bold">■ বন্ধ</button>}
              {downloadUrl && <a href={downloadUrl} download="momo-chul-2d-cel.webm" className="rounded-xl bg-[#58b868] px-5 py-2 font-black text-black">⬇ ডাউনলোড .webm</a>}
            </div>
            {msg && <p className="mt-2 text-sm text-[#ffe14a]">{msg}</p>}
          </div>

          <div className="rounded-2xl bg-white/5 p-4">
            <h2 className="mb-2 text-lg font-black">📜 দৃশ্য ও সংলাপ</h2>
            <div className="mb-3 flex flex-wrap gap-2">
              {SCENES.map((q) => (
                <button key={q[2]} onClick={() => { if (mode !== "video") switchMode("video"); seek(q[0]); }} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${mode === "video" && time >= q[0] && time < q[1] ? "bg-[#ffe14a] text-black" : "bg-white/10 hover:bg-white/20"}`}>{q[2]} <span className="opacity-60">{q[0]}–{q[1]}s</span></button>
              ))}
            </div>
            <ol className="space-y-1.5 text-sm">
              {LINES.map((l, i) => (
                <li key={i} className={`rounded-lg px-3 py-2 ${curLine === l && mode === "video" ? "bg-[#ffe14a] text-black" : "bg-white/5"}`}>
                  <span className="mr-2 text-[11px] font-bold opacity-60">{l.t0.toFixed(0)}–{l.t1.toFixed(0)}s · {l.id === "nar" ? "কথক" : l.id === "R" ? "রফিক" : "করিম"}</span>
                  {l.sub.replace(/[{}]/g, "")}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl bg-white/5 p-4 text-sm text-white/70">
            <h2 className="mb-2 text-lg font-black text-white">✅ কী কী আছে</h2>
            <ul className="grid gap-1 sm:grid-cols-2">
              <li>• জয়েন্টেড শরীর: হাঁটা/দৌড়ে পা মাটিতে বসে (IK, স্লাইড নেই)</li>
              <li>• লাফ, ঘুষি, লাথি, পড়া, নাচ, বসা-ওঠা</li>
              <li>• প্রতি ২–৪ সেকেন্ডে ব্লিঙ্ক + আবেগে এক্সট্রা ব্লিঙ্ক</li>
              <li>• বাংলা টেক্সট থেকে ভিসিম লিপ-সিঙ্ক</li>
              <li>• ২৪ ধরনের মুখের অভিনয়, মসৃণ ট্রানজিশন, অসম মুখ</li>
              <li>• ৫ স্তরের প্যারালাক্স, হাওয়ার একই দিক</li>
              <li>• চলন্ত রিকশা/বাস (চাকা ঘোরে), কাক, কুকুর, পথচারী</li>
              <li>• এক আলো, কাট-শেডো + কন্ট্যাক্ট শেডো</li>
              <li>• সিলিং ফ্যান, পর্দা, দরজা, বাল্ব — সব চলমান</li>
              <li>• ক্যামেরা ট্র্যাক/পুশ-ইন/শেক, স্পিড লাইন</li>
            </ul>
            <p className="mt-3 text-xs text-white/45">কনটেন্ট নোট: গালি ও প্রাপ্তবয়স্ক শব্দ সাবটাইটেলে * দিয়ে সেন্সর ও ভয়েসে বিপ করা; ঘরের দৃশ্য পর্দার আড়ালে সিলুয়েটে, অশ্লীল নয়।</p>
          </div>
        </section>
      </div>
    </main>
  );
}
