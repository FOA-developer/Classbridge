"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { PLANS, PLAN_PRICES } from "@/lib/curriculum/seed-data";
import { paymentProvider } from "@/lib/payments/provider";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";

export type CheckoutState = { error?: string } | undefined;

const MONTH_MS = 30 * 24 * 3600 * 1000;

/** Simulated checkout: "pays", then activates/extends the subscription for one month. */
export async function checkoutAction(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const s = await requireSession();
  const planCode = String(form.get("plan"));
  const currency = String(form.get("currency"));
  const plan = PLANS.find((p) => p.code === planCode);
  const amount = PLAN_PRICES[planCode]?.[currency];
  if (!plan || amount === undefined || plan.tier !== "premium") return { error: "Please choose a valid plan." };
  if (plan.audience !== s.account.role) {
    return { error: plan.audience === "teacher" ? "The School plan is bought from a teacher account." : "Individual and Family plans are bought from a parent account." };
  }
  if (!hasServiceRole()) return { error: "Server is missing SUPABASE_SERVICE_ROLE_KEY." };

  if (plan.audience === "parent") {
    const { count } = await s.supabase.from("children").select("id", { count: "exact", head: true }).eq("parent_id", s.userId);
    if ((count ?? 0) > plan.max_children) {
      return { error: `This plan allows ${plan.max_children} child profile${plan.max_children > 1 ? "s" : ""}. You have ${count}. Choose the Family plan or remove a profile first.` };
    }
  }

  const result = await paymentProvider().startCheckout({ accountId: s.userId, email: s.email, planCode, currency, amount });
  if (result.status === "redirect") redirect(result.url);

  // Renewal extends from the current end date if still active; otherwise starts now.
  const currentEnd = s.subscription && s.tier === "premium" ? new Date(s.subscription.current_period_end).getTime() : Date.now();
  const sameOrUpgrade = s.subscription?.plan_code === planCode;
  const periodEnd = new Date((sameOrUpgrade ? Math.max(currentEnd, Date.now()) : Date.now()) + MONTH_MS).toISOString();

  const { error } = await createServiceClient()
    .from("subscriptions")
    .upsert(
      {
        account_id: s.userId,
        plan_code: planCode,
        status: "active",
        currency,
        amount,
        current_period_end: periodEnd,
        provider: "simulated",
        provider_ref: result.reference,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "account_id" },
    );
  if (error) return { error: error.message };
  redirect(`/subscribe/success?plan=${planCode}`);
}
