import { useCallback, useEffect, useRef, useState } from 'react';
import { Stage } from './components/Stage';
import { DOOMSDAY, DOOMSDAY_CHAPTERS } from './lib/projects';
import { SfxEngine } from './lib/audio';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function App() {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [sound, setSound] = useState(false);
  const stageBox = useRef<HTMLDivElement>(null);
  const clock = useRef({ last: 0, t: 0, playing: false });
  const engine = useRef<{ ctx: AudioContext; sfx: SfxEngine } | null>(null);

  const stopAudio = useCallback(() => { engine.current?.sfx.stop(); }, []);
  const startAudio = useCallback((from: number) => {
    if (!sound) return;
    if (!engine.current) {
      const ctx = new AudioContext();
      engine.current = { ctx, sfx: new SfxEngine(ctx) };
    }
    void engine.current.ctx.resume();
    engine.current.sfx.start(DOOMSDAY, from);
  }, [sound]);

  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      const c = clock.current;
      const dt = Math.min(0.08, (now - c.last) / 1000 || 0);
      c.last = now;
      if (c.playing) {
        c.t += dt;
        if (c.t >= DOOMSDAY.duration) {
          if (loop) { c.t = 0; startAudio(0); }
          else { c.t = DOOMSDAY.duration; c.playing = false; setPlaying(false); stopAudio(); }
        }
        setT(c.t);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loop, startAudio, stopAudio]);

  const play = () => {
    const c = clock.current;
    if (c.t >= DOOMSDAY.duration - 0.05) c.t = 0;
    c.playing = true;
    setPlaying(true);
    startAudio(c.t);
  };
  const pause = () => {
    clock.current.playing = false;
    setPlaying(false);
    stopAudio();
  };
  const seek = (v: number) => {
    clock.current.t = v;
    setT(v);
    if (clock.current.playing) startAudio(v);
  };

  return (
    <div className="min-h-screen text-white">
      <header className="border-b border-white/10 bg-gradient-to-r from-[#173521] via-[#1c102a] to-[#3c0b1a] px-4 py-5 md:px-8">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-black tracking-tight md:text-4xl">DOOMSDAY: <span className="text-emerald-300">মুখোশের পেছনের ঈশ্বর</span></h1>
          <p className="mt-1 text-sm text-white/65">৯০ সেকেন্ড • ৯:১৬ • ২৪ fps • মৌলিক সেল-শেডেড SVG • বাংলা ন্যারেশন ও ডাবড চরিত্র-সংলাপ</p>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-7 px-4 py-6 md:px-8 lg:grid-cols-[420px_1fr]">
        <section>
          <div ref={stageBox} className="mx-auto bg-black" style={{ width: 'min(100%,420px,calc(84vh * .5625))' }}>
            <Stage project={DOOMSDAY} t={Math.min(t, DOOMSDAY.duration - 0.0001)} />
          </div>
          <div className="mx-auto mt-3 space-y-3" style={{ width: 'min(100%,420px)' }}>
            <div className="flex items-center gap-2">
              <button onClick={playing ? pause : play} className="rounded-full bg-emerald-400 px-5 py-2 text-sm font-black text-black hover:bg-emerald-300">{playing ? '⏸ থামাও' : '▶ চালাও'}</button>
              <button onClick={() => seek(0)} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">⏮ শুরু</button>
              <button onClick={() => void stageBox.current?.requestFullscreen?.()} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">⛶</button>
              <span className="ml-auto font-mono text-sm text-white/70">{fmt(t)} / ১:৩০</span>
            </div>
            <input aria-label="Timeline" type="range" min={0} max={DOOMSDAY.duration} step={1 / 24} value={Math.min(t, DOOMSDAY.duration)} onChange={(e) => seek(Number(e.target.value))} className="w-full" />
            <div className="flex flex-wrap gap-4 text-sm text-white/80">
              <label className="flex items-center gap-2"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> সিমলেস লুপ</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={sound} onChange={(e) => { setSound(e.target.checked); if (!e.target.checked) stopAudio(); }} /> প্রসিডিউরাল SFX</label>
            </div>
          </div>
        </section>
        <aside className="space-y-5">
          <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/5 p-5">
            <h2 className="mb-3 text-lg font-black text-emerald-300">অধ্যায়</h2>
            <div className="grid grid-cols-2 gap-2">
              {DOOMSDAY_CHAPTERS.map((c) => <button key={c.name} onClick={() => seek(c.t)} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-sm font-bold hover:bg-white/15"><span className="mr-2 font-mono text-emerald-300">{fmt(c.t)}</span>{c.name}</button>)}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm leading-relaxed text-white/75">
            <h2 className="mb-2 text-lg font-black text-amber-300">উৎপাদন-লক</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>মূল স্ক্রিপ্ট, বাংলা সংলাপ, ১২টি ভয়েস-উইন্ডো ও ৯০ সেকেন্ডের টাইমলাইন অপরিবর্তিত।</li>
              <li>২৮.০ সেকেন্ডে মুখোশ-অপসারণ, vacuum silence, সাদা-কালো ধাক্কা ও হার্টবিট।</li>
              <li>ডুম, পিটার ও স্ট্রেঞ্জের জন্য আলাদা কণ্ঠ-প্রক্রিয়াকরণ; ন্যারেটর আগের নির্বাচিত রিপ্লেসমেন্ট ভয়েস।</li>
              <li>কোনো অভিনেতার মুখ, Marvel লোগো বা এমব্লেম নেই—সব চরিত্র ও পটভূমি মৌলিক।</li>
              <li>ইন্টার‌্যাক্টিভ প্রিভিউতে narration বন্ধ; এক্সপোর্ট-মাস্টারে বাংলা narration, SFX ও মৌলিক সঙ্গীত থাকবে।</li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}