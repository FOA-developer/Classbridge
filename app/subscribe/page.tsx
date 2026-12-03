import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { PlanGrid } from "@/components/PlanGrid";
import { requireParent } from "@/lib/session";
import { currencyForCountry, formatPrice } from "@/lib/money";
import { PLANS } from "@/lib/curriculum/seed-data";

export const metadata: Metadata = { title: "Choose a plan" };

export default async function SubscribePage() {
  const s = await requireParent();
  const sub = s.subscription;
  const plan = sub ? PLANS.find((p) => p.code === sub.plan_code) : null;
  const active = s.tier !== "none";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        {sub && plan ? (
          <div className={`card mb-8 flex flex-wrap items-center justify-between gap-4 ${active ? "border-green" : "border-maroon"}`}>
            <div>
              <div className="text-sm font-bold text-muted">Your subscription</div>
              <div className="text-2xl font-black">{plan.name}</div>
              <div className="text-sm">
                {active ? (
                  <>Active · renews or expires on <strong>{new Date(sub.current_period_end).toLocaleDateString()}</strong></>
                ) : (
                  <span className="font-bold text-maroon">Expired on {new Date(sub.current_period_end).toLocaleDateString()} — renew to continue</span>
                )}{" "}
                · {formatPrice(Number(sub.amount), sub.currency)}/month
              </div>
            </div>
            <div className="flex gap-2">
              <Link className="btn-green" href={`/subscribe/checkout?plan=${sub.plan_code}&currency=${sub.currency}`}>Renew</Link>
              {active && <Link className="btn-ghost" href="/profiles">Continue to profiles</Link>}
            </div>
          </div>
        ) : (
          <div className="mb-8">
            <h1 className="text-3xl font-black">Choose your plan</h1>
            <p className="mt-1 text-muted">Pick a plan to unlock learning for your child or family. You can upgrade any time.</p>
          </div>
        )}
        {sub && <h2 className="mb-4 text-2xl font-black">{plan?.tier === "basic" ? "Upgrade or change plan" : "Change plan"}</h2>}
        <PlanGrid mode="choose" initialCurrency={sub?.currency ?? currencyForCountry(s.account.country_code)} currentPlan={active ? sub?.plan_code : null} />
      </main>
    </>
  );
}
