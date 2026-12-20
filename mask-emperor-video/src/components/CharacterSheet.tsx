import { getVisual } from '../engine/acting';
import type { CastMember, CharKey, Emo, MouthDriver } from '../engine/types';
import { CharacterFigure } from './Character';

const noDrive: MouthDriver = () => null;

const CAST: { key: CharKey; name: string; role: string; masked?: boolean; extras?: CastMember['extras'] }[] = [
  { key: 'tyrant', name: 'সম্রাট ভ্যারক', role: 'মুখোশধারী অত্যাচারী • আর্থ-মিরর-এর আরিন ভস', masked: true },
  { key: 'tyrant', name: 'ভ্যারক (মুখোশ ছাড়া)', role: 'কালো চোখ, গালে কাটা দাগ' },
  { key: 'mentor', name: 'প্রফেসর আরিন ভস', role: 'আর্থ-প্রাইমের হিরো মেন্টর' },
  { key: 'kai', name: 'কাই', role: 'তরুণ নায়ক • গগলস ও গ্যাজেট-গ্লাভ', extras: { bruise: true } },
  { key: 'orren', name: 'জাদুকর ওরেন', role: 'টাইমলাইনের পাহারাদার' },
  { key: 'arin', name: 'আরিন (ফ্ল্যাশব্যাক)', role: 'শোকে পাগল হওয়ার আগের আরিন' },
  { key: 'nia', name: 'নিয়া', role: 'আরিনের ছোট্ট মেয়ে' },
  { key: 'kaiTeen', name: 'কিশোর কাই', role: 'ফ্ল্যাশব্যাকের কাই' },
];

const FACES: { emo: Emo; label: string }[] = [
  { emo: 'normal', label: 'স্বাভাবিক' },
  { emo: 'happy', label: 'খুশি' },
  { emo: 'angry', label: 'রাগী' },
  { emo: 'sad', label: 'দুঃখী' },
  { emo: 'shocked', label: 'শকড' },
  { emo: 'thinking', label: 'ভাবছে' },
];

function member(key: CharKey, emo: Emo, extras?: CastMember['extras'], i = 0): CastMember {
  return { key, x: 100 + i * 37, y: 0, s: 1, cue: { emo: [[0, emo]] }, extras };
}

export function CharacterSheet({ t }: { t: number }) {
  return (
    <div className="space-y-6">
      {CAST.map((c, ci) => {
        const extras = { ...(c.extras ?? {}), ...(c.masked ? { mask: 'on' as const } : {}) };
        const faces = c.masked ? FACES.slice(0, 1) : FACES;
        const main = member(c.key, 'normal', extras, ci);
        const mv = getVisual(main, t, [], noDrive);
        return (
          <div key={ci} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex flex-col gap-4 md:flex-row">
              <div className="w-full shrink-0 md:w-56">
                <svg viewBox="-300 -440 600 760" className="w-full rounded-xl" style={{ background: 'linear-gradient(#3a2a55,#241a38)' }}>
                  <CharacterFigure v={mv} x={0} y={0} s={1} />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-amber-300">{c.name}</h3>
                <p className="mb-3 text-sm text-white/60">{c.role}</p>
                {c.masked ? (
                  <p className="text-sm text-white/70">মুখোশ-মোডে মুখ স্থির ধাতব প্লেট; চোখের গ্লো-স্লিট ব্লিংক করে। মুখোশ খুললে নিচের কার্ডের মুখ।</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {faces.map((f, fi) => {
                      const v = getVisual(member(c.key, f.emo, c.extras, ci + fi), t, [], noDrive);
                      return (
                        <div key={f.emo} className="text-center">
                          <svg viewBox="-190 -400 380 430" className="w-full rounded-lg" style={{ background: '#2b2142' }}>
                            <CharacterFigure v={v} x={0} y={0} s={1} />
                          </svg>
                          <div className="mt-1 text-xs text-white/70">{f.label}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
