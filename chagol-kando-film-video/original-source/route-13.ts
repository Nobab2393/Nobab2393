import { db } from "@/db";
import { pollComments, pollVotes } from "@/db/schema";
import { desc, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const CHOICES = ["son", "father", "system", "goat"] as const;
// satire safety: the audience may argue, but not brand real people with criminal labels
const BLOCKED = /(চোর|দুর্নীতিবাজ|ঘুষখোর|অপরাধী|দোষী সাব্যস্ত)/;

async function snapshot() {
  const counts = await db
    .select({ choice: pollVotes.choice, n: sql<number>`count(*)::int` })
    .from(pollVotes)
    .groupBy(pollVotes.choice);
  const comments = await db.select().from(pollComments).orderBy(desc(pollComments.id)).limit(20);
  const votes: Record<string, number> = { son: 0, father: 0, system: 0, goat: 0 };
  for (const c of counts) votes[c.choice] = c.n;
  return { votes, comments };
}

export async function GET() {
  try {
    return Response.json(await snapshot());
  } catch {
    return Response.json({ votes: { son: 0, father: 0, system: 0, goat: 0 }, comments: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as { type?: string; choice?: string; name?: string; body?: string };
    if (b.type === "vote") {
      if (!b.choice || !(CHOICES as readonly string[]).includes(b.choice)) return Response.json({ error: "invalid choice" }, { status: 400 });
      await db.insert(pollVotes).values({ choice: b.choice });
    } else if (b.type === "comment") {
      const name = (b.name ?? "").trim().slice(0, 40) || "দর্শক";
      const body = (b.body ?? "").trim().slice(0, 280);
      if (body.length < 2) return Response.json({ error: "খালি মন্তব্য" }, { status: 400 });
      if (BLOCKED.test(body) || BLOCKED.test(name)) return Response.json({ error: "কাউকে দোষী/চোর বলা যাবে না — 'অভিযোগ', 'তদন্তাধীন' শব্দ ব্যবহার করুন।" }, { status: 422 });
      await db.insert(pollComments).values({ name, body });
    } else {
      return Response.json({ error: "bad request" }, { status: 400 });
    }
    return Response.json(await snapshot());
  } catch {
    return Response.json({ error: "server error" }, { status: 500 });
  }
}
