import { useEffect, useRef, useState } from 'react';
import { Film } from './engine/film';
import { drawSheet, drawMoveTest } from './engine/sheet';
import { startAudio, speak, type AudioRig } from './engine/audio';
import { LINES, DURATION } from './engine/story';

type Tab = 'sheet' | 'move' | 'film';
const BEATS = [
  { a: 0, b: 4, n: 'THE HOOK', d: 'সিরিয়াস মোড — জানালার গ্রিল, B&W টোন, করুণ ভায়োলিন, বৃষ্টি, কাক, ঝুলন্ত কাপড়।' },
  { a: 4, b: 11, n: 'THE BUILD-UP', d: 'ঘুরে ক্যামেরার দিকে — বুকে হাত, পকেট খালি, কপালে হাত, তারপর ধীর পায়ে হাঁটা।' },
  { a: 11, b: 18, n: 'THE TWIST', d: 'রঙ ফোটে! ওয়াশরুমের দরজা, বেল্ট বাঁধা, Zzzzt—CLACK! সব স্তব্ধ, ফ্যান ধীর, বিড়াল লাফায়।' },
  { a: 18, b: 25, n: 'THE PEAK', d: 'রোবটের মতো সোজা, কাঁপা পা, ঘাম, মাছি, হার্টবিট, ফোনের ভাইব্রেশন, ফিসফিস ভয়েস।' },
  { a: 25, b: 30, n: 'ENDING + CTA', d: 'হাত কাছে গিয়েও ফিরে আসে, গোঙানি, চোখে জল, পাঞ্চলাইন + CTA, করুণ বাঁশি।' },
];

function useLoop(fn: (t: number) => void) {
  const ref = useRef(fn); ref.current = fn;
  useEffect(() => { let id = 0; const t0 = performance.now(); const f = () => { ref.current((performance.now() - t0) / 1000); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, []);
}

function Sheet() {
  const cv = useRef<HTMLCanvasElement>(null);
  useLoop(t => { const c = cv.current; if (!c) return; const ctx = c.getContext('2d')!; ctx.setTransform(1, 0, 0, 1, 0, 0); drawSheet(ctx, t); });
  return <canvas ref={cv} width={1200} height={760} className="w-full max-w-5xl rounded-2xl border-4 border-[#ffd43b]/80 shadow-2xl" />;
}
function MoveTest() {
  const cv = useRef<HTMLCanvasElement>(null);
  useLoop(t => { const c = cv.current; if (!c) return; const ctx = c.getContext('2d')!; ctx.setTransform(1.5, 0, 0, 1.5, 0, 0); drawMoveTest(ctx, t); });
  return <div className="aspect-[9/16] w-full max-w-[400px] overflow-hidden rounded-3xl border-4 border-[#ffd43b]/80 shadow-2xl"><canvas ref={cv} width={810} height={1440} className="h-full w-full" /></div>;
}

function FilmPlayer() {
  const cv = useRef<HTMLCanvasElement>(null);
  const film = useRef(new Film());
  const S = useRef({ playing: false, start: 0, audio: null as AudioRig | null, timers: [] as number[], rec: null as MediaRecorder | null, chunks: [] as Blob[], recording: false });
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [voice, setVoice] = useState(true);
  const [done, setDone] = useState(false);
  const [recording, setRecording] = useState(false);
  const [hasBn, setHasBn] = useState<boolean | null>(null);
  const lastUi = useRef(0);

  const draw = (t: number) => { const c = cv.current; if (!c) return; const ctx = c.getContext('2d')!; const s = c.width / 540; ctx.setTransform(s, 0, 0, s, 0, 0); film.current.render(ctx, t); };
  useEffect(() => {
    document.fonts?.load('700 31px "Hind Siliguri"').finally(() => { film.current.reset(); draw(2.0); });
    const chk = () => setHasBn(speechSynthesis.getVoices().some(v => /^bn/i.test(v.lang)));
    try { chk(); speechSynthesis.onvoiceschanged = chk; } catch { setHasBn(false); }
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stop = () => {
    const s = S.current; s.playing = false; s.timers.forEach(clearTimeout); s.timers = [];
    try { speechSynthesis.cancel(); } catch { /* */ }
    s.audio?.stop(); s.audio = null;
    if (s.rec && s.rec.state !== 'inactive') s.rec.stop();
  };
  const finish = () => {
    const s = S.current; s.playing = false; setPlaying(false); setDone(true); setRecording(false);
    s.timers.forEach(clearTimeout); try { speechSynthesis.cancel(); } catch { /* */ }
    const a = s.audio; s.audio = null; setTimeout(() => a?.stop(), 400);
    if (s.rec && s.rec.state !== 'inactive') setTimeout(() => s.rec?.stop(), 300);
  };
  const play = (record = false) => {
    stop(); const s = S.current; const c = cv.current!;
    film.current.reset(); c.width = record ? 1080 : 810; c.height = record ? 1920 : 1440;
    const a = startAudio(); a.ctx.resume(); s.audio = a; s.start = performance.now() + 120; s.playing = true; setPlaying(true); setDone(false); setRecording(record);
    if (voice) LINES.forEach(L => s.timers.push(window.setTimeout(() => { try { speak(L.text, L.b - L.a, L.pitch, L.vol); } catch { /* */ } }, L.a * 1000 + 120)));
    if (record) {
      try {
        const stream = c.captureStream(60); a.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
        const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
        const mr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 }); s.chunks = [];
        mr.ondataavailable = e => e.data.size && s.chunks.push(e.data);
        mr.onstop = () => { const url = URL.createObjectURL(new Blob(s.chunks, { type: 'video/webm' })); const l = document.createElement('a'); l.href = url; l.download = 'duniyar-sobcheye-boro-kosto-1080x1920.webm'; l.click(); };
        mr.start(250); s.rec = mr;
      } catch { setRecording(false); }
    }
  };
  useLoop(() => {
    const s = S.current; if (!s.playing) return;
    const t = (performance.now() - s.start) / 1000; if (t < 0) { return; }
    if (t >= DURATION) { draw(DURATION - 0.01); finish(); return; }
    draw(t); if (performance.now() - lastUi.current > 90) { lastUi.current = performance.now(); setTime(t); }
  });

  const beat = BEATS.findIndex(b => time >= b.a && time < b.b);
  return (
    <div className="flex w-full flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
      <div className="flex w-full max-w-[400px] flex-col gap-3">
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-3xl border-4 border-[#ffd43b]/80 bg-black shadow-2xl shadow-fuchsia-900/40">
          <canvas ref={cv} width={810} height={1440} className="h-full w-full" />
          {!playing && (
            <button onClick={() => play(false)} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/35 backdrop-blur-[1px] transition hover:bg-black/20">
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#ffd43b] text-5xl text-[#1a1024] shadow-xl">{done ? '↻' : '▶'}</span>
              <span className="rounded-full bg-black/70 px-4 py-1 text-sm font-bold text-white">{done ? 'আবার দেখো' : 'প্লে করো — ৩০ সেকেন্ড'}</span>
            </button>
          )}
          {recording && <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-white" />REC 1080×1920</div>}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-[#ffd43b] to-fuchsia-500" style={{ width: `${(playing ? time / DURATION : done ? 1 : 0) * 100}%` }} /></div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => play(false)} className="rounded-xl bg-[#ffd43b] px-4 py-2 text-sm font-bold text-[#1a1024] hover:brightness-110">{playing ? '↻ Restart' : '▶ Play'}</button>
          <button onClick={() => { stop(); setPlaying(false); }} disabled={!playing} className="rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white disabled:opacity-30">■ Stop</button>
          <button onClick={() => play(true)} className="rounded-xl bg-fuchsia-600 px-4 py-2 text-sm font-bold text-white hover:brightness-110" title="Renders at 1080×1920, 60fps and downloads a .webm with the synthesized music + SFX">● Export 1080×1920 .webm</button>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-white/80"><input type="checkbox" checked={voice} onChange={e => setVoice(e.target.checked)} className="accent-[#ffd43b]" />বাংলা ভয়েস</label>
        </div>
        <p className="text-xs leading-relaxed text-white/50">
          {hasBn === false ? '⚠ এই ব্রাউজারে বাংলা TTS ভয়েস পাওয়া যায়নি — সাবটাইটেল + লিপ-সিঙ্ক ঠিকই চলবে, ভয়েস শুনতে Chrome/Edge-এ বাংলা ভয়েস ইনস্টল করো। ' : ''}
          Music, SFX (zip, heartbeat, rain, flute…) সব সরাসরি সিন্থেসাইজ করা। এক্সপোর্টে ব্রাউজার-ভয়েস রেকর্ড হয় না — সেটা এডিটরে আলাদা যোগ করো।
        </p>
      </div>
      <div className="w-full max-w-md space-y-3">
        <h3 className="text-lg font-extrabold text-[#ffd43b]">Shot list · beat by beat</h3>
        {BEATS.map((b, i) => (
          <div key={b.n} className={`rounded-2xl border p-3 transition ${beat === i && playing ? 'border-[#ffd43b] bg-[#ffd43b]/10' : 'border-white/10 bg-white/5'}`}>
            <div className="flex items-center justify-between text-xs font-bold tracking-wider text-fuchsia-300"><span>{b.n}</span><span>{String(b.a).padStart(2, '0')}–{String(b.b).padStart(2, '0')}s</span></div>
            <p className="mt-1 text-sm text-white/80">{b.d}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-white/60">
          <b className="text-white/90">Production checklist ✔</b><br />
          Jointed IK body · planted feet (distance-driven gait) · blink every 2–4s + beat blinks · Bangla lip-sync visemes (M/B/P close lips) · face morphs between emotions (brows, lids, pupils, tears, sweat, pale) ·
          ONE light (window, from the left) · cel shadow follows every limb · contact + cast shadows · 4 parallax layers · fan slows (never freezes) · door on hinges with momentum · curtain, steam, rain, crow, cat, phone, clock, picture all react.
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('film');
  const tabs: [Tab, string, string][] = [['sheet', '1 · Character Sheet', 'ফ্রন্ট / সাইড / ব্যাক + ফেস স্টেট'], ['move', '2 · Movement Test', 'হাঁটা, দৌড়, লাফ, টিপটো'], ['film', '3 · Full Video', 'দুনিয়ার সবচেয়ে বড় কষ্ট 💀']];
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1a1024] via-[#241238] to-[#120a1a] px-4 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 text-center">
          <div className="text-xs font-bold tracking-[0.3em] text-fuchsia-300">2D CEL-SHADED ANIMATION STUDIO</div>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">দুনিয়ার সবচেয়ে বড় কষ্ট <span>💀</span></h1>
          <p className="mt-1 text-sm text-white/60">Episode 1 · 30s · 9:16 · 60fps · বাংলা — Full-body movement, real expressions, living background</p>
        </header>
        <nav className="mb-8 grid gap-2 sm:grid-cols-3">
          {tabs.map(([k, n, d]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-2xl border px-4 py-3 text-left transition ${tab === k ? 'border-[#ffd43b] bg-[#ffd43b] text-[#1a1024]' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
              <div className="font-extrabold">{n}</div><div className={`text-xs ${tab === k ? 'text-[#1a1024]/70' : 'text-white/50'}`}>{d}</div>
            </button>
          ))}
        </nav>
        <main className="flex justify-center">
          {tab === 'sheet' && <Sheet />}
          {tab === 'move' && <MoveTest />}
          {tab === 'film' && <FilmPlayer />}
        </main>
      </div>
    </div>
  );
}
