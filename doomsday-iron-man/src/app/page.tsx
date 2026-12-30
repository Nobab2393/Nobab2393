import Stage from "@/components/Stage";
import { ONDHOKARER_IRON_MAN, ONDHOKARER_IRON_MAN_CHAPTERS } from "@/lib/projects";

export default function Page() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center gap-5 px-4 py-6">
      <header className="w-full max-w-[min(92vw,calc(86vh*0.5625))]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black tracking-tight text-white sm:text-xl">
              ডুমসডে: <span className="text-[#ff4d63]">অন্ধকারের আয়রন ম্যান</span>
            </h1>
            <p className="mt-0.5 text-[11px] font-medium tracking-wide text-white/45">
              ৯০ s · 1080×1920 · বাংলা VO + ক্যাপশন · সিমলেস লুপ
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-white/45">
            EP 04
          </span>
        </div>
      </header>

      <Stage
        project={ONDHOKARER_IRON_MAN}
        chapters={ONDHOKARER_IRON_MAN_CHAPTERS}
        title="ডুমসডে: অন্ধকারের আয়রন ম্যান"
      />

      <section className="w-full max-w-3xl rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-sm leading-relaxed text-white/60">
        <h2 className="mb-1.5 text-xs font-bold tracking-[0.24em] text-white/40">SCRIPT MAP</h2>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          <li><b className="text-white/85">০:০০–০:০৫</b> — ভাঙা শিল্ড, জ্বলন্ত reactor: “টনি মরেনি?”</li>
          <li><b className="text-white/85">০:০৫–০:২২</b> — ইনকার্শন, থর/স্ট্রেঞ্জ/মার্ভেল ডাউন</li>
          <li><b className="text-white/85">০:২২–০:৩০</b> — “প্লিজ… থামো!” → MASK OFF (২৬ s)</li>
          <li><b className="text-white/85">০:৩০–০:৫৫</b> — End of Time, কোটি টাইমলাইন</li>
          <li><b className="text-white/85">০:৫৫–১:১৪</b> — ৬০ সেকেন্ডের ঘড়ি, detonator হাতে পিটার</li>
          <li><b className="text-white/85">১:১৪–১:৩০</b> — স্প্লিট-স্ক্রিন দ্বন্দ্ব → reactor zoom → loop</li>
        </ul>
      </section>
    </main>
  );
}
