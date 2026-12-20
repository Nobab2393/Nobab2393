"use client";
import { useState } from "react";
import Stage from "@/components/Stage";
import CharacterSheet from "@/components/CharacterSheet";
import { CHAPTERS, FILM, TEST } from "@/lib/projects";

const TABS = [
  { id: "sheet", label: "ধাপ ১ · ক্যারেক্টার শিট" },
  { id: "test", label: "ধাপ ২ · ৮ সেকেন্ডের অভিনয় টেস্ট" },
  { id: "film", label: "ধাপ ৩ · ৯০ সেকেন্ডের ফিল্ম" },
] as const;

export default function Home() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("sheet");
  return (
    <main className="min-h-screen bg-[#120e20] px-4 py-6 text-white" style={{ fontFamily: "'Noto Sans Bengali','Hind Siliguri','Nirmala UI',system-ui,sans-serif" }}>
      <header className="mx-auto mb-5 max-w-4xl text-center">
        <p className="text-xs tracking-widest text-yellow-300">2D CEL-SHADED · লাইভ অ্যানিমেশন স্টুডিও</p>
        <h1 className="mt-1 text-3xl font-black md:text-4xl">মুখোশের পেছনের শাসক</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-white/65">
          ৯:১৬ · ২৪ fps · পলক + শ্বাস + বাংলা লিপ-সিংক + গল্পের সাথে মিলিয়ে অঙ্গভঙ্গি। সব ক্যারেক্টার মৌলিক (original) ডিজাইন।
        </p>
        <nav className="mt-4 flex flex-wrap justify-center gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition ${tab === t.id ? "bg-yellow-400 text-black" : "bg-white/10 text-white hover:bg-white/20"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {tab === "sheet" && <CharacterSheet />}
      {tab === "test" && (
        <div>
          <p className="mx-auto mb-3 max-w-xl text-center text-sm text-white/70">
            একজন ক্যারেক্টার (কিরণ): idle শ্বাস + পলক → শক-লাইন শোনে → মুখ + মাথা + একটি gesture-এ প্রতিক্রিয়া → লিপ-সিংক সহ এক লাইন বলে। অনুমোদন দিলে ফুল ফিল্ম দেখুন।
          </p>
          <Stage key="test" project={TEST} title="অভিনয় টেস্ট" />
        </div>
      )}
      {tab === "film" && (
        <div>
          <p className="mx-auto mb-3 max-w-xl text-center text-sm text-white/70">
            পুরো ৯০ সেকেন্ড, সিমলেস লুপ (শেষ লাইন → প্রথম লাইন)। চ্যাপ্টার বাটনে ক্লিক করে যেকোনো দৃশ্যে যান।
          </p>
          <Stage key="film" project={FILM} chapters={CHAPTERS} title="ডুমসডে-স্টাইল ফ্যান-স্টোরি · ৯০s" />
        </div>
      )}
    </main>
  );
}
