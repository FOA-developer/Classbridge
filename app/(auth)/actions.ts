"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CHILD_COOKIE, UNLOCK_COOKIE } from "@/lib/session";
import { hasSupabase, isAdminEmail } from "@/lib/env";
import { PLANS } from "@/lib/curriculum/seed-data";
import { currencyForCountry } from "@/lib/money";

export type FormState = { error?: string; message?: string } | undefined;

const SignUpSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(60),
  email: z.string().trim().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["parent", "teacher"]),
  country: z.enum(["NG", "TZ", "RW", "SZ", "SO"]),
  plan: z.string().max(20).optional(),
});

export async function signUpAction(_: FormState, form: FormData): Promise<FormState> {
  if (!hasSupabase) return { error: "Supabase is not configured yet." };
  const parsed = SignUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  const { name, email, password, role, country, plan } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: name, role, country } },
  });
  // One email = one account (a parent account OR a teacher account). Say so clearly instead of failing silently.
  const already = `This email already has a ClassBridge account. Sign in instead, or use a different email to create a new ${role} account.`;
  if (error) {
    const code = (error as { code?: string }).code;
    return { error: code === "user_already_exists" || /already (been )?registered|already exists/i.test(error.message) ? already : error.message };
  }
  // With email confirmation on, Supabase hides existing emails by returning a user with no identities.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return { error: already };
  if (!data.session) {
    return { message: "Check your email to confirm your account, then sign in." };
  }
  const { error: accErr } = await supabase
    .from("accounts")
    .upsert({ id: data.user!.id, role, display_name: name, country_code: country, ui_language: "en" });
  if (accErr) return { error: accErr.message };
  // Everyone starts on Free. If they picked a paid plan on the pricing page, take them to its checkout.
  const paid = PLANS.find((p) => p.code === plan && p.tier === "premium" && p.audience === role);
  if (paid) redirect(`/subscribe/checkout?plan=${paid.code}&currency=${currencyForCountry(country)}`);
  redirect(role === "parent" ? "/profiles" : "/teacher");
}

export async function signInAction(_: FormState, form: FormData): Promise<FormState> {
  if (!hasSupabase) return { error: "Supabase is not configured yet." };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email or password is incorrect." };

  const { data: account } = await supabase.from("accounts").select("role").eq("id", data.user.id).maybeSingle();
  if (isAdminEmail(data.user.email) && (!account || next.startsWith("/admin"))) redirect("/admin");
  if (!account) redirect("/onboarding");
  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect(account.role === "teacher" ? "/teacher" : "/profiles");
}

/** For users who confirmed by email: create the account row from sign-up metadata (or the form). */
export async function completeOnboardingAction(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const role = form.get("role") === "teacher" ? "teacher" : "parent";
  const name = String(form.get("name") ?? "").trim() || "ClassBridge user";
  const country = String(form.get("country") ?? "NG");
  const { error } = await supabase.from("accounts").upsert({ id: user.id, role, display_name: name.slice(0, 60), country_code: country, ui_language: "en" });
  if (error) return { error: error.message };
  redirect(role === "parent" ? "/profiles" : "/teacher");
}

export async function signOutAction() {
  if (hasSupabase) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  const jar = await cookies();
  jar.delete(CHILD_COOKIE);
  jar.delete(UNLOCK_COOKIE);
  redirect("/");
}
