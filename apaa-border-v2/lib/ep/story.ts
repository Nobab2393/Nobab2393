import { buildLip } from "./lipsync";
import type { Episode, Line } from "./episode";

/** Turns any pasted story/script into a first-draft episode: host talking head with timed lines, emotions, glasses beat and close-up finish. */
export function storyToEpisode(title: string, story: string): Episode {
  const sentences = story
    .split(/(?<=[।!?\u0964])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  let t = 1.0;
  const lines: Line[] = sentences.map((s, i) => {
    const lip = buildLip(s);
    const dur = Math.max(1.4, (lip.total * 0.095) / 1.1);
    const emo = /[!]$/.test(s) ? "excited" : /[?]$/.test(s) ? "confused" : i % 3 === 2 ? "sarcastic" : "deadpan";
    const words = s.replace(/[^\u0980-\u09FFa-zA-Z0-9\s]/g, "").split(/\s+/).filter((w) => w.length > 3);
    const keys = [...words].sort((a, b) => b.length - a.length).slice(0, 2);
    const line: Line = {
      id: "L" + (i + 1),
      speaker: "host",
      text: s,
      start: Math.round(t * 10) / 10,
      end: Math.round((t + dur) * 10) / 10,
      emotion: emo,
      intensity: /[!]$/.test(s) ? 7 : 5,
      gesture: s.length > 38 ? "explain" : i % 4 === 1 ? "shrug" : "rest",
      keys,
    };
    t += dur + 0.35;
    return line;
  });
  const total = Math.max(8, Math.ceil(t + 4.5));
  const split = Math.max(4, Math.floor(total * 0.65));
  return {
    slug: "story",
    title,
    language: "bn",
    width: 2160,
    height: 3840,
    fps: 60,
    duration: total,
    endCard: title,
    endCardKeys: [],
    lines,
    shots: [
      { start: 0, end: split, scene: "studio" },
      { start: split, end: total, scene: "closeup" },
    ],
    cues: [],
    faces: [
      { t: 0, emo: "deadpan", k: 5, glY: -4, tr: 0.01 },
      { t: 0.7, emo: "sly", k: 6, glY: 34, tr: 0.3 },
    ],
    events: [],
  };
}
