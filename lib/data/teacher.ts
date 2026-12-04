import "server-only";
import type { SessionContext } from "@/lib/session";
import { getProgress, type ChildProgress } from "@/lib/data/progress";

export type ClassDetail = {
  id: string;
  name: string;
  join_code: string;
  country_code: string;
  subject_id: string;
  level_id: string;
  levelName: string;
  subjectName: string;
  subjectIcon: string;
  countryName: string;
  curriculumName: string;
};

export type Learner = { id: string; display_name: string; joined_at: string; progress: ChildProgress };

/** Loads a class owned by this teacher, its learners (only those linked by their parents) and their progress. */
export async function getClassForTeacher(s: SessionContext, classId: string) {
  const { data } = await s.supabase
    .from("classes")
    .select("*, levels(name), subjects(name, icon), countries(name, curriculum_name)")
    .eq("id", classId)
    .eq("teacher_id", s.userId)
    .maybeSingle();
  if (!data) return null;
  const c = data as unknown as ClassDetail & {
    levels: { name: string };
    subjects: { name: string; icon: string };
    countries: { name: string; curriculum_name: string };
  };
  const cls: ClassDetail = {
    id: c.id,
    name: c.name,
    join_code: c.join_code,
    country_code: c.country_code,
    subject_id: c.subject_id,
    level_id: c.level_id,
    levelName: c.levels.name,
    subjectName: c.subjects.name,
    subjectIcon: c.subjects.icon,
    countryName: c.countries.name,
    curriculumName: c.countries.curriculum_name,
  };

  const [{ data: members }, { data: topics }] = await Promise.all([
    s.supabase.from("class_members").select("child_id, joined_at, children(id, display_name)").eq("class_id", classId),
    s.supabase
      .from("curriculum_topics")
      .select("id, title, term, sort, source, class_id, review_status, objectives")
      .eq("level_id", cls.level_id)
      .eq("subject_id", cls.subject_id)
      .or(`and(class_id.is.null,curriculum_id.is.null),class_id.eq.${classId}`)
      .order("sort"),
  ]);
  const rows = (members ?? []) as unknown as { child_id: string; joined_at: string; children: { id: string; display_name: string } | null }[];
  const ids = rows.map((r) => r.child_id);
  const progress = await getProgress(s.supabase, ids, 90);

  const topicList = (topics ?? []) as { id: string; title: string; term: number; sort: number; source: string; class_id: string | null; review_status: string; objectives: string[] }[];
  const topicIds = topicList.map((tp) => tp.id);
  const { data: lessons } = topicIds.length
    ? await s.supabase.from("lessons").select("topic_id, language_code").in("topic_id", topicIds)
    : { data: [] as { topic_id: string; language_code: string }[] };
  const lessonLangs = new Map<string, string[]>();
  for (const l of lessons ?? []) lessonLangs.set(l.topic_id, [...(lessonLangs.get(l.topic_id) ?? []), l.language_code]);

  const learners: Learner[] = rows
    .filter((r) => r.children)
    .map((r) => ({ id: r.child_id, display_name: r.children!.display_name, joined_at: r.joined_at, progress: progress.get(r.child_id)! }))
    .sort((a, b) => a.display_name.localeCompare(b.display_name));

  // Only progress on this class's subject counts in class views.
  for (const l of learners) {
    const p = l.progress;
    const inSubject = new Set(topicIds);
    p.mastery = p.mastery.filter((m) => inSubject.has(m.topic_id));
    p.attempts = p.attempts.filter((a) => inSubject.has(a.topic_id));
    p.needsPractice = p.mastery.filter((m) => m.status === "needs_practice").map((m) => ({ topic_id: m.topic_id, topic: m.topic }));
    p.masteredCount = p.mastery.filter((m) => m.status === "mastered").length;
    const tot = p.attempts.reduce((acc, a) => ({ s: acc.s + a.score, t: acc.t + a.total }), { s: 0, t: 0 });
    p.averagePct = tot.t ? Math.round((tot.s / tot.t) * 100) : null;
  }

  return { cls, learners, topics: topicList.map((tp) => ({ ...tp, lessonLanguages: lessonLangs.get(tp.id) ?? [] })) };
}
