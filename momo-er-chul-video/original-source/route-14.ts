import { NextResponse } from "next/server";
import { db } from "@/db";
import { episodes } from "@/db/schema";
import { buildMomoStory } from "@/engine/story";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    let rows = await db.select().from(episodes);
    if (rows.length === 0) {
      const story = buildMomoStory();
      await db
        .insert(episodes)
        .values({
          slug: "momo-er-chul",
          title: "মোমোর চুল — ২ডি সেল-শেডেড অ্যানিমেশন",
          language: "bn",
          durationSec: story.duration,
          width: 2160,
          height: 3840,
          fps: 60,
          lines: story.lines.map((l) => ({ t0: l.t0, t1: l.t1, speaker: l.speaker, sub: l.sub, narr: !!l.narr })),
        })
        .onConflictDoNothing();
      rows = await db.select().from(episodes);
    }
    return NextResponse.json({ episodes: rows });
  } catch (e) {
    return NextResponse.json({ episodes: [], error: String(e) }, { status: 200 });
  }
}
