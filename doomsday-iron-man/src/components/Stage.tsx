"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Line, Project, Speaker } from "@/lib/anim";
import { clamp, NAMES } from "@/lib/anim";
import { audio } from "@/lib/audio";
import StageFrame, { lineAt, shotIndex } from "./StageFrame";
import { DURATION as TL_DURATION, unwarp, warp } from "@/lib/timeline";

const WHO_COL: Record<string, string> = {
  peter: "#c22430", doom: "#1d7a44", strange: "#c23a5a", tony: "#f2b632", narrator: "#7fe8ff",
};
const WHO_LABEL: Record<Speaker, string> = {
  narrator: "ন্যারেটর", doom: NAMES.doom, peter: NAMES.peter, tony: NAMES.tony, strange: NAMES.strange,
};

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
};

function Caption({ line }: { line: Line }) {
  const parts = useMemo(() => {
    const out: { s: string; hi: boolean }[] = [];
    let rest = line.text;
    while (rest.length) {
      const i = rest.indexOf("[[");
      const j = rest.indexOf("]]");
      if (i === -1 || j === -1 || j < i) { out.push({ s: rest, hi: false }); break; }
      if (i > 0) out.push({ s: rest.slice(0, i), hi: false });
      out.push({ s: rest.slice(i + 2, j), hi: true });
      rest = rest.slice(j + 2);
    }
    return out;
  }, [line.text]);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 px-[5cqw] pb-[7cqw]">
      <div className="mb-[1.6cqw] flex items-center gap-[1.6cqw]">
        <span
          className="rounded-full px-[2.4cqw] py-[0.5cqw] text-[2.4cqw] font-bold tracking-wide"
          style={{ background: WHO_COL[line.who] + "22", color: WHO_COL[line.who], border: `1px solid ${WHO_COL[line.who]}55` }}
        >
          {WHO_LABEL[line.who]}
        </span>
      </div>
      <p
        className="text-center font-bold leading-[1.55] text-white"
        style={{ fontSize: "4.15cqw", textShadow: "0 2px 10px #000, 0 0 26px #000" }}
      >
        {parts.map((p, i) =>
          p.hi ? (
            <span key={i} style={{ color: "#ffd400", textShadow: "0 0 22px #ffd40066, 0 2px 10px #000" }}>
              {p.s}
            </span>
          ) : (
            <span key={i}>{p.s}</span>
          )
        )}
      </p>
    </div>
  );
}

export default function Stage({
  project, chapters, title,
}: {
  project: Project;
  chapters: { name: string; t: number }[];
  title: string;
}) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceNote, setVoiceNote] = useState(false);
  const raf = useRef<number | null>(null);
  const last = useRef<number>(0);
  const sfxIdx = useRef<number>(0);
  const lineIdx = useRef<number>(-1);

  const si = shotIndex(project, t);
  const shot = project.shots[si];
  const line = lineAt(project, unwarp(t));

  // ── অডিও ইভেন্ট / VO / মিউজিক
  const syncAudio = useCallback((now: number, seek = false) => {
    if (!started) return;
    // sfx
    if (seek) {
      sfxIdx.current = project.sfx.findIndex((s) => s.t >= now);
      if (sfxIdx.current < 0) sfxIdx.current = project.sfx.length;
    } else {
      while (sfxIdx.current < project.sfx.length && project.sfx[sfxIdx.current].t <= now) {
        const e = project.sfx[sfxIdx.current];
        if (now - e.t < 0.35) audio.sfx(e.k);
        sfxIdx.current++;
      }
    }
    // mood
    let mood = project.moods[0]?.m ?? "none";
    for (const m of project.moods) if (m.t <= now) mood = m.m;
    audio.setMood(mood);
    // VO
    const li = project.lines.findIndex((l) => now >= l.t0 - 0.05 && now <= l.t1);
    if (li !== lineIdx.current) {
      lineIdx.current = li;
      const l = project.lines[li];
      if (l) audio.setLine(li, l.who, l.text, l.t1 - l.t0);
      else audio.setLine(-1, null);
    }
  }, [project, started]);

  // ── ঘড়ি
  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.12, (now - last.current) / 1000);
      last.current = now;
      setT((prev) => {
        let nt = prev + dt;
        if (nt >= TL_DURATION) {
          nt = 0;
          sfxIdx.current = 0;
          lineIdx.current = -1;
          audio.setLine(-1, null);
        }
        syncAudio(nt);
        return nt;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [playing, TL_DURATION, syncAudio]);

  useEffect(() => () => { audio.stopVoice(); if (raf.current) cancelAnimationFrame(raf.current); }, []);

  // ?t=২৬ ডিপ-লিংক (প্রিভিউ/শেয়ার)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const qs = q.get("t");
    if (qs) {
      const v = clamp(parseFloat(qs) || 0, 0, TL_DURATION - 0.05);
      setT(v);
      setStarted(true);
      lineIdx.current = -1;
      sfxIdx.current = 0;
    }
  }, [TL_DURATION]);

  // কীবোর্ড
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") { e.preventDefault(); toggle(); }
      else if (e.key === "r" || e.key === "R") restart();
      else if (e.key === "m" || e.key === "M") toggleMute();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const play = () => {
    audio.init();
    audio.resume();
    audio.setMuted(muted);
    setStarted(true);
    setPlaying(true);
    setVoiceNote(!audio.hasBangla);
    syncAudio(t, true);
  };
  const toggle = () => {
    if (!started) return play();
    setPlaying((p) => {
      if (p) { audio.stopVoice(); }
      else { audio.resume(); syncAudio(t, true); }
      return !p;
    });
  };
  const restart = () => {
    setT(0); sfxIdx.current = 0; lineIdx.current = -1;
    audio.setLine(-1, null);
    setStarted(true); audio.init(); audio.resume(); audio.setMuted(muted);
    setPlaying(true);
    syncAudio(0, true);
  };
  const seek = (v: number) => {
    setT(v); sfxIdx.current = 0; lineIdx.current = -1;
    audio.setLine(-1, null);
    if (!started) { setStarted(true); audio.init(); audio.resume(); }
    syncAudio(v, true);
  };
  const toggleMute = () => {
    setMuted((m) => { audio.setMuted(!m); return !m; });
  };

  const timer = shot.panels.some((p) => p.timer);
  const countdown = Math.max(0, 60 - Math.floor(t - 55));

  const hook = project.overlays.find((o) => o.kind === "hook" && t >= o.t0 && t < o.t1);
  const opts = project.overlays.find((o) => o.kind === "options" && t >= o.t0 && t < o.t1);
  const maskChip = t > 25.9 && t < 27.6;
  const fade = t > 89.2 ? clamp((t - 89.2) / 0.8) : t < 0.55 ? 1 - t / 0.55 : 0;
  const wowFlash = Math.max(0, 1 - Math.abs(t - 26.08) / 0.26) * 0.9;
  const beat = t > 26.4 && t < 27.2 ? Math.max(0, 1 - (t - 26.4) / 0.8) * 0.35 : 0;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {/* ── ফ্রেম */}
      <div
        className="relative aspect-[9/16] w-full max-w-[min(92vw,calc(86vh*0.5625))] overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
        style={{ containerType: "size" }}
      >
        <StageFrame project={project} t={t} />

        {/* গ্রেড + ফ্লিকার */}
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(120% 80% at 50% 40%, transparent 45%, #000 130%)" }} />

        {/* উপরের ব্র্যান্ড */}
        <div className="pointer-events-none absolute left-[4cqw] top-[3.4cqw] flex items-center gap-[2cqw]">
          <span className="rounded-[0.8cqw] bg-[#a1121f] px-[1.6cqw] py-[0.4cqw] text-[2.1cqw] font-black tracking-[0.18em] text-white">DOOMSDAY</span>
          <span className="text-[2cqw] font-semibold tracking-[0.22em] text-white/55">EP · 04</span>
        </div>

        {/* টাইমার HUD */}
        {timer && (
          <div className="pointer-events-none absolute right-[4cqw] top-[3cqw] rounded-[1.4cqw] border border-[#ff5a6e]/60 bg-black/70 px-[2.4cqw] py-[1.2cqw] text-right backdrop-blur-sm">
            <div className="text-[1.7cqw] font-bold tracking-[0.2em] text-[#ff8a96]">EARTH-616 · DETONATION</div>
            <div className="font-mono text-[5.4cqw] font-black leading-none text-[#ff5a6e]">00:{String(countdown).padStart(2, "0")}</div>
          </div>
        )}

        {/* হুক ব্যানার */}
        {hook && (
          <div className="pointer-events-none absolute inset-x-0 top-[13cqw] px-[5cqw]">
            <div
              className="rounded-[1.2cqw] border border-[#ffd400]/50 bg-black/65 px-[3cqw] py-[1.8cqw] text-center backdrop-blur-[2px]"
              style={{ transform: `rotate(${Math.sin(t * 9) * 0.5}deg)` }}
            >
              <span style={{ fontSize: "3.5cqw" }} className="font-black leading-tight text-white">
                {hook.text}
              </span>
            </div>
          </div>
        )}

        {/* MASK OFF চিপ */}
        {maskChip && (
          <div className="pointer-events-none absolute inset-x-0 top-[42cqw] flex justify-center">
            <div className="rounded-[0.8cqw] border border-[#7fe8ff]/70 bg-black/75 px-[2.6cqw] py-[1cqw]">
              <span className="font-mono text-[2.6cqw] font-bold tracking-[0.24em] text-[#7fe8ff]">MASK OFF · 00:26</span>
            </div>
          </div>
        )}

        {/* অপশন ওভারলে */}
        {opts && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[26cqw] px-[4.5cqw]">
            <div className="mb-[2cqw] text-center text-[2.4cqw] font-bold tracking-[0.22em] text-white/60">WHAT WOULD YOU DO?</div>
            <div className="mb-[1.8cqw] rounded-[1.2cqw] border border-[#ff5a6e]/60 bg-[#1a0509]/85 px-[2.6cqw] py-[1.8cqw]">
              <div className="text-[3.1cqw] font-black text-[#ff5a6e]">১ — টনিকে নিজ হাতে মারো</div>
              <div className="text-[2.5cqw] font-semibold text-white/85">নিজের পৃথিবীকে বাঁচাও (৮০০ কোটি মানুষ)</div>
            </div>
            <div className="rounded-[1.2cqw] border border-[#ffd400]/50 bg-[#141004]/85 px-[2.6cqw] py-[1.8cqw]">
              <div className="text-[3.1cqw] font-black text-[#ffd400]">২ — টনির কথা মেনে নাও</div>
              <div className="text-[2.5cqw] font-semibold text-white/85">গোটা মাল্টিভার্স বাঁচাতে নিজের পৃথিবীকে শেষ হতে দাও</div>
            </div>
          </div>
        )}

        {/* ক্যাপশন */}
        {line && started && <Caption line={line} />}

        {/* ২৬-এর রিভিল ফ্ল্যাশ */}
        <div className="pointer-events-none absolute inset-0 bg-white" style={{ opacity: wowFlash }} />
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 45% at 50% 42%, #a1121f 0%, transparent 70%)", opacity: beat }} />

        {/* ফেড (লুপের জন্য) */}
        <div className="pointer-events-none absolute inset-0 bg-black transition-none" style={{ opacity: fade }} />

        {/* স্টার্ট গেট */}
        {!started && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3cqw] bg-black/72 px-[7cqw] text-center backdrop-blur-sm">
            <div className="text-[2.2cqw] font-bold tracking-[0.32em] text-[#ff5a6e]">DOOMSDAY · EP 04</div>
            <h2 className="text-[5.6cqw] font-black leading-tight text-white">{title}</h2>
            <p className="text-[2.6cqw] font-medium text-white/65">৯০ সেকেন্ড · বাংলা ভয়েসওভার</p>
            <button
              onClick={play}
              className="mt-[1cqw] rounded-full bg-[#a1121f] px-[7cqw] py-[2.6cqw] text-[3.2cqw] font-black text-white shadow-[0_10px_40px_-8px_#a1121f] transition hover:bg-[#c01a2a] active:scale-95"
            >
              ▶ শুরু করুন
            </button>
            <span className="text-[2cqw] text-white/40">সাউন্ড অন করে দেখুন · হেডফোনে ভালো লাগবে</span>
          </div>
        )}

        {voiceNote && started && (
          <div className="pointer-events-none absolute inset-x-0 top-[24cqw] flex justify-center">
            <span className="rounded-full bg-black/70 px-[2.4cqw] py-[0.8cqw] text-[1.9cqw] text-white/55">
              বাংলা TTS ভয়েস পাওয়া যায়নি — ক্যাপশন + সাউন্ড ডিজাইন চালু
            </span>
          </div>
        )}

        {!playing && started && (
          <button onClick={toggle} className="absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="grid h-[16cqw] w-[16cqw] place-items-center rounded-full border-2 border-white/40 bg-black/50 text-[6cqw] text-white">▶</span>
          </button>
        )}
      </div>

      {/* ── কন্ট্রোল */}
      <div className="w-full max-w-[min(92vw,calc(86vh*0.5625))] rounded-2xl border border-white/10 bg-white/[0.03] p-3">
        <div className="flex items-center gap-3">
          <button onClick={toggle} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#a1121f] text-white transition hover:bg-[#c01a2a]">
            {playing ? "❚❚" : "▶"}
          </button>
          <button onClick={restart} title="আবার শুরু" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 hover:text-white">↺</button>
          <button onClick={toggleMute} title="মিউট" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 hover:text-white">
            {muted ? "🔇" : "🔊"}
          </button>
          <span className="w-24 shrink-0 font-mono text-xs text-white/50">{fmt(t)} / {fmt(TL_DURATION)}</span>
          <input
            type="range" min={0} max={TL_DURATION} step={0.05} value={t}
            onChange={(e) => seek(parseFloat(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#a1121f]"
            style={{ accentColor: "#a1121f" }}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {chapters.map((c) => {
            const ct = warp(c.t);
            const active = t >= ct && t < (chapters[chapters.indexOf(c) + 1] ? warp(chapters[chapters.indexOf(c) + 1].t) : TL_DURATION);
            return (
              <button
                key={c.name}
                onClick={() => seek(c.t)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active ? "border-[#a1121f] bg-[#a1121f]/25 text-white" : "border-white/10 text-white/50 hover:text-white/80"
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
