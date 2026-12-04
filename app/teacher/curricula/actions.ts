"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireTeacher } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasAI, hasServiceRole } from "@/lib/env";
import { parseCurriculum, parseCurriculumFallback, type ParsedTopic } from "@/lib/ai/services";
import { ALLOWED_MIME, MATERIALS_BUCKET, MAX_UPLOAD_BYTES } from "@/lib/data/curricula";

/*
 * Teacher-published curricula and materials. Everything a teacher publishes is visible to every signed-in user
 * straight away; the admin can hide it. Ownership is always checked with the teacher's own (RLS) client first;
 * topic/material/file writes then use the service role.
 */

type TeacherSession = Awaited<ReturnType<typeof requireTeacher>>;

async function ownCurriculum(s: TeacherSession, id: string) {
  const { data } = await s.supabase
    .from("curricula")
    .select("id, owner_id, class_id, country_code, level_id, subject_id, subjects(name), levels(name), countries(name)")
    .eq("id", id)
    .eq("owner_id", s.userId)
    .maybeSingle();
  return data as unknown as
    | { id: string; owner_id: string; class_id: string | null; country_code: string; level_id: string; subject_id: string; subjects: { name: string }; levels: { name: string }; countries: { name: string } }
    | null;
}

function svc() {
  if (!hasServiceRole()) throw new Error("Server is missing SUPABASE_SERVICE_ROLE_KEY.");
  return createServiceClient();
}

function refresh(id: string) {
  revalidatePath(`/teacher/curricula/${id}`);
  revalidatePath("/teacher");
}

// ───────────── Curricula ─────────────

export type CurriculumFormState = { error?: string } | undefined;

const CurriculumSchema = z.object({
  title: z.string().trim().min(3, "Give the curriculum a title").max(100),
  description: z.string().trim().max(600).optional(),
  country_code: z.enum(["NG", "TZ", "RW", "SZ", "SO"]),
  level_id: z.string().min(2),
  subject_id: z.string().min(2),
  class_id: z.string().optional(),
});

export async function createCurriculumAction(_: CurriculumFormState, form: FormData): Promise<CurriculumFormState> {
  const s = await requireTeacher();
  const parsed = CurriculumSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const { data: level } = await s.supabase.from("levels").select("country_code").eq("id", d.level_id).maybeSingle();
  if (level?.country_code !== d.country_code) return { error: "Choose a class level for the selected country." };
  let classId: string | null = null;
  if (d.class_id) {
    const { data: cls } = await s.supabase.from("classes").select("id").eq("id", d.class_id).eq("teacher_id", s.userId).maybeSingle();
    classId = cls?.id ?? null;
  }
  const { data, error } = await s.supabase
    .from("curricula")
    .insert({
      owner_id: s.userId,
      class_id: classId,
      title: d.title,
      description: d.description || null,
      author_name: s.account.display_name,
      school_name: s.account.school_name ?? null,
      country_code: d.country_code,
      level_id: d.level_id,
      subject_id: d.subject_id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath("/teacher");
  redirect(`/teacher/curricula/${data.id}`);
}

export async function updateCurriculumAction(form: FormData) {
  const s = await requireTeacher();
  const id = String(form.get("curriculum_id"));
  const title = String(form.get("title") ?? "").trim().slice(0, 100);
  const description = String(form.get("description") ?? "").trim().slice(0, 600) || null;
  if (title.length < 3) return;
  await s.supabase.from("curricula").update({ title, description, updated_at: new Date().toISOString() }).eq("id", id).eq("owner_id", s.userId);
  refresh(id);
}

export async function deleteCurriculumAction(form: FormData) {
  const s = await requireTeacher();
  const id = String(form.get("curriculum_id"));
  const cur = await ownCurriculum(s, id);
  if (!cur) return;
  const db = svc();
  const { data: files } = await db.from("materials").select("file_path").eq("curriculum_id", id);
  if (files?.length) await db.storage.from(MATERIALS_BUCKET).remove(files.map((f) => f.file_path));
  await db.from("curricula").delete().eq("id", id);
  revalidatePath("/teacher");
  redirect("/teacher");
}

// ───────────── Topics ─────────────

export type ParseState = { error?: string; topics?: ParsedTopic[]; usedAI?: boolean } | undefined;

export async function parseCurriculumAction(_: ParseState, form: FormData): Promise<ParseState> {
  const s = await requireTeacher();
  const cur = await ownCurriculum(s, String(form.get("curriculum_id")));
  if (!cur) return { error: "Curriculum not found." };
  const text = String(form.get("curriculum") ?? "").trim();
  if (text.length < 5) return { error: "Paste your topics or scheme of work first." };

  if (hasAI()) {
    try {
      const topics = await parseCurriculum({ text, subjectName: cur.subjects.name, levelName: cur.levels.name, countryName: cur.countries.name });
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

export async function saveTopicsAction(curriculumId: string, topics: ParsedTopic[]) {
  const s = await requireTeacher();
  const parsed = TopicsSchema.safeParse(topics);
  if (!parsed.success) return { error: "Some topics are invalid." };
  const cur = await ownCurriculum(s, curriculumId);
  if (!cur) return { error: "Curriculum not found." };
  const db = svc();
  const { count } = await db.from("curriculum_topics").select("id", { count: "exact", head: true }).eq("curriculum_id", curriculumId);
  const { error } = await db.from("curriculum_topics").insert(
    parsed.data.map((tp, i) => ({
      country_code: cur.country_code,
      subject_id: cur.subject_id,
      level_id: cur.level_id,
      class_id: cur.class_id,
      curriculum_id: cur.id,
      source: "teacher",
      review_status: "approved", // the teacher is the educator reviewing it
      term: tp.term,
      title: tp.title,
      objectives: tp.objectives,
      sort: 200 + (count ?? 0) + i,
    })),
  );
  if (error) return { error: error.message };
  refresh(curriculumId);
  return { ok: true as const };
}

export async function deleteTopicAction(form: FormData) {
  const s = await requireTeacher();
  const curriculumId = String(form.get("curriculum_id"));
  const topicId = String(form.get("topic_id"));
  if (!(await ownCurriculum(s, curriculumId))) return;
  const db = svc();
  const { data: files } = await db.from("materials").select("file_path").eq("topic_id", topicId);
  if (files?.length) await db.storage.from(MATERIALS_BUCKET).remove(files.map((f) => f.file_path));
  await db.from("curriculum_topics").delete().eq("id", topicId).eq("curriculum_id", curriculumId);
  refresh(curriculumId);
}

/** The teacher's own written lesson for a topic. Cached AI lessons are cleared so they're rebuilt from it. */
export async function saveLessonTextAction(form: FormData) {
  const s = await requireTeacher();
  const curriculumId = String(form.get("curriculum_id"));
  const topicId = String(form.get("topic_id"));
  if (!(await ownCurriculum(s, curriculumId))) return;
  const text = String(form.get("lesson_text") ?? "").trim().slice(0, 20000) || null;
  const db = svc();
  await db.from("curriculum_topics").update({ lesson_text: text }).eq("id", topicId).eq("curriculum_id", curriculumId);
  await db.from("lessons").delete().eq("topic_id", topicId);
  refresh(curriculumId);
}

// ───────────── Files ─────────────

export type UploadState = { error?: string; ok?: boolean } | undefined;

export async function uploadMaterialAction(_: UploadState, form: FormData): Promise<UploadState> {
  const s = await requireTeacher();
  const curriculumId = String(form.get("curriculum_id"));
  const topicId = String(form.get("topic_id") ?? "") || null;
  const cur = await ownCurriculum(s, curriculumId);
  if (!cur) return { error: "Curriculum not found." };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "Files can be up to 10 MB." };
  if (!ALLOWED_MIME.includes(file.type)) return { error: "Upload a PDF, image, Word/PowerPoint document, text, MP3 or MP4 file." };
  const title = String(form.get("title") ?? "").trim().slice(0, 120) || file.name.replace(/\.[^.]+$/, "");

  let db;
  try {
    db = svc();
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (topicId) {
    const { data: tp } = await db.from("curriculum_topics").select("id").eq("id", topicId).eq("curriculum_id", curriculumId).maybeSingle();
    if (!tp) return { error: "Topic not found." };
  }
  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const path = `${s.userId}/${curriculumId}/${crypto.randomUUID()}-${safeName}`;
  const up = await db.storage.from(MATERIALS_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) return { error: `Upload failed: ${up.error.message}` };
  const { error } = await db.from("materials").insert({
    owner_id: s.userId,
    curriculum_id: curriculumId,
    topic_id: topicId,
    title,
    file_path: path,
    file_name: file.name.slice(0, 200),
    mime_type: file.type,
    size_bytes: file.size,
  });
  if (error) {
    await db.storage.from(MATERIALS_BUCKET).remove([path]);
    return { error: error.message };
  }
  refresh(curriculumId);
  return { ok: true };
}

export async function deleteMaterialAction(form: FormData) {
  const s = await requireTeacher();
  const curriculumId = String(form.get("curriculum_id"));
  if (!(await ownCurriculum(s, curriculumId))) return;
  const db = svc();
  const { data: m } = await db.from("materials").select("id, file_path").eq("id", String(form.get("material_id"))).eq("curriculum_id", curriculumId).maybeSingle();
  if (!m) return;
  await db.storage.from(MATERIALS_BUCKET).remove([m.file_path]);
  await db.from("materials").delete().eq("id", m.id);
  refresh(curriculumId);
}
