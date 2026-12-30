import { eq } from "drizzle-orm";
import { db } from "@/db";
import { episodes } from "@/db/schema";
import { CUES, DURATION } from "./episode";

export const SLUG = "fake-emotional-apology-2026";

export interface EpisodeRow {
  slug: string;
  title: string;
  language: string;
  durationSec: number;
  format: string;
  script: { logline: string; beats: { label: string; range: string; note: string }[]; cues: typeof CUES };
}

const SEED = {
  slug: SLUG,
  title: "২০২৬-এর সেরা মাফ চাওয়া! — Emotional Bait & Switch",
  language: "bn",
  durationSec: DURATION,
  script: {
    logline: "A guilt-ridden, teary year-end apology… until the record scratches and the savage twist drops.",
    beats: [
      { label: "The Fake Emotional Hook", range: "00:00–00:07", note: "Wide establishing: rainy night, door opens, sad walk-in, sad piano, soft voice." },
      { label: "The Buildup", range: "00:08–00:21", note: "Hand on chest, long sigh, glassy eyes, tear, trembling lip, slow push-in." },
      { label: "The Viral Twist", range: "00:21–00:32", note: "Music cuts, lightning, cat bolts, popcorn flies, shades drop, Phonk drops, BEEP." },
      { label: "Savage Ending", range: "00:32–00:40", note: "Coffee sip, finger point, midnight fireworks, friend sprints out, tag text." },
    ],
    cues: CUES,
  },
};

export async function getEpisode(): Promise<EpisodeRow> {
  try {
    let rows = await db.select().from(episodes).where(eq(episodes.slug, SLUG)).limit(1);
    if (!rows[0]) {
      await db.insert(episodes).values(SEED).onConflictDoNothing();
      rows = await db.select().from(episodes).where(eq(episodes.slug, SLUG)).limit(1);
    }
    if (rows[0]) return rows[0] as unknown as EpisodeRow;
  } catch {
    /* DB unavailable: fall back to the built-in script */
  }
  return { ...SEED, format: "2160x3840 · 9:16 · 60fps" } as unknown as EpisodeRow;
}
