"use client";
import { useEffect, useRef, useState } from "react";
import { Engine, KINDS, NAMES, emotionPose, type CharSnap, type Emotion, type Kind } from "@/lib/anim";
import { IDLE } from "@/lib/projects";
import Character from "./Character";

const FACES: { e: Emotion; label: string }[] = [
  { e: "normal", label: "স্বাভাবিক" },
  { e: "happy", label: "খুশি" },
  { e: "angry", label: "রাগ" },
  { e: "sad", label: "দুঃখ" },
  { e: "shocked", label: "শক" },
  { e: "thinking", label: "ভাবনা" },
];

const BIO: Record<Kind, string> = {
  kiran: "তরুণ নায়ক। টিল-কমলা স্যুট, কপালে গগলস, কমলা স্কার্ফ।",
  vanta: "মুখোশধারী স্বৈরশাসক। ব্রোঞ্জ মুখোশ, বেগুনি জেম, গাঢ় বেগুনি ক্লোক। মুখোশের নিচে — কালো চোখের আরিয়ান।",
  arian: "আরিয়ান রায় — কিরণের প্রিয় মেন্টর (মূল মহাবিশ্ব)। কালো জ্যাকেট, বুকে সোনালি গিয়ার-আলো।",
  sorin: "ডক্টর সোরিন — রহস্যবিদ। মেরুন রোব, সোনালি সূর্য-চিহ্ন, রুপালি চুলের খোঁপা, গোল চশমা।",
};

function faceSnap(kind: Kind, e: Emotion): CharSnap {
  return {
    kind, pose: emotionPose(e), handL: "relax", handR: "relax", prop: "none", blink: 0, breath: 0, sway: 0, rot: 0,
    maskOn: false, maskHeld: false, liftL: 0, liftR: 0, dx: 0, speaking: false, t: 0,
  };
}

function IdleChar({ kind, snap }: { kind: Kind; snap: CharSnap | undefined }) {
  if (!snap) return <div className="h-[340px]" />;
  return (
    <svg viewBox="-190 -700 380 740" className="h-[340px] w-full">
      <ellipse cx={0} cy={4} rx={120} ry={14} fill="#000" opacity={0.25} />
      <Character snap={snap} />
      <title>{kind}</title>
    </svg>
  );
}

export default function CharacterSheet() {
  const [snaps, setSnaps] = useState<Partial<Record<Kind, CharSnap>>>({});
  const engine = useRef<Engine | null>(null);

  useEffect(() => {
    const eng = new Engine(IDLE);
    engine.current = eng;
    let raf = 0;
    let t = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 41) return;
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      t += dt;
      const s = eng.step(t, dt);
      setSnaps(s.chars);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const sheetKinds: Kind[] = ["kiran", "vanta", "arian", "sorin"];
  void KINDS;
  return (
    <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
      {sheetKinds.map((k) => (
        <section key={k} className="rounded-2xl bg-[#1d1830] p-4 ring-1 ring-white/10">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="text-xl font-black text-white">{NAMES[k]}</h3>
            <span className="text-xs text-white/50">লাইভ idle: শ্বাস · দোল · পলক</span>
          </div>
          <p className="mb-2 text-sm text-white/70">{BIO[k]}</p>
          <div className="grid grid-cols-[1fr_2fr] gap-3">
            <div className="rounded-xl bg-[#bfe3f2]"><IdleChar kind={k} snap={snaps[k]} /></div>
            <div className="grid grid-cols-3 gap-2">
              {FACES.map((f) => {
                const s = faceSnap(k, f.e);
                // masked Vanta keeps the mask on in the sheet's first cell; the rest show the face below it
                if (k === "vanta") s.maskOn = false;
                return (
                  <div key={f.e} className="overflow-hidden rounded-lg bg-[#bfe3f2] text-center">
                    <svg viewBox="-100 -640 200 200" className="w-full"><Character snap={s} /></svg>
                    <div className="bg-black/60 py-0.5 text-[11px] text-white">{f.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
          {k === "vanta" && (
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-black/30 p-2">
              <div className="w-24 overflow-hidden rounded-lg bg-[#bfe3f2]">
                <svg viewBox="-100 -640 200 200" className="w-full"><Character snap={{ ...faceSnap("vanta", "cold"), maskOn: true }} /></svg>
              </div>
              <p className="text-xs text-white/70">মুখোশ-অন ফেস (চোখের স্লিট পলক ফেলে, ২৮ সেকেন্ডে মুখোশ খোলা হয়)।</p>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
