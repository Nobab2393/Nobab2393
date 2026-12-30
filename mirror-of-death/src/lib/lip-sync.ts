import type { ExpressionState, VisemeCode } from "./schema";

export interface VisemeSample {
  viseme: VisemeCode;
  jawOpen: number; // 0..1
  isSpeaking: boolean;
  activeWord: string;
}

const CLOSED_CHARS = new Set([
  "ম", "ব", "প", "ভ", "ফ", "m", "b", "p", "M", "B", "P",
]);
const AA_CHARS = new Set([
  "আ", "অ", "া", "a", "A", "য়", "হ",
]);
const OO_CHARS = new Set([
  "উ", "ঊ", "ও", "ৌ", "ু", "ূ", "ো", "o", "u", "O", "U",
]);
const EE_CHARS = new Set([
  "ই", "ঈ", "এ", "ঐ", "ি", "ী", "ে", "ৈ", "e", "i", "E", "I", "য", "স", "শ",
]);
const PAUSE_CHARS = new Set([",", ".", "!", "?", "।", "—", "-", "…", ":"]);

function charToViseme(ch: string): VisemeCode {
  if (PAUSE_CHARS.has(ch) || ch === " ") return "REST";
  if (CLOSED_CHARS.has(ch)) return "CLOSED";
  if (AA_CHARS.has(ch)) return "AA";
  if (OO_CHARS.has(ch)) return "OO";
  if (EE_CHARS.has(ch)) return "EE";
  return "SMALL";
}

export function sampleLipSync(
  text: string | undefined,
  beatStartSec: number,
  beatEndSec: number,
  currentSec: number,
  expression: ExpressionState,
  isMutedSilence = false
): VisemeSample {
  if (!text || !text.trim() || isMutedSilence) {
    return { viseme: "REST", jawOpen: 0, isSpeaking: false, activeWord: "" };
  }

  const dur = Math.max(0.2, beatEndSec - beatStartSec);
  // Leave a tiny natural breath gap at the end of a sentence (last 8%)
  const speakEnd = beatStartSec + dur * 0.92;
  if (currentSec < beatStartSec || currentSec > speakEnd) {
    return { viseme: "REST", jawOpen: 0, isSpeaking: false, activeWord: "" };
  }

  const progress = Math.max(
    0,
    Math.min(0.999, (currentSec - beatStartSec) / (speakEnd - beatStartSec))
  );

  // Clean characters while tracking words
  const words = text.split(/\s+/).filter(Boolean);
  const wordIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
  const activeWord = words[wordIdx] || "";

  const chars = Array.from(text.replace(/["'“”‘’]/g, ""));
  if (chars.length === 0) {
    return { viseme: "REST", jawOpen: 0, isSpeaking: false, activeWord: "" };
  }

  // Quantize to ~12 syllables/sec for crisp 24fps cartoon lip sync (never jittery)
  const frameStep = Math.floor(currentSec * 12);
  const charIdx = Math.min(chars.length - 1, Math.floor(progress * chars.length));
  const ch = chars[charIdx];

  if (ch === " " || PAUSE_CHARS.has(ch)) {
    return { viseme: "REST", jawOpen: 0.04, isSpeaking: false, activeWord };
  }

  let viseme = charToViseme(ch);
  // Alternate open/closed cleanly on consonants to ensure clear syllable articulation
  if (viseme === "SMALL" && frameStep % 3 === 0) {
    viseme = "AA";
  }

  const baseJaw =
    viseme === "AA"
      ? 0.85
      : viseme === "OO"
        ? 0.6
        : viseme === "EE"
          ? 0.42
          : viseme === "SMALL"
            ? 0.32
            : 0;

  const emotionBoost = expression === "shocked" || expression === "angry" ? 0.15 : 0;

  return {
    viseme,
    jawOpen: Math.min(1, baseJaw + emotionBoost),
    isSpeaking: true,
    activeWord,
  };
}
