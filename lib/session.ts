import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { entitlementsFor, subscriptionTier, type Entitlements, type Tier } from "@/lib/entitlements";
import { verifyUnlock } from "@/lib/pin";
import { hasSupabase, isAdminEmail } from "@/lib/env";

export const CHILD_COOKIE = "cb_child";
export const UNLOCK_COOKIE = "cb_parent_unlock";
export const LANG_COOKIE = "cb_lang";

export type Account = {
  id: string;
  role: "parent" | "teacher";
  display_name: string;
  country_code: string | null;
  ui_language: string | null;
  parent_pin_hash: string | null;
  school_name?: string | null;
};

export type Subscription = {
  plan_code: string;
  status: string;
  current_period_end: string;
  currency: string;
  amount: number;
  provider: string;
};

export type Child = {
  id: string;
  parent_id: string;
  display_name: string;
  level_id: string;
  country_code: string;
  language_code: string;
  panda_name: string | null;
  avatar: string;
  school: string | null;
};

export type SessionContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  email: string | null;
  account: Account | null;
  subscription: Subscription | null;
  tier: Tier;
  ent: Entitlements;
};

/** Cached per request. Returns null when signed out (or Supabase isn't configured). */
export const getSession = cache(async (): Promise<SessionContext | null> => {
  if (!hasSupabase) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: account }, { data: subscription }] = await Promise.all([
    supabase.from("accounts").select("*").eq("id", user.id).maybeSingle<Account>(),
    supabase.from("subscriptions").select("*").eq("account_id", user.id).maybeSingle<Subscription>(),
  ]);
  const tier = subscriptionTier(subscription);
  return { supabase, userId: user.id, email: user.email ?? null, account, subscription, tier, ent: entitlementsFor(tier) };
});

export async function requireSession(): Promise<SessionContext & { account: Account }> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (!s.account) redirect("/onboarding");
  return s as SessionContext & { account: Account };
}

/** Founder/admin view. Admins are identified by email (ADMIN_EMAILS); they don't need a parent/teacher account. */
export async function requireAdmin() {
  const s = await getSession();
  if (!s) redirect("/login?next=/admin");
  if (!isAdminEmail(s.email)) redirect("/");
  return s;
}

export async function requireParent() {
  const s = await requireSession();
  if (s.account.role !== "parent") redirect("/teacher");
  return s;
}

export async function requireTeacher() {
  const s = await requireSession();
  if (s.account.role !== "teacher") redirect("/profiles");
  return s;
}

/**
 * Entitlements for one child: the family's own plan, upgraded to Premium when the child is in a class
 * whose teacher/school has an active School plan.
 */
export const childEntitlements = cache(async (s: SessionContext, childId: string): Promise<{ tier: Tier; ent: Entitlements; viaSchool: boolean }> => {
  if (s.tier === "premium") return { tier: s.tier, ent: s.ent, viaSchool: false };
  const { data } = await s.supabase.rpc("child_has_school_plan", { p_child: childId });
  if (data === true) return { tier: "premium", ent: entitlementsFor("premium"), viaSchool: true };
  return { tier: s.tier, ent: s.ent, viaSchool: false };
});

/** Session with the entitlements of a specific child applied. */
export async function withChildEntitlements<T extends SessionContext>(s: T, childId: string): Promise<T & { viaSchool: boolean }> {
  const c = await childEntitlements(s, childId);
  return { ...s, tier: c.tier, ent: c.ent, viaSchool: c.viaSchool };
}

export async function getChildren(s: SessionContext): Promise<Child[]> {
  const { data } = await s.supabase.from("children").select("*").eq("parent_id", s.userId).order("created_at");
  return (data ?? []) as Child[];
}

/** The child profile currently in use on this device. RLS guarantees it belongs to this parent. */
export async function getActiveChild(s: SessionContext): Promise<Child | null> {
  const id = (await cookies()).get(CHILD_COOKIE)?.value;
  if (!id) return null;
  const { data } = await s.supabase.from("children").select("*").eq("id", id).eq("parent_id", s.userId).maybeSingle();
  return (data as Child) ?? null;
}

export async function requireActiveChild() {
  const parent = await requireParent();
  const child = await getActiveChild(parent);
  if (!child) redirect("/profiles");
  return { s: await withChildEntitlements(parent, child.id), child };
}

export async function isParentUnlocked(s: SessionContext): Promise<boolean> {
  return verifyUnlock((await cookies()).get(UNLOCK_COOKIE)?.value, s.userId);
}

/** Parent area is PIN-gated so a child on a shared device can't change account settings. */
export async function requireParentUnlocked() {
  const s = await requireParent();
  if (!s.account.parent_pin_hash) redirect("/parent/pin?setup=1");
  if (!(await isParentUnlocked(s))) redirect("/parent/pin");
  return s;
}

export async function uiLanguage(): Promise<string> {
  return (await cookies()).get(LANG_COOKIE)?.value || "en";
}
