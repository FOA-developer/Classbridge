import "server-only";
import type { SessionContext } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";

/** Free plan: limited AI help per day (per family account). Premium (Individual, Family, School): unlimited. */
export async function aiQuota(s: SessionContext): Promise<{ allowed: boolean; remaining: number | null }> {
  const limit = s.ent.aiDailyLimit;
  if (limit === null) return { allowed: true, remaining: null };
  if (limit === 0) return { allowed: false, remaining: 0 };
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await s.supabase.from("ai_usage").select("count").eq("account_id", s.userId).eq("day", today).maybeSingle();
  const used = data?.count ?? 0;
  return { allowed: used < limit, remaining: Math.max(0, limit - used) };
}

export async function consumeAI(s: SessionContext) {
  if (s.ent.aiDailyLimit === null || !hasServiceRole()) return;
  const svc = createServiceClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await svc.from("ai_usage").select("count").eq("account_id", s.userId).eq("day", today).maybeSingle();
  await svc.from("ai_usage").upsert({ account_id: s.userId, day: today, count: (data?.count ?? 0) + 1 }, { onConflict: "account_id,day" });
}
