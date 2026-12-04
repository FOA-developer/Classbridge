import { Flask } from "@phosphor-icons/react/dist/ssr/Flask";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { requireSession } from "@/lib/session";
import { PLANS, PLAN_PRICES } from "@/lib/curriculum/seed-data";
import { formatPrice } from "@/lib/money";
import { planAudienceLabel } from "@/lib/entitlements";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; currency?: string }> }) {
  const s = await requireSession();
  const { plan: planCode = "", currency = "NGN" } = await searchParams;
  const plan = PLANS.find((p) => p.code === planCode);
  const amount = PLAN_PRICES[planCode]?.[currency];
  if (!plan || amount === undefined || plan.tier !== "premium") notFound();
  if (plan.audience !== s.account.role) redirect("/subscribe");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-lg px-4 py-10">
        <div className="mb-4 rounded-2xl bg-gold-soft px-4 py-3 text-sm font-bold text-brown-ink">
          <Flask size={18} weight="fill" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Simulated checkout. This is a prototype, and no real payment is taken. A real payment provider will replace this step.
        </div>
        <div className="card">
          <h1 className="text-2xl font-black">Checkout</h1>
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-paper p-4">
            <div>
              <div className="font-extrabold">{plan.name}</div>
              <div className="text-sm text-muted">{planAudienceLabel(plan)} · billed monthly</div>
            </div>
            <div className="text-2xl font-black">{formatPrice(amount, currency)}</div>
          </div>
          <CheckoutForm plan={plan.code} currency={currency} label={`Pay ${formatPrice(amount, currency)} (simulated)`} />
        </div>
      </main>
    </>
  );
}
