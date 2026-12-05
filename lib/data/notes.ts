import "server-only";
import type { SessionContext } from "@/lib/session";
import { signMaterials, type Material } from "@/lib/data/curricula";

type Supa = SessionContext["supabase"];

export type TeacherNote = {
  id: string;
  teacher_id: string;
  topic_id: string;
  lesson_text: string | null;
  hidden: boolean;
  updated_at: string;
};

/**
 * Teachers whose notes a child sees: teachers of classes the child joined (join code) + teachers the child follows.
 * (Decision 2026-12-05: "class + followed teachers".)
 */
export async function childTeacherIds(supabase: Supa, childId: string): Promise<{ classTeachers: string[]; followed: string[]; all: string[] }> {
  const [{ data: members }, { data: follows }] = await Promise.all([
    supabase.from("class_members").select("classes(teacher_id)").eq("child_id", childId),
    supabase.from("child_teacher_follows").select("teacher_id").eq("child_id", childId),
  ]);
  const classTeachers = ((members ?? []) as unknown as { classes: { teacher_id: string } | null }[])
    .map((m) => m.classes?.teacher_id)
    .filter((x): x is string => Boolean(x));
  const followed = (follows ?? []).map((f) => f.teacher_id as string);
  return { classTeachers, followed, all: [...new Set([...classTeachers, ...followed])] };
}

/** Number of visible notes per topic, for the topic list / lesson path. */
export async function noteCounts(supabase: Supa, topicIds: string[], teacherIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!topicIds.length || !teacherIds.length) return out;
  const { data } = await supabase.from("topic_notes").select("topic_id").in("topic_id", topicIds).in("teacher_id", teacherIds).eq("hidden", false);
  for (const r of data ?? []) out.set(r.topic_id as string, (out.get(r.topic_id as string) ?? 0) + 1);
  return out;
}

/** Notes (with teacher name and signed file links) for one topic, from the given teachers. */
export async function notesForTopic(supabase: Supa, topicId: string, teacherIds: string[]) {
  if (!teacherIds.length) return [];
  const { data: notes } = await supabase.from("topic_notes").select("*").eq("topic_id", topicId).in("teacher_id", teacherIds).eq("hidden", false);
  const list = (notes ?? []) as TeacherNote[];
  if (!list.length) return [];
  const [{ data: teachers }, { data: files }] = await Promise.all([
    supabase.rpc("teacher_directory", { q: null, p_id: null }),
    supabase.from("materials").select("*").in("note_id", list.map((n) => n.id)).eq("hidden", false).order("created_at"),
  ]);
  const name = new Map(((teachers ?? []) as { id: string; display_name: string; school_name: string | null }[]).map((t) => [t.id, t]));
  const signed = await signMaterials(((files ?? []) as (Material & { note_id: string })[]));
  return list.map((n) => ({
    ...n,
    teacher: name.get(n.teacher_id) ?? { id: n.teacher_id, display_name: "Teacher", school_name: null },
    files: signed.filter((f) => (f as { note_id?: string }).note_id === n.id),
  }));
}
