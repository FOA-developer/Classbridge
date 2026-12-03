import "server-only";
import { z } from "zod";
import { updateMastery, type Mastery, type MasteryStatus } from "@/lib/progress/mastery";
import type { SessionContext } from "@/lib/session";

export const AttemptInputSchema = z.object({
  client_uuid: z.string().uuid(),
  child_id: z.string().uuid(),
  topic_id: z.string().uuid(),
  lesson_id: z.string().uuid().nullable().optional(),
  score: z.number().int().min(0),
  total: z.number().int().min(1).max(50),
  answers: z.array(z.number().int()).max(50).default([]),
  offline: z.boolean().default(false),
  created_at: z.string().datetime().optional(),
});
export type AttemptInput = z.infer<typeof AttemptInputSchema>;

export const EventInputSchema = z.object({
  client_uuid: z.string().uuid(),
  child_id: z.string().uuid(),
  type: z.enum(["lesson_opened", "lesson_completed", "explain_again", "hint", "ask", "downloaded"]),
  topic_id: z.string().uuid().nullable().optional(),
  payload: z.record(z.string(), z.unknown()).default({}),
  created_at: z.string().datetime().optional(),
});
export type EventInput = z.infer<typeof EventInputSchema>;

/**
 * Records quiz attempts idempotently (client_uuid is unique), updates mastery and creates
 * parent notifications for newly inserted attempts. Used by both online play and offline sync.
 * Runs as the signed-in parent, so RLS only allows writes for their own children.
 */
export async function recordAttempts(s: SessionContext, attempts: AttemptInput[]) {
  if (!attempts.length) return { inserted: 0, duplicates: 0, mastery: {} as Record<string, Mastery> };
  const sorted = [...attempts].sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""));

  const { data: inserted, error } = await s.supabase
    .from("quiz_attempts")
    .upsert(
      sorted.map((a) => ({
        client_uuid: a.client_uuid,
        child_id: a.child_id,
        topic_id: a.topic_id,
        lesson_id: a.lesson_id ?? null,
        score: Math.min(a.score, a.total),
        total: a.total,
        answers: a.answers,
        offline: a.offline,
        created_at: a.created_at ?? new Date().toISOString(),
      })),
      { onConflict: "client_uuid", ignoreDuplicates: true },
    )
    .select("client_uuid, child_id, topic_id, score, total, created_at");
  if (error) throw new Error(error.message);

  const fresh = (inserted ?? []).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const result: Record<string, Mastery> = {};
  if (!fresh.length) return { inserted: 0, duplicates: attempts.length, mastery: result };

  const childIds = [...new Set(fresh.map((a) => a.child_id))];
  const topicIds = [...new Set(fresh.map((a) => a.topic_id))];
  const [{ data: existing }, { data: children }, { data: topics }] = await Promise.all([
    s.supabase.from("topic_mastery").select("*").in("child_id", childIds).in("topic_id", topicIds),
    s.supabase.from("children").select("id, display_name").in("id", childIds),
    s.supabase.from("curriculum_topics").select("id, title").in("id", topicIds),
  ]);
  const state = new Map<string, Mastery>(
    (existing ?? []).map((m) => [`${m.child_id}:${m.topic_id}`, { score: Number(m.score), attempts: m.attempts, status: m.status as MasteryStatus }]),
  );
  const childName = new Map((children ?? []).map((c) => [c.id, c.display_name as string]));
  const topicTitle = new Map((topics ?? []).map((t) => [t.id, t.title as string]));

  const notifications: { account_id: string; child_id: string; type: string; title: string; body: string }[] = [];
  for (const a of fresh) {
    const key = `${a.child_id}:${a.topic_id}`;
    const prev = state.get(key) ?? null;
    const next = updateMastery(prev, a.score, a.total);
    state.set(key, next);
    result[a.topic_id] = next;
    const name = childName.get(a.child_id) ?? "Your child";
    const topic = topicTitle.get(a.topic_id) ?? "a topic";
    notifications.push({
      account_id: s.userId,
      child_id: a.child_id,
      type: "quiz_completed",
      title: `${name} completed ${topic}`,
      body: `Scored ${a.score}/${a.total}.`,
    });
    if (next.status !== prev?.status && (next.status === "mastered" || next.status === "needs_practice")) {
      notifications.push({
        account_id: s.userId,
        child_id: a.child_id,
        type: next.status,
        title: next.status === "mastered" ? `${name} has mastered ${topic} 🎉` : `${name} needs more practice on ${topic}`,
        body: next.status === "mastered" ? "Great progress — celebrate it together!" : "Encourage another practice round; the panda will help.",
      });
    }
  }

  const masteryRows = [...state.entries()]
    .filter(([key]) => fresh.some((a) => `${a.child_id}:${a.topic_id}` === key))
    .map(([key, m]) => {
      const [child_id, topic_id] = key.split(":");
      return { child_id, topic_id, score: m.score, attempts: m.attempts, status: m.status, updated_at: new Date().toISOString() };
    });
  await Promise.all([
    s.supabase.from("topic_mastery").upsert(masteryRows, { onConflict: "child_id,topic_id" }),
    s.supabase.from("notifications").insert(notifications),
  ]);
  return { inserted: fresh.length, duplicates: attempts.length - fresh.length, mastery: result };
}

export async function recordEvents(s: SessionContext, events: EventInput[]) {
  if (!events.length) return 0;
  const { data, error } = await s.supabase
    .from("activity_events")
    .upsert(
      events.map((e) => ({ ...e, topic_id: e.topic_id ?? null, created_at: e.created_at ?? new Date().toISOString() })),
      { onConflict: "client_uuid", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}
