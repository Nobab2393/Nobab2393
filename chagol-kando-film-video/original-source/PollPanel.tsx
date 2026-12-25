"use client";
import { useEffect, useState } from "react";

interface Snap {
  votes: Record<string, number>;
  comments: { id: number; name: string; body: string; createdAt: string }[];
}
const OPTIONS: { id: string; label: string; emoji: string }[] = [
  { id: "son", label: "ছেলের গর্ব", emoji: "🕶️" },
  { id: "father", label: "বাবার অস্বীকার", emoji: "👔" },
  { id: "system", label: "সিস্টেম", emoji: "🏛️" },
  { id: "goat", label: "ছাগল (সে নির্দোষ)", emoji: "🐐" },
];

export default function PollPanel() {
  const [snap, setSnap] = useState<Snap | null>(null);
  const [voted, setVoted] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setVoted(localStorage.getItem("chagol_vote"));
    fetch("/api/poll")
      .then((r) => r.json())
      .then(setSnap)
      .catch(() => {});
  }, []);

  const vote = async (choice: string) => {
    if (voted) return;
    const r = await fetch("/api/poll", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "vote", choice }) });
    if (r.ok) {
      setSnap(await r.json());
      setVoted(choice);
      localStorage.setItem("chagol_vote", choice);
    }
  };
  const send = async () => {
    setMsg("");
    const r = await fetch("/api/poll", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "comment", name, body }) });
    const j = await r.json();
    if (!r.ok) {
      setMsg(j.error ?? "সমস্যা হয়েছে");
      return;
    }
    setSnap(j);
    setBody("");
  };
  const total = snap ? Object.values(snap.votes).reduce((a, b) => a + b, 0) : 0;

  return (
    <section className="w-full rounded-2xl border border-purple-400/30 bg-purple-950/60 p-5">
      <h3 className="text-lg font-black text-yellow-300">তোমার মতে দোষ কার বেশি? 👇</h3>
      <p className="mt-1 text-xs text-purple-300">ভিডিওর শেষ প্রশ্ন — ভোট দাও, মন্তব্য করো। (কাউকে দোষী/চোর বলা যাবে না; শুধু অভিযোগ ও তদন্তাধীন কথা।)</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {OPTIONS.map((o) => {
          const n = snap?.votes[o.id] ?? 0;
          const pct = total ? Math.round((n / total) * 100) : 0;
          return (
            <button key={o.id} onClick={() => vote(o.id)} disabled={!!voted} className={`relative overflow-hidden rounded-xl border-2 px-3 py-3 text-left text-sm font-bold transition ${voted === o.id ? "border-yellow-300" : "border-purple-500/40"} ${voted ? "cursor-default" : "hover:border-yellow-300"}`}>
              <span className="absolute inset-y-0 left-0 bg-purple-600/50 transition-all" style={{ width: voted ? `${pct}%` : 0 }} />
              <span className="relative flex items-center justify-between gap-2">
                <span>
                  {o.emoji} {o.label}
                </span>
                {voted && <span className="text-yellow-300">{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 space-y-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="তোমার নাম (ঐচ্ছিক)" className="w-full rounded-lg border border-purple-500/40 bg-purple-900/60 px-3 py-2 text-sm text-white placeholder:text-purple-300" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="কমেন্টে বলো…" rows={2} className="w-full rounded-lg border border-purple-500/40 bg-purple-900/60 px-3 py-2 text-sm text-white placeholder:text-purple-300" />
        <div className="flex items-center justify-between">
          <span className="text-xs text-orange-300">{msg}</span>
          <button onClick={send} className="rounded-full bg-yellow-300 px-5 py-1.5 text-sm font-black text-purple-950 hover:bg-yellow-200">
            পাঠাও
          </button>
        </div>
      </div>
      <ul className="mt-3 max-h-56 space-y-2 overflow-auto pr-1">
        {snap?.comments.map((c) => (
          <li key={c.id} className="rounded-lg bg-purple-900/60 px-3 py-2 text-sm">
            <span className="font-black text-yellow-200">{c.name}</span>
            <p className="text-purple-100">{c.body}</p>
          </li>
        ))}
        {snap && snap.comments.length === 0 && <li className="text-xs text-purple-300">এখনো কেউ কমেন্ট করেনি — প্রথম হও!</li>}
      </ul>
    </section>
  );
}
