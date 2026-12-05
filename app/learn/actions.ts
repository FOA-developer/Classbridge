"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireActiveChild } from "@/lib/session";

export async function namePandaAction(form: FormData) {
  const { s, child } = await requireActiveChild();
  const name = String(form.get("panda_name") ?? "").trim().replace(/\s+/g, " ").slice(0, 20);
  if (!name) return;
  await s.supabase.from("children").update({ panda_name: name }).eq("id", child.id);
  revalidatePath("/learn");
}

const SettingsSchema = z.object({
  language_code: z.string().min(2).max(12),
  country_code: z.enum(["NG", "TZ", "RW", "SZ", "SO"]),
  level_id: z.string().min(2),
});

/** Language and curriculum region are switchable by the learner (a core ClassBridge aim). */
export async function updateLearnerSettingsAction(form: FormData) {
  const { s, child } = await requireActiveChild();
  const parsed = SettingsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/learn/settings?error=1");
  const { data: level } = await s.supabase.from("levels").select("country_code").eq("id", parsed.data.level_id).maybeSingle();
  const { data: lang } = await s.supabase.from("languages").select("status").eq("code", parsed.data.language_code).maybeSingle();
  if (!level || level.country_code !== parsed.data.country_code || !lang || lang.status === "planned") redirect("/learn/settings?error=1");
  await s.supabase.from("children").update(parsed.data).eq("id", child.id);
  revalidatePath("/learn", "layout");
  redirect("/learn");
}

export async function quickLanguageAction(form: FormData) {
  const { s, child } = await requireActiveChild();
  const code = String(form.get("language_code") ?? "");
  const back = String(form.get("back") ?? "/learn");
  const { data: lang } = await s.supabase.from("languages").select("status").eq("code", code).maybeSingle();
  if (lang && lang.status !== "planned") await s.supabase.from("children").update({ language_code: code }).eq("id", child.id);
  revalidatePath("/learn", "layout");
  redirect(back.startsWith("/learn") ? back : "/learn");
}

/** A child adds/removes a teacher's curriculum (the official one is always included). */
export async function followCurriculumAction(form: FormData) {
  const { s, child } = await requireActiveChild();
  const id = String(form.get("curriculum_id"));
  const { data: cur } = await s.supabase.from("curricula").select("id").eq("id", id).eq("hidden", false).maybeSingle();
  if (cur) await s.supabase.from("child_curricula").upsert({ child_id: child.id, curriculum_id: cur.id });
  revalidatePath("/learn", "layout");
}

export async function unfollowCurriculumAction(form: FormData) {
  const { s, child } = await requireActiveChild();
  await s.supabase.from("child_curricula").delete().eq("child_id", child.id).eq("curriculum_id", String(form.get("curriculum_id")));
  revalidatePath("/learn", "layout");
}

/** A child follows a teacher to see that teacher's notes on their topics (class teachers are automatic). */
export async function followTeacherAction(form: FormData) {
  const { s, child } = await requireActiveChild();
  const teacherId = String(form.get("teacher_id"));
  await s.supabase.from("child_teacher_follows").upsert({ child_id: child.id, teacher_id: teacherId });
  revalidatePath("/learn", "layout");
}

export async function unfollowTeacherAction(form: FormData) {
  const { s, child } = await requireActiveChild();
  await s.supabase.from("child_teacher_follows").delete().eq("child_id", child.id).eq("teacher_id", String(form.get("teacher_id")));
  revalidatePath("/learn", "layout");
}
