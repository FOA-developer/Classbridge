import "server-only";
import type { SessionContext } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";

type Supa = SessionContext["supabase"];

export const MATERIALS_BUCKET = "materials";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MIME = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "audio/mpeg",
  "video/mp4",
];

export type Curriculum = {
  id: string;
  owner_id: string;
  class_id: string | null;
  title: string;
  description: string | null;
  author_name: string;
  school_name: string | null;
  country_code: string;
  level_id: string;
  subject_id: string;
  hidden: boolean;
  created_at: string;
};

export type Material = {
  id: string;
  owner_id: string;
  curriculum_id: string;
  topic_id: string | null;
  title: string;
  file_path: string;
  file_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  hidden: boolean;
  created_at: string;
};

export type TeacherCard = {
  id: string;
  display_name: string;
  school_name: string | null;
  country_code: string | null;
  curricula_count: number;
  school_plan: boolean;
};

export type ChildTeacher = { teacher_id: string; display_name: string; school_name: string | null; class_name: string; school_plan: boolean };

/** Published curricula for a country (optionally one class level). Hidden ones are excluded by RLS. */
export async function listCurricula(supabase: Supa, filter: { country?: string; level?: string; owner?: string } = {}) {
  let q = supabase.from("curricula").select("*").eq("hidden", false).order("created_at", { ascending: false });
  if (filter.country) q = q.eq("country_code", filter.country);
  if (filter.level) q = q.eq("level_id", filter.level);
  if (filter.owner) q = q.eq("owner_id", filter.owner);
  const { data } = await q;
  return (data ?? []) as Curriculum[];
}

/** Topic counts per curriculum. */
export async function topicCounts(supabase: Supa, ids: string[]) {
  const out = new Map<string, number>();
  if (!ids.length) return out;
  const { data } = await supabase.from("curriculum_topics").select("curriculum_id").in("curriculum_id", ids);
  for (const r of data ?? []) out.set(r.curriculum_id as string, (out.get(r.curriculum_id as string) ?? 0) + 1);
  return out;
}

export async function teacherDirectory(supabase: Supa, q?: string, id?: string): Promise<TeacherCard[]> {
  const { data } = await supabase.rpc("teacher_directory", { q: q ?? null, p_id: id ?? null });
  return (data ?? []) as TeacherCard[];
}

export async function childTeachers(supabase: Supa, childId: string): Promise<ChildTeacher[]> {
  const { data } = await supabase.rpc("child_teachers", { p_child: childId });
  return (data ?? []) as ChildTeacher[];
}

/** Curricula a child follows (chosen) plus those made for classes the child has joined. */
export async function childCurriculumIds(supabase: Supa, childId: string) {
  const [{ data: followed }, { data: memberships }] = await Promise.all([
    supabase.from("child_curricula").select("curriculum_id").eq("child_id", childId),
    supabase.from("class_members").select("class_id").eq("child_id", childId),
  ]);
  const followedIds = (followed ?? []).map((r) => r.curriculum_id as string);
  const classIds = (memberships ?? []).map((r) => r.class_id as string);
  let classCurricula: string[] = [];
  if (classIds.length) {
    const { data } = await supabase.from("curricula").select("id").in("class_id", classIds).eq("hidden", false);
    classCurricula = (data ?? []).map((r) => r.id as string);
  }
  return { followedIds, classCurriculumIds: classCurricula, all: [...new Set([...followedIds, ...classCurricula])] };
}

/** Short-lived download links for materials (the bucket is private). */
export async function signMaterials<T extends { file_path: string }>(materials: T[]): Promise<(T & { url: string | null })[]> {
  if (!materials.length || !hasServiceRole()) return materials.map((m) => ({ ...m, url: null }));
  const { data } = await createServiceClient().storage.from(MATERIALS_BUCKET).createSignedUrls(materials.map((m) => m.file_path), 60 * 60);
  const byPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return materials.map((m) => ({ ...m, url: byPath.get(m.file_path) ?? null }));
}

export function formatBytes(n: number | null | undefined) {
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

