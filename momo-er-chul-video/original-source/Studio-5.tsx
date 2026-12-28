"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { buildMomoStory, buildTestStory } from "@/engine/story";
import { renderFrame, Story } from "@/engine/stage";
import { renderSheet, SHEET_PAGES } from "@/engine/sheet";
import { AudioEngine, VoiceMode } from "@/engine/audio";

type Tab = "sheet" | "test" | "video";
interface EpLine { t0: number; t1: number; speaker: string; sub: string; narr?: boolean }
interface Episode { slug: string; title: string; durationSec: number; lines: EpLine[] }

const SPEAKERS: Record<string, string> = { dadu: "গল্পদাদু", rafik: "রফিক", karim: "করিম", none: "মুভমেন্ট" };
const clean = (s: string) => s.replace(/[«»]/g, "");
const fmt = (t: number) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${(t % 60).toFixed(1).padStart(4, "0")}`;

const RULES = [
  "পূর্ণ শরীরের জয়েন্ট: ঘাড়, কাঁধ, কনুই, কব্জি, আঙুল, মেরুদণ্ড, হিপ, হাঁটু, গোড়ালি",
  "হাঁটা/দৌড় — প্রতিটি পা মাটিতে বসে (কোনো স্কেটিং নয়), হিল-টু-টো রোল",
  "অ্যান্টিসিপেশন → অ্যাকশন → ফলো-থ্রু; চুল/কাপড়ের স্প্রিং সেকেন্ডারি মোশন",
  "২–৪ সেকেন্ডে পলক + আবেগের মুহূর্তে বাড়তি পলক",
  "২৭+ ফেস প্যারামিটার: ভুরু, চোখ, গাল, নাক, ঠোঁট, ঘাম, অশ্রু, শিরা — স্মুথ ট্রানজিশন",
  "বাংলা টেক্সট থেকে ঠোঁটের আকৃতি (AA/EE/OO/M-B-P) — কথার সাথে মিল",
  "৪+ লেয়ার প্যারালাক্স: আকাশ, দূরের শহর, দোকান, অ্যাকশন লেয়ার, ফোরগ্রাউন্ড",
  "জীবন্ত ব্যাকগ্রাউন্ড: ফ্যান, দরজা, রিকশা, কুকুর, পাখি, বাতাসে গাছ/পর্দা/কাপড়",
  "এক আলো, এক দিক: কেল শ্যাডো শরীরের সাথে ঘোরে + পায়ের নিচে কনট্যাক্ট শ্যাডো",
  "ক্যামেরা ট্র্যাক করে, ইম্প্যাক্টে শেক, শেষ আবেগে পুশ-ইন",
];

export default function Studio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stories = useRef<{ momo?: Story; test?: Story }>({});
  const audio = useRef<AudioEngine | null>(null);
  const clock = useRef({ t: 0, t0: 0, wall: 0, playing: false });
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("video");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [quality, setQuality] = useState(720);
  const [voice, setVoice] = useState<VoiceMode>("synth");
  const [music, setMusic] = useState(true);
  const [sfx, setSfx] = useState(true);
  const [sheetPage, setSheetPage] = useState(-1);
  const [exporting, setExporting] = useState(false);
  const [exportSize, setExportSize] = useState(2160);
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [bnVoice, setBnVoice] = useState(false);
  const [note, setNote] = useState("");

  const cfg = useRef({ tab, quality, sheetPage, voice, music, sfx });
  useEffect(() => { cfg.current = { tab, quality, sheetPage, voice, music, sfx }; });

  useEffect(() => {
    stories.current.momo = buildMomoStory();
    stories.current.test = buildTestStory();
    audio.current = new AudioEngine();
    document.fonts?.load("900 40px 'Noto Sans Bengali'").catch(() => undefined);
    setReady(true);
    fetch("/api/episodes").then((r) => r.json()).then((d) => { if (d.episodes?.[0]) setEpisode(d.episodes[0] as Episode); }).catch(() => undefined);
    const chk = () => setBnVoice(typeof speechSynthesis !== "undefined" && speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith("bn")));
    chk();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.onvoiceschanged = chk;
  }, []);

  const curStory = useCallback((): Story => (cfg.current.tab === "test" ? stories.current.test! : stories.current.momo!), []);

  const stopAudio = useCallback(() => audio.current?.stop(), []);

  const startAudio = useCallback((from: number, forceSynth = false) => {
    const a = audio.current; if (!a) return;
    const c = cfg.current;
    if (c.tab === "sheet") return;
    a.ensure();
    a.play(curStory(), from, { voice: forceSynth ? "synth" : c.voice, music: c.music, sfx: c.sfx });
  }, [curStory]);

  const play = useCallback((from?: number, forceSynth = false) => {
    const st = curStory(); const ck = clock.current;
    let t = from ?? ck.t;
    if (t >= st.duration - 0.05) t = 0;
    ck.t = t; ck.t0 = t; ck.wall = performance.now(); ck.playing = true;
    setPlaying(true);
    startAudio(t, forceSynth);
  }, [curStory, startAudio]);

  const pause = useCallback(() => { clock.current.playing = false; setPlaying(false); stopAudio(); }, [stopAudio]);

  const seek = useCallback((t: number) => {
    const ck = clock.current; ck.t = t; ck.t0 = t; ck.wall = performance.now();
    setTime(t);
    if (ck.playing) startAudio(t);
  }, [startAudio]);

  const finish = useCallback(() => {
    clock.current.playing = false; setPlaying(false); stopAudio();
    const r = recRef.current;
    if (r && r.state !== "inactive") setTimeout(() => r.stop(), 400);
  }, [stopAudio]);

  // main render loop
  useEffect(() => {
    if (!ready) return;
    let raf = 0, lastUi = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const cv = canvasRef.current; if (!cv) return;
      const ctx = cv.getContext("2d"); if (!ctx) return;
      const c = cfg.current; const ck = clock.current;
      if (cv.width !== c.quality) { cv.width = c.quality; cv.height = Math.round((c.quality * 16) / 9); }
      const W = cv.width;
      if (c.tab === "sheet") {
        const page = c.sheetPage >= 0 ? c.sheetPage : Math.floor(now / 6500) % SHEET_PAGES;
        renderSheet(ctx, W / 1080, now / 1000, page);
        return;
      }
      const st = c.tab === "test" ? stories.current.test! : stories.current.momo!;
      if (ck.playing) {
        ck.t = ck.t0 + (now - ck.wall) / 1000;
        if (ck.t >= st.duration) { ck.t = st.duration - 0.001; finish(); }
      }
      renderFrame(ctx, st, { W, H: cv.height, t: Math.max(0, Math.min(ck.t, st.duration - 0.001)) });
      if (now - lastUi > 120) { setTime(ck.t); lastUi = now; }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, finish]);

  const switchTab = (t: Tab) => {
    pause();
    clock.current.t = 0; clock.current.t0 = 0; setTime(0);
    setTab(t);
    cfg.current.tab = t;
  };

  const startExport = async () => {
    const cv = canvasRef.current; const a = audio.current;
    if (!cv || !a) return;
    if (typeof MediaRecorder === "undefined") { setNote("এই ব্রাউজারে MediaRecorder নেই — Chrome/Edge ব্যবহার করুন।"); return; }
    if (cfg.current.tab !== "video") switchTab("video");
    pause();
    cfg.current.tab = "video";
    cfg.current.quality = exportSize;
    cv.width = exportSize; cv.height = Math.round((exportSize * 16) / 9);
    setQuality(exportSize);
    a.ensure();
    const stream = cv.captureStream(60);
    a.dest?.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: exportSize >= 2160 ? 60_000_000 : 24_000_000 });
    chunks.current = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const el = document.createElement("a");
      el.href = url; el.download = `momo-er-chul-${cv.width}x${cv.height}-60fps.webm`; el.click();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
      setExporting(false); setNote(`এক্সপোর্ট শেষ: ${cv.width}×${cv.height} @60fps WebM ডাউনলোড হয়েছে।`);
      cfg.current.quality = 720; setQuality(720);
    };
    recRef.current = rec;
    setExporting(true);
    setNote("রেকর্ড হচ্ছে… শেষ পর্যন্ত ট্যাব খোলা রাখুন (ভিডিওর দৈর্ঘ্যের সমান সময় লাগবে)।");
    fetch("/api/renders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ episodeSlug: "momo-er-chul", width: cv.width, height: cv.height, fps: 60, voice: "synth" }) }).catch(() => undefined);
    rec.start(250);
    setTimeout(() => play(0, true), 120);
  };

  const story = ready ? (tab === "test" ? stories.current.test : stories.current.momo) : undefined;
  const dur = story?.duration ?? 57.6;
  const transcript: EpLine[] = tab === "video"
    ? (episode?.lines ?? story?.lines.map((l) => ({ t0: l.t0, t1: l.t1, speaker: l.speaker, sub: l.sub, narr: l.narr })) ?? [])
    : story?.lines.map((l) => ({ t0: l.t0, t1: l.t1, speaker: l.speaker, sub: l.sub })) ?? [];
  const activeIdx = transcript.findIndex((l) => time >= l.t0 && time <= l.t1);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#3a1d5c_0%,#140c24_60%)] px-4 py-5 lg:px-8">
      <header className="mx-auto mb-5 flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight lg:text-3xl">
            <span className="text-[#ffe14a]">২ডি সেল-শেডেড</span> অ্যানিমেশন স্টুডিও
          </h1>
          <p className="text-sm text-white/70">পূর্ণ শরীরের নড়াচড়া • জীবন্ত ব্যাকগ্রাউন্ড • পলক • অভিব্যক্তি • লিপ-সিঙ্ক • গল্পের অঙ্গভঙ্গি — ৯:১৬ • ৬০ ফ্রেম • ২১৬০×৩৮৪০</p>
        </div>
        <nav className="flex gap-2 rounded-2xl bg-white/10 p-1.5">
          {([["sheet", "১. ক্যারেক্টার শিট"], ["test", "২. মুভমেন্ট টেস্ট"], ["video", "৩. ফুল ভিডিও"]] as [Tab, string][]).map(([k, l]) => (
            <button key={k} onClick={() => switchTab(k)} className={`rounded-xl px-4 py-2 text-sm font-bold transition ${tab === k ? "bg-[#ffe14a] text-[#2a1840] shadow" : "text-white/80 hover:bg-white/10"}`}>{l}</button>
          ))}
        </nav>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(320px,470px)_1fr]">
        <section className="flex flex-col items-center gap-3">
          <div className="relative w-full rounded-[2.2rem] border-[6px] border-[#1c1426] bg-black p-1 shadow-[0_20px_80px_rgba(255,120,60,.25)]" style={{ maxWidth: "min(100%, calc(84vh * 9 / 16))" }}>
            <canvas ref={canvasRef} width={720} height={1280} className="block w-full rounded-[1.8rem]" style={{ aspectRatio: "9 / 16" }} />
            {exporting && <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-bold"><span className="h-2 w-2 animate-pulse rounded-full bg-white" /> REC {fmt(time)}</div>}
          </div>
          {tab !== "sheet" && (
            <div className="w-full" style={{ maxWidth: "min(100%, calc(84vh * 9 / 16))" }}>
              <input type="range" min={0} max={dur} step={0.01} value={Math.min(time, dur)} onChange={(e) => seek(parseFloat(e.target.value))} className="w-full accent-[#ffe14a]" disabled={exporting} />
              <div className="mt-1 flex items-center justify-between gap-2">
                <button onClick={() => (playing ? pause() : play())} disabled={exporting} className="rounded-full bg-[#ffe14a] px-5 py-2 text-sm font-black text-[#2a1840] shadow hover:brightness-110 disabled:opacity-50">{playing ? "⏸ থামুন" : "▶ চালান"}</button>
                <button onClick={() => { pause(); seek(0); }} disabled={exporting} className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25 disabled:opacity-50">⏮ শুরু</button>
                <span className="ml-auto font-mono text-xs text-white/70">{fmt(time)} / {fmt(dur)}</span>
              </div>
            </div>
          )}
          {tab === "sheet" && (
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={() => setSheetPage(-1)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${sheetPage === -1 ? "bg-[#ffe14a] text-[#2a1840]" : "bg-white/15"}`}>অটো</button>
              {Array.from({ length: SHEET_PAGES }).map((_, i) => (
                <button key={i} onClick={() => setSheetPage(i)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${sheetPage === i ? "bg-[#ffe14a] text-[#2a1840]" : "bg-white/15"}`}>পাতা {i + 1}</button>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-5">
          <div className="grid gap-4 rounded-3xl bg-white/[0.07] p-5 ring-1 ring-white/10 md:grid-cols-2">
            <div>
              <h2 className="mb-2 text-lg font-black text-[#ffe14a]">
                {tab === "sheet" ? "ক্যারেক্টার শিট" : tab === "test" ? "মুভমেন্ট টেস্ট" : "মোমোর চুল — ফুল ভিডিও (৫৭ সেকেন্ড)"}
              </h2>
              <p className="text-sm leading-relaxed text-white/80">
                {tab === "sheet" && "আটটি চরিত্র — সামনে/পাশ/পেছন ভিউ এবং ৬টি ফেস স্টেট। প্রতিটি চরিত্র শ্বাস নেয়, পলক ফেলে, চুল-কাপড় দোলে। ডিজাইন সব দৃশ্যে একই থাকে।"}
                {tab === "test" && "হাঁটা, দুঃখী/রাগী হাঁটা, দৌড় + ধাওয়া, লাফ (squash & stretch), মারামারি, পড়া-ওঠা, নাচ ও বাউ — একই চরিত্র, পরিষ্কার লেবেলসহ।"}
                {tab === "video" && "গল্পদাদু (কথক) ছোট বৃত্তে গল্প বলেন, চরিত্ররা অভিনয় করে: মোমোর দোকান → মারামারি → ধাওয়া → ঘরের দৃশ্য। কড়া শব্দগুলো বিপ/সেন্সর করা এবং ঘরের দৃশ্য মোজাইকে ঢাকা।"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {["৯:১৬", "৬০ fps", "২১৬০×৩৮৪০", "বাংলা", "সেল-শেডেড"].map((b) => <span key={b} className="rounded-full bg-white/10 px-2.5 py-1 font-bold">{b}</span>)}
              </div>
            </div>
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between gap-3">
                <span className="font-bold">কণ্ঠ</span>
                <select value={voice} onChange={(e) => { setVoice(e.target.value as VoiceMode); cfg.current.voice = e.target.value as VoiceMode; if (clock.current.playing) setTimeout(() => startAudio(clock.current.t), 0); }} className="rounded-lg bg-[#2a1840] px-2 py-1.5 text-white ring-1 ring-white/20">
                  <option value="synth">কার্টুন ভয়েস (ঠোঁটের সাথে হুবহু মিল, এক্সপোর্টযোগ্য)</option>
                  <option value="tts">ব্রাউজার বাংলা TTS {bnVoice ? "✓" : "(বাংলা ভয়েস পাওয়া যায়নি)"}</option>
                  <option value="both">দুটোই</option>
                  <option value="off">নিঃশব্দ</option>
                </select>
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2"><input type="checkbox" checked={music} onChange={(e) => { setMusic(e.target.checked); cfg.current.music = e.target.checked; }} className="accent-[#ffe14a]" /> মিউজিক</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={sfx} onChange={(e) => { setSfx(e.target.checked); cfg.current.sfx = e.target.checked; }} className="accent-[#ffe14a]" /> সাউন্ড ইফেক্ট</label>
              </div>
              <label className="flex items-center justify-between gap-3">
                <span className="font-bold">প্রিভিউ রেজোলিউশন</span>
                <select value={quality} onChange={(e) => setQuality(parseInt(e.target.value))} disabled={exporting} className="rounded-lg bg-[#2a1840] px-2 py-1.5 ring-1 ring-white/20">
                  <option value={540}>540×960 (দ্রুত)</option><option value={720}>720×1280</option><option value={1080}>1080×1920</option>
                </select>
              </label>
              {tab === "video" && (
                <div className="rounded-2xl bg-black/25 p-3 ring-1 ring-white/10">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-bold">ভিডিও এক্সপোর্ট (WebM, ৬০ fps)</span>
                    <select value={exportSize} onChange={(e) => setExportSize(parseInt(e.target.value))} disabled={exporting} className="rounded-lg bg-[#2a1840] px-2 py-1 ring-1 ring-white/20">
                      <option value={2160}>২১৬০×৩৮৪০ (4K)</option><option value={1080}>১০৮০×১৯২০</option>
                    </select>
                  </div>
                  <button onClick={startExport} disabled={exporting || !ready} className="w-full rounded-xl bg-gradient-to-r from-[#ff5a7a] to-[#ff9a3c] py-2.5 text-sm font-black shadow hover:brightness-110 disabled:opacity-50">{exporting ? "রেকর্ড হচ্ছে…" : "⏺ রেকর্ড করে ডাউনলোড"}</button>
                  <p className="mt-2 text-[11px] leading-snug text-white/60">এক্সপোর্টে কার্টুন-ভয়েস + মিউজিক + SFX মিশে যায় (ব্রাউজার TTS ক্যাপচার করা যায় না)। ৪কে রেন্ডার কম্পিউটারের গতির উপর নির্ভর করে — ধীর হলে ১০৮০p বেছে নিন।</p>
                </div>
              )}
              {note && <p className="rounded-lg bg-white/10 p-2 text-xs">{note}</p>}
            </div>
          </div>

          {tab !== "sheet" && (
            <div className="rounded-3xl bg-white/[0.07] p-5 ring-1 ring-white/10">
              <h3 className="mb-3 text-base font-black">{tab === "video" ? "স্ক্রিপ্ট ও সাবটাইটেল (ডাটাবেস থেকে)" : "মুভমেন্ট লেবেল"}</h3>
              <ol className="max-h-72 space-y-1.5 overflow-auto pr-1 text-sm">
                {transcript.map((l, i) => (
                  <li key={i}>
                    <button onClick={() => seek(l.t0)} className={`flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition ${i === activeIdx ? "bg-[#ffe14a] text-[#2a1840]" : "bg-white/5 hover:bg-white/10"}`}>
                      <span className="mt-0.5 w-24 shrink-0 font-mono text-xs opacity-70">{fmt(l.t0)}–{fmt(l.t1)}</span>
                      <span className="w-20 shrink-0 text-xs font-black">{SPEAKERS[l.speaker] ?? l.speaker}</span>
                      <span className="font-semibold">{clean(l.sub)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="rounded-3xl bg-white/[0.07] p-5 ring-1 ring-white/10">
            <h3 className="mb-3 text-base font-black">স্টুডিও নিয়ম — এই প্রজেক্টে যা আছে</h3>
            <ul className="grid gap-1.5 text-sm text-white/85 md:grid-cols-2">
              {RULES.map((r) => <li key={r} className="flex gap-2"><span className="text-[#ffe14a]">✔</span>{r}</li>)}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
