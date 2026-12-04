"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireTeacher } from "@/lib/session";
import { generateJoinCode } from "@/lib/join-code";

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

export async function removeLearnerAction(form: FormData) {
  const s = await requireTeacher();
  const classId = String(form.get("class_id"));
  await s.supabase.from("class_members").delete().eq("class_id", classId).eq("child_id", String(form.get("child_id")));
  revalidatePath(`/teacher/class/${classId}`);
}

/** The teacher's school name, shown on their public page and on curricula they publish. */
export async function updateSchoolAction(form: FormData) {
  const s = await requireTeacher();
  const school = String(form.get("school_name") ?? "").trim().slice(0, 100) || null;
  await s.supabase.from("accounts").update({ school_name: school }).eq("id", s.userId);
  await s.supabase.from("curricula").update({ school_name: school }).eq("owner_id", s.userId);
  revalidatePath("/teacher");
}
