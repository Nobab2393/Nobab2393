import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stage, bn } from './components/Stage';
import { CharacterSheet } from './components/CharacterSheet';
import { story, test } from './story/script';
import { SfxEngine } from './audio/sfx';
import { VoiceDirector } from './audio/voice';
import type { Project } from './engine/types';

type Tab = 'sheet' | 'test' | 'story';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function App() {
  const [tab, setTab] = useState<Tab>('sheet');
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [sound, setSound] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [, force] = useState(0);

  const sfx = useRef<SfxEngine>(new SfxEngine());
  const voice = useRef<VoiceDirector>(new VoiceDirector());
  const stageBox = useRef<HTMLDivElement>(null);
  const clock = useRef({ last: 0, t: 0, playing: false });

  const project: Project | null = tab === 'test' ? test : tab === 'story' ? story : null;
  const drive = useMemo(() => voice.current.driver(), []);

  useEffect(() => {
    sfx.current.enabled = sound;
    voice.current.enabled = voiceOn;
  }, [sound, voiceOn]);

  // live animation clock (sheet tab keeps idle animation running too)
  useEffect(() => {
    let raf = 0;
    const loopFn = (now: number) => {
      const c = clock.current;
      const dt = Math.min(0.1, (now - c.last) / 1000 || 0);
      c.last = now;
      if (c.playing && project) {
        const prev = c.t;
        c.t += dt;
        if (c.t >= project.duration) {
          if (loop) {
            c.t = 0;
            voice.current.reset();
            sfx.current.start(project, 0);
            voice.current.tick(project, 0.0001, -0.001);
          } else {
            c.t = project.duration;
            c.playing = false;
            setPlaying(false);
            sfx.current.stop();
            voice.current.stop();
          }
        } else {
          voice.current.tick(project, c.t, prev);
        }
      } else if (!project) {
        c.t += dt;
      }
      setT(c.t);
      raf = requestAnimationFrame(loopFn);
    };
    raf = requestAnimationFrame(loopFn);
    return () => cancelAnimationFrame(raf);
  }, [project, loop]);

  const stopAll = useCallback(() => {
    clock.current.playing = false;
    setPlaying(false);
    sfx.current.stop();
    voice.current.reset();
  }, []);

  useEffect(() => {
    stopAll();
    clock.current.t = 0;
    setT(0);
  }, [tab, stopAll]);

  const play = () => {
    if (!project) return;
    const c = clock.current;
    if (c.t >= project.duration - 0.05) c.t = 0;
    voice.current.reset();
    sfx.current.enabled = sound;
    sfx.current.start(project, c.t);
    voice.current.tick(project, c.t + 0.0001, c.t - 0.001);
    c.playing = true;
    setPlaying(true);
    force((n) => n + 1);
  };
  const pause = () => stopAll();
  const seek = (v: number) => {
    const c = clock.current;
    c.t = v;
    setT(v);
    if (c.playing && project) {
      voice.current.reset();
      sfx.current.start(project, v);
      voice.current.tick(project, v + 0.0001, v - 0.001);
    }
  };
  const fullscreen = () => { void stageBox.current?.requestFullscreen?.(); };

  const pacing = useMemo(() => {
    const spc = 0.072;
    return story.lines.map((l) => {
      const chars = Array.from(l.text.replace(/\*/g, '')).length;
      const need = (chars * spc) / (l.t1 - l.t0);
      return { id: l.id, who: l.who, chars, dur: l.t1 - l.t0, need, text: l.text.replace(/\*/g, '') };
    });
  }, []);

  const v = voice.current;

  return (
    <div className="min-h-screen bg-[#0d0916] text-white">
      <header className="border-b border-white/10 bg-gradient-to-r from-[#2a1646] to-[#14091f] px-4 py-4 md:px-8">
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
          🎬 মুখোশের পেছনের সম্রাট <span className="text-amber-300">— 2D সেল-শেডেড অ্যানিমেশন স্টুডিও</span>
        </h1>
        <p className="mt-1 text-sm text-white/60">
          ব্লিংক • শ্বাস-প্রশ্বাস • বাংলা লিপ-সিঙ্ক • গল্প-অনুযায়ী জেসচার • ৯:১৬ (১০৮০×১৯২০ ডিজাইন) • ২৪ ফ্রেম ব্লিংক-টাইমিং
        </p>
        <nav className="mt-4 flex flex-wrap gap-2">
          {([
            ['sheet', 'ধাপ ১ • ক্যারেক্টার শিট'],
            ['test', 'ধাপ ২ • ১০ সেকেন্ড অ্যাক্টিং টেস্ট'],
            ['story', 'ধাপ ৩ • পূর্ণ গল্প (৯০ সেকেন্ড)'],
          ] as [Tab, string][]).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition ${tab === k ? 'bg-amber-400 text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'sheet' && (
        <main className="mx-auto max-w-5xl px-4 py-6 md:px-8">
          <div className="mb-5 rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm leading-relaxed text-amber-100">
            <b>আগে পড়ুন:</b> মার্ভেলের আসল চরিত্র (ডুম, স্পাইডার-ম্যান, স্ট্রেঞ্জ, টনি স্টার্ক/RDJ-র চেহারা) আমি আঁকতে বা অ্যানিমেট করতে পারি না।
            তাই <b>একই গল্প-কাঠামো, একই টাইমিং, ২৮ সেকেন্ডের টুইস্ট, ১ vs ২ ডাইলেমা ও সিমলেস লুপ</b> রেখে একদম <b>নতুন মৌলিক চরিত্র</b> বানিয়েছি।
            নিচের সব ফেস সত্যিকারের লাইভ অ্যানিমেশন (শ্বাস, ব্লিংক, সুইচ-এ ঘুরছে) — স্থির ছবি নয়।
          </div>
          <CharacterSheet t={t} />
        </main>
      )}

      {project && (
        <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:px-8 lg:grid-cols-[420px_1fr]">
          <div>
            <div ref={stageBox} className="mx-auto bg-black" style={{ width: 'min(100%, 420px, calc(86vh * 0.5625))' }}>
              <Stage project={project} t={t} drive={drive} />
            </div>
            <div className="mx-auto mt-3 space-y-2" style={{ width: 'min(100%, 420px)' }}>
              <div className="flex items-center gap-2">
                <button onClick={playing ? pause : play} className="rounded-full bg-amber-400 px-5 py-2 text-sm font-extrabold text-black hover:bg-amber-300">
                  {playing ? '⏸ থামাও' : '▶ চালাও'}
                </button>
                <button onClick={() => { stopAll(); clock.current.t = 0; setT(0); }} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">⏮ শুরু</button>
                <button onClick={fullscreen} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">⛶ ফুলস্ক্রিন</button>
                <span className="ml-auto font-mono text-sm text-white/70">{fmt(t)} / {fmt(project.duration)}</span>
              </div>
              <input type="range" min={0} max={project.duration} step={0.04} value={Math.min(t, project.duration)} onChange={(e) => seek(parseFloat(e.target.value))} className="w-full" />
              <div className="flex flex-wrap gap-4 text-sm text-white/80">
                <label className="flex items-center gap-2"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> সিমলেস লুপ</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> SFX + মিউজিক</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} /> বাংলা ভয়েস</label>
              </div>
            </div>
          </div>

          <aside className="space-y-4 text-sm leading-relaxed">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <h2 className="mb-2 text-base font-bold text-amber-300">
                {tab === 'test' ? 'টেস্টে যা দেখবেন (শুধু ১ জন চরিত্র — কাই)' : 'এই ভিডিওতে যা আছে'}
              </h2>
              {tab === 'test' ? (
                <ol className="list-decimal space-y-1 pl-5 text-white/80">
                  <li><b>০–২.৪s</b> শুধু আইডল: শ্বাসে কাঁধ ওঠানামা, নরম দুলুনি, ওজন বদল, ২–৪ সেকেন্ডে ব্লিংক।</li>
                  <li><b>২.৪–৫.৬s</b> অফ-স্ক্রিন ন্যারেটর শকিং লাইন বলে।</li>
                  <li><b>৪.৩৫s</b> “আরিন ভস” শব্দে: চোখ বড়, ভ্রু ওপরে, মাথা পেছনে, হাত মাঝ-আকাশে ফ্রিজ → তারপর নামে (১টি জেসচার) + অতিরিক্ত ব্লিংক।</li>
                  <li><b>৬.৬–৯.৪s</b> কাঁপা গলায় নিজের লাইন — স্বর অনুযায়ী মুখের আকার (আ/ও/ই/ম-এ ঠোঁট বন্ধ), বাক্যের শেষে মুখ বিশ্রামে।</li>
                </ol>
              ) : (
                <ul className="list-disc space-y-1 pl-5 text-white/80">
                  <li>১৬টি কাট, ৭টি চরিত্র-ডিজাইন, প্রতিটি শটে শ্বাস + ব্লিংক + আইলাইন।</li>
                  <li><b>২৮.০s</b>: ভ্যাকুয়াম সাইলেন্স (সব SFX মিউট, ছবি সাদা-কালো) → ভারী হার্টবিট; মুখোশ হাতের টানে উড়ে যায়।</li>
                  <li><b>৫৯–৬৫s</b>: গল্পের সবচেয়ে বড় লাইনে ধীর পুশ-ইন; জেসচার প্রতিটি কী-ওয়ার্ডে (পরিবার → হার্ট, কিড → আঙুল, পুড়িয়ে → মুঠো)।</li>
                  <li><b>৮০–৮৬s</b>: স্প্লিট-স্ক্রিন + ১/২ অপশন + কাঁপা আঙুল ইনসেট।</li>
                  <li><b>৮৮.৭s</b>: ভ্যারকের কালো চোখের মণিতে জুম → ব্ল্যাকে কাট → প্রথম ফ্রেমে লুপ।</li>
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <h2 className="mb-2 text-base font-bold text-amber-300">🔊 ভয়েস অবস্থা</h2>
              {v.unsupported ? (
                <p className="text-red-300">এই ব্রাউজারে স্পিচ-সিন্থেসিস নেই। সাবটাইটেল + লিপ-সিঙ্ক টাইমলাইন-অনুযায়ী চলবে।</p>
              ) : v.hasVoice ? (
                <p className="text-emerald-300">বাংলা ভয়েস পাওয়া গেছে: {v.voiceName}। মুখ ভয়েসের শুরু/শেষ ধরে সিঙ্ক হয়।</p>
              ) : (
                <p className="text-amber-200">
                  এই ডিভাইসে কোনো বাংলা TTS ভয়েস ইনস্টল নেই। ভয়েস ছাড়াই সাবটাইটেল ও লিপ-সিঙ্ক টাইমলাইন ধরে চলবে। (Chrome/Edge/Android-এ “বাংলা” ভয়েস ইনস্টল করলে অডিও যুক্ত হবে।)
                </p>
              )}
              <p className="mt-2 text-xs text-white/50">নোট: ব্রাউজারের TTS-ভয়েস সরাসরি ভিডিও-ফাইলে রেকর্ড হয় না; এক্সপোর্টের জন্য ফুলস্ক্রিনে স্ক্রিন-রেকর্ড করুন বা ভয়েসওভার আলাদা রেকর্ড করে ব্যবহার করুন।</p>
            </div>

            {tab === 'story' && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h2 className="mb-2 text-base font-bold text-amber-300">⏱ ভয়েস-গতি রিপোর্ট (৯০ সেকেন্ডে স্ক্রিপ্ট ঠাসা)</h2>
                <p className="mb-2 text-xs text-white/60">স্বাভাবিক বাংলা ≈ ১৪ অক্ষর/সেকেন্ড। “গতি” ১.৭× এর বেশি হলে ভয়েস খুব দ্রুত শোনাবে — ওই লাইনগুলো ছাঁটার পরামর্শ।</p>
                <div className="max-h-64 space-y-1 overflow-auto pr-1">
                  {pacing.map((p) => (
                    <div key={p.id} className="flex items-center gap-2 text-xs">
                      <span className="w-8 font-mono text-white/50">{p.id}</span>
                      <span className={`w-14 rounded px-1 text-center font-bold ${p.need > 2 ? 'bg-red-500/80' : p.need > 1.7 ? 'bg-amber-500/80 text-black' : 'bg-emerald-600/70'}`}>{bn(p.need.toFixed(1))}×</span>
                      <span className="truncate text-white/70">{p.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </main>
      )}

      <footer className="px-4 py-6 text-center text-xs text-white/40">
        সব চরিত্র, প্রপ ও দৃশ্য মৌলিক SVG সেল-শেডেড আর্ট • লিপ-সিঙ্ক বাংলা অক্ষর→সিলেবল→মুখের আকার (আ, ও, ই, ম-ঠোঁট বন্ধ) অনুযায়ী
      </footer>
    </div>
  );
}
