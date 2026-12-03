import type { MasteryStatus } from "./mastery";

export type TopicForRec = { id: string; subject_id: string; sort: number; locked: boolean };
export type MasteryRow = { topic_id: string; status: MasteryStatus; updated_at?: string };

/**
 * Deterministic, explainable recommendations.
 * - adaptive (Premium): needs-practice topics first, then topics in progress, then the next new topic.
 * - basic: simply the next not-yet-mastered topic in curriculum order.
 */
export function recommendNext(
  topics: TopicForRec[],
  mastery: MasteryRow[],
  adaptive: boolean,
  limit = 3,
): { topicId: string; reason: "needs_practice" | "continue" | "next" }[] {
  const byTopic = new Map(mastery.map((m) => [m.topic_id, m.status]));
  const ordered = [...topics].filter((t) => !t.locked).sort((a, b) => a.sort - b.sort);
  const out: { topicId: string; reason: "needs_practice" | "continue" | "next" }[] = [];
  const push = (id: string, reason: "needs_practice" | "continue" | "next") => {
    if (out.length < limit && !out.some((o) => o.topicId === id)) out.push({ topicId: id, reason });
  };

  if (adaptive) {
    ordered.filter((t) => byTopic.get(t.id) === "needs_practice").forEach((t) => push(t.id, "needs_practice"));
    ordered.filter((t) => byTopic.get(t.id) === "learning").forEach((t) => push(t.id, "continue"));
  }
  ordered
    .filter((t) => (byTopic.get(t.id) ?? "new") !== "mastered")
    .forEach((t) => {
      const s = byTopic.get(t.id) ?? "new";
      push(t.id, s === "needs_practice" ? "needs_practice" : s === "learning" ? "continue" : "next");
    });
  return out;
}
