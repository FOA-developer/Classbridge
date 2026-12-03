import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { AttemptInputSchema, EventInputSchema, recordAttempts, recordEvents } from "@/lib/data/record";

const BodySchema = z.object({
  attempts: z.array(AttemptInputSchema).max(200).default([]),
  events: z.array(EventInputSchema).max(500).default([]),
});

/** Receives quiz attempts and activity events (online play and offline outbox). Idempotent by client_uuid. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.account?.role !== "parent") return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid", issues: parsed.error.issues.slice(0, 5) }, { status: 400 });

  // Only this parent's children (RLS enforces it too; this gives a clean error).
  const { data: kids } = await s.supabase.from("children").select("id").eq("parent_id", s.userId);
  const mine = new Set((kids ?? []).map((k) => k.id));
  const attempts = parsed.data.attempts.filter((a) => mine.has(a.child_id));
  const events = parsed.data.events.filter((e) => mine.has(e.child_id));

  try {
    const [result, eventsInserted] = await Promise.all([recordAttempts(s, attempts), recordEvents(s, events)]);
    return NextResponse.json({ ...result, eventsInserted, rejected: parsed.data.attempts.length - attempts.length });
  } catch (err) {
    console.error("[sync]", err);
    return NextResponse.json({ error: "sync_failed" }, { status: 500 });
  }
}
