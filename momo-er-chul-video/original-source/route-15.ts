import { NextResponse } from "next/server";
import { db } from "@/db";
import { renders } from "@/db/schema";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(renders).orderBy(desc(renders.createdAt)).limit(10);
    return NextResponse.json({ renders: rows });
  } catch (e) {
    return NextResponse.json({ renders: [], error: String(e) });
  }
}

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as { episodeSlug?: string; width?: number; height?: number; fps?: number; voice?: string };
    const [row] = await db
      .insert(renders)
      .values({ episodeSlug: b.episodeSlug ?? "momo-er-chul", width: b.width ?? 2160, height: b.height ?? 3840, fps: b.fps ?? 60, voice: b.voice ?? "synth" })
      .returning();
    return NextResponse.json({ render: row });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
