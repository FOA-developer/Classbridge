"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CHILD_COOKIE, isParentUnlocked, requireSubscribedParent } from "@/lib/session";
import { PLANS } from "@/lib/curriculum/seed-data";

export type ChildFormState = { error?: string } | undefined;

const ChildSchema = z.object({
  display_name: z.string().trim().min(1, "Please enter a name").max(40),
  country_code: z.enum(["NG", "TZ", "RW", "SZ", "SO"]),
  level_id: z.string().min(2),
  language_code: z.string().min(2).max(12),
  school: z.string().trim().max(80).optional(),
  consent: z.literal("on", { message: "Please confirm consent as the child's parent or guardian." }),
});

export async function createChildAction(_: ChildFormState, form: FormData): Promise<ChildFormState> {
  const s = await requireSubscribedParent();
  const parsed = ChildSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { count } = await s.supabase.from("children").select("id", { count: "exact", head: true }).eq("parent_id", s.userId);
  if ((count ?? 0) > 0 && s.account.parent_pin_hash && !(await isParentUnlocked(s))) {
    redirect("/parent/pin?next=/profiles/new");
  }
  const plan = PLANS.find((p) => p.code === s.subscription?.plan_code);
  if (plan && (count ?? 0) >= plan.max_children) {
    return { error: `Your ${plan.name} plan allows ${plan.max_children} profile${plan.max_children > 1 ? "s" : ""}. Upgrade to a Family plan to add more.` };
  }

  const { data: level } = await s.supabase.from("levels").select("country_code").eq("id", parsed.data.level_id).maybeSingle();
  if (!level || level.country_code !== parsed.data.country_code) return { error: "Please choose a class for the selected country." };

  const { data, error } = await s.supabase
    .from("children")
    .insert({
      parent_id: s.userId,
      display_name: parsed.data.display_name,
      country_code: parsed.data.country_code,
      level_id: parsed.data.level_id,
      language_code: parsed.data.language_code,
      school: parsed.data.school || null,
      consent_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  (await cookies()).set(CHILD_COOKIE, data.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180 });
  redirect("/learn");
}

export async function selectChildAction(form: FormData) {
  const s = await requireSubscribedParent();
  const id = String(form.get("child_id"));
  const { data } = await s.supabase.from("children").select("id").eq("id", id).eq("parent_id", s.userId).maybeSingle();
  if (!data) redirect("/profiles");
  (await cookies()).set(CHILD_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180 });
  redirect("/learn");
}

export async function switchProfileAction() {
  (await cookies()).delete(CHILD_COOKIE);
  redirect("/profiles");
}
