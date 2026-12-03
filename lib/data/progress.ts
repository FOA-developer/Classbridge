import "server-only";
import type { SessionContext } from "@/lib/session";
import type { MasteryStatus } from "@/lib/progress/mastery";

type Supa = SessionContext["supabase"];

export type ChildProgress = {
  childId: string;
  attempts: { topic_id: string; topic: string; subject_id: string; score: number; total: number; created_at: string; offline: boolean }[];
  mastery: { topic_id: string; topic: string; subject_id: string; status: MasteryStatus; score: number; attempts: number; updated_at: string }[];
  lastActive: string | null;
  quizzesThisWeek: number;
  averagePct: number | null;
  masteredCount: number;
  needsPractice: { topic_id: string; topic: string }[];
  subjectsStudied: string[];
};

/** Progress summaries for one or more children. Works for parents and linked teachers (RLS decides what's visible). */
export async function getProgress(supabase: Supa, childIds: string[], days = 60): Promise<Map<string, ChildProgress>> {
  const out = new Map<string, ChildProgress>();
  if (!childIds.length) return out;
  const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
  const [{ data: attempts }, { data: mastery }, { data: events }] = await Promise.all([
    supabase
      .from("quiz_attempts")
      .select("child_id, topic_id, score, total, created_at, offline, curriculum_topics(title, subject_id)")
      .in("child_id", childIds)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("topic_mastery").select("child_id, topic_id, status, score, attempts, updated_at, curriculum_topics(title, subject_id)").in("child_id", childIds),
    supabase.from("activity_events").select("child_id, created_at").in("child_id", childIds).order("created_at", { ascending: false }).limit(200),
  ]);

  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  for (const id of childIds) {
    type Joined = { curriculum_topics: { title: string; subject_id: string } | null };
    const a = ((attempts ?? []) as unknown as (Joined & { child_id: string; topic_id: string; score: number; total: number; created_at: string; offline: boolean })[])
      .filter((x) => x.child_id === id)
      .map((x) => ({ topic_id: x.topic_id, topic: x.curriculum_topics?.title ?? "Topic", subject_id: x.curriculum_topics?.subject_id ?? "", score: x.score, total: x.total, created_at: x.created_at, offline: x.offline }));
    const m = ((mastery ?? []) as unknown as (Joined & { child_id: string; topic_id: string; status: MasteryStatus; score: number; attempts: number; updated_at: string })[])
      .filter((x) => x.child_id === id)
      .map((x) => ({ topic_id: x.topic_id, topic: x.curriculum_topics?.title ?? "Topic", subject_id: x.curriculum_topics?.subject_id ?? "", status: x.status, score: Number(x.score), attempts: x.attempts, updated_at: x.updated_at }));
    const lastEvent = (events ?? []).find((e) => e.child_id === id)?.created_at ?? null;
    const lastAttempt = a[0]?.created_at ?? null;
    const lastActive = [lastEvent, lastAttempt].filter(Boolean).sort().reverse()[0] ?? null;
    const totals = a.reduce((acc, x) => ({ s: acc.s + x.score, t: acc.t + x.total }), { s: 0, t: 0 });
    out.set(id, {
      childId: id,
      attempts: a,
      mastery: m,
      lastActive,
      quizzesThisWeek: a.filter((x) => new Date(x.created_at).getTime() >= weekAgo).length,
      averagePct: totals.t ? Math.round((totals.s / totals.t) * 100) : null,
      masteredCount: m.filter((x) => x.status === "mastered").length,
      needsPractice: m.filter((x) => x.status === "needs_practice").map((x) => ({ topic_id: x.topic_id, topic: x.topic })),
      subjectsStudied: [...new Set(m.map((x) => x.subject_id))],
    });
  }
  return out;
}

export function relativeTime(iso: string | null): string {
  if (!iso) return "Not yet";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}
