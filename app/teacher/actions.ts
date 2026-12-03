"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireTeacher } from "@/lib/session";
import { generateJoinCode } from "@/lib/join-code";
import { parseCurriculum, parseCurriculumFallback, type ParsedTopic } from "@/lib/ai/services";
import { hasAI } from "@/lib/env";

export type ClassFormState = { error?: string } | undefined;

const ClassSchema = z.object({
  name: z.string().trim().min(2, "Give the class a name").max(60),
  country_code: z.enum(["NG", "TZ", "RW", "SZ", "SO"]),
  level_id: z.string().min(2),
  subject_id: z.enum(["math", "english"]),
});

export async function createClassAction(_: ClassFormState, form: FormData): Promise<ClassFormState> {
  const s = await requireTeacher();
  const parsed = ClassSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { data: level } = await s.supabase.from("levels").select("country_code").eq("id", parsed.data.level_id).maybeSingle();
  if (level?.country_code !== parsed.data.country_code) return { error: "Choose a class level for the selected country." };

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await s.supabase
      .from("classes")
      .insert({ ...parsed.data, teacher_id: s.userId, join_code: generateJoinCode() })
      .select("id")
      .single();
    if (!error) redirect(`/teacher/class/${data.id}`);
    if (!error.message.includes("join_code")) return { error: error.message };
  }
  return { error: "Couldn't create a unique class code. Please try again." };
}

export type ParseState = { error?: string; topics?: ParsedTopic[]; usedAI?: boolean } | undefined;

export async function parseCurriculumAction(_: ParseState, form: FormData): Promise<ParseState> {
  const s = await requireTeacher();
  const classId = String(form.get("class_id"));
  const text = String(form.get("curriculum") ?? "").trim();
  if (text.length < 5) return { error: "Paste your topics or scheme of work first." };
  const { data: cls } = await s.supabase
    .from("classes")
    .select("id, subjects(name), levels(name), countries(name)")
    .eq("id", classId)
    .eq("teacher_id", s.userId)
    .maybeSingle();
  if (!cls) return { error: "Class not found." };
  const c = cls as unknown as { subjects: { name: string }; levels: { name: string }; countries: { name: string } };

  if (hasAI()) {
    try {
      const topics = await parseCurriculum({ text, subjectName: c.subjects.name, levelName: c.levels.name, countryName: c.countries.name });
      if (topics.length) return { topics, usedAI: true };
    } catch (e) {
      console.warn("[parseCurriculum] falling back:", e instanceof Error ? e.message : e);
    }
  }
  const topics = parseCurriculumFallback(text);
  if (!topics.length) return { error: "We couldn't find any topics. Put one topic per line." };
  return { topics, usedAI: false };
}

const TopicsSchema = z.array(
  z.object({ title: z.string().trim().min(1).max(140), term: z.number().int().min(1).max(3), objectives: z.array(z.string().max(300)).max(10) }),
);

export async function saveTopicsAction(classId: string, topics: ParsedTopic[]) {
  const s = await requireTeacher();
  const parsed = TopicsSchema.safeParse(topics);
  if (!parsed.success) return { error: "Some topics are invalid." };
  const { data: cls } = await s.supabase.from("classes").select("id, country_code, subject_id, level_id").eq("id", classId).eq("teacher_id", s.userId).maybeSingle();
  if (!cls) return { error: "Class not found." };
  const { count } = await s.supabase.from("curriculum_topics").select("id", { count: "exact", head: true }).eq("class_id", classId);
  const { error } = await s.supabase.from("curriculum_topics").insert(
    parsed.data.map((tp, i) => ({
      country_code: cls.country_code,
      subject_id: cls.subject_id,
      level_id: cls.level_id,
      class_id: classId,
      source: "teacher",
      review_status: "approved", // the teacher is the educator reviewing it
      term: tp.term,
      title: tp.title,
      objectives: tp.objectives,
      sort: 200 + (count ?? 0) + i,
    })),
  );
  if (error) return { error: error.message };
  revalidatePath(`/teacher/class/${classId}`);
  return { ok: true as const };
}

export async function deleteTopicAction(form: FormData) {
  const s = await requireTeacher();
  const classId = String(form.get("class_id"));
  await s.supabase.from("curriculum_topics").delete().eq("id", String(form.get("topic_id"))).eq("class_id", classId);
  revalidatePath(`/teacher/class/${classId}`);
}

export async function removeLearnerAction(form: FormData) {
  const s = await requireTeacher();
  const classId = String(form.get("class_id"));
  await s.supabase.from("class_members").delete().eq("class_id", classId).eq("child_id", String(form.get("child_id")));
  revalidatePath(`/teacher/class/${classId}`);
}
