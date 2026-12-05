"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import { ALLOWED_MIME, MATERIALS_BUCKET, MAX_UPLOAD_BYTES } from "@/lib/data/curricula";

/*
 * Teacher notes on OFFICIAL curriculum topics (the admin owns the curriculum; teachers add notes).
 * Notes and files are visible to children in the teacher's classes and children who follow the teacher.
 * Writes use the service role after checking the topic is an official, non-archived topic.
 */

function svc() {
  if (!hasServiceRole()) throw new Error("Server is missing SUPABASE_SERVICE_ROLE_KEY.");
  return createServiceClient();
}

async function officialTopic(topicId: string) {
  const { data } = await svc().from("curriculum_topics").select("id").eq("id", topicId).is("curriculum_id", null).is("class_id", null).eq("archived", false).maybeSingle();
  return data;
}

async function ensureNote(teacherId: string, topicId: string) {
  const db = svc();
  const { data } = await db
    .from("topic_notes")
    .upsert({ teacher_id: teacherId, topic_id: topicId }, { onConflict: "teacher_id,topic_id", ignoreDuplicates: false })
    .select("id")
    .single();
  return data?.id as string | undefined;
}

export async function saveNoteAction(form: FormData) {
  const s = await requireTeacher();
  const topicId = String(form.get("topic_id"));
  if (!(await officialTopic(topicId))) return;
  const text = String(form.get("lesson_text") ?? "").trim().slice(0, 20000) || null;
  await svc()
    .from("topic_notes")
    .upsert({ teacher_id: s.userId, topic_id: topicId, lesson_text: text, updated_at: new Date().toISOString() }, { onConflict: "teacher_id,topic_id" });
  revalidatePath(`/teacher/notes/${topicId}`);
  redirect(`/teacher/notes/${topicId}?saved=1`);
}

export type NoteFileState = { error?: string; ok?: boolean } | undefined;

export async function uploadNoteFileAction(_: NoteFileState, form: FormData): Promise<NoteFileState> {
  const s = await requireTeacher();
  const topicId = String(form.get("topic_id"));
  if (!(await officialTopic(topicId))) return { error: "Topic not found." };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "Files can be up to 10 MB." };
  if (!ALLOWED_MIME.includes(file.type)) return { error: "Upload a PDF, image, Word/PowerPoint document, text, MP3 or MP4 file." };
  const title = String(form.get("title") ?? "").trim().slice(0, 120) || file.name.replace(/\.[^.]+$/, "");
  const noteId = await ensureNote(s.userId, topicId);
  if (!noteId) return { error: "Couldn't save the note. Did you run migration 0007?" };
  const db = svc();
  const path = `${s.userId}/notes/${noteId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_").slice(-80)}`;
  const up = await db.storage.from(MATERIALS_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) return { error: `Upload failed: ${up.error.message}` };
  const { error } = await db.from("materials").insert({
    owner_id: s.userId,
    note_id: noteId,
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
  revalidatePath(`/teacher/notes/${topicId}`);
  revalidatePath("/teacher/notes");
  revalidatePath("/teacher");
  return { ok: true };
}

export async function deleteNoteFileAction(form: FormData) {
  const s = await requireTeacher();
  const db = svc();
  const { data: m } = await db.from("materials").select("id, file_path, topic_id").eq("id", String(form.get("material_id"))).eq("owner_id", s.userId).maybeSingle();
  if (!m) return;
  await db.storage.from(MATERIALS_BUCKET).remove([m.file_path]);
  await db.from("materials").delete().eq("id", m.id);
  revalidatePath(`/teacher/notes/${m.topic_id}`);
}

export async function deleteNoteAction(form: FormData) {
  const s = await requireTeacher();
  const topicId = String(form.get("topic_id"));
  const db = svc();
  const { data: note } = await db.from("topic_notes").select("id").eq("teacher_id", s.userId).eq("topic_id", topicId).maybeSingle();
  if (!note) return;
  const { data: files } = await db.from("materials").select("file_path").eq("note_id", note.id);
  if (files?.length) await db.storage.from(MATERIALS_BUCKET).remove(files.map((f) => f.file_path));
  await db.from("topic_notes").delete().eq("id", note.id);
  revalidatePath("/teacher/notes");
  redirect("/teacher/notes");
}
