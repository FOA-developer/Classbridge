import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { PlanGrid } from "@/components/PlanGrid";
import { requireSession } from "@/lib/session";
import { currencyForCountry, formatPrice } from "@/lib/money";
import { PLANS } from "@/lib/curriculum/seed-data";

export const metadata: Metadata = { title: "Plans" };

export default async function SubscribePage() {
  const s = await requireSession();
  const teacher = s.account.role === "teacher";
  const sub = s.subscription;
  const paidPlan = sub ? PLANS.find((p) => p.code === sub.plan_code && p.tier === "premium") : null;
  const active = s.tier === "premium";
  const home = teacher ? "/teacher" : "/profiles";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        {sub && paidPlan ? (
          <div className={`card mb-8 flex flex-wrap items-center justify-between gap-4 ${active ? "border-green" : "border-maroon-ink"}`}>
            <div>
              <div className="text-sm font-bold text-muted">Your plan</div>
              <div className="text-2xl font-black">{paidPlan.name}</div>
              <div className="text-sm">
                {active ? (
                  <>Active · renews or expires on <strong>{new Date(sub.current_period_end).toLocaleDateString()}</strong></>
                ) : (
                  <span className="font-bold text-maroon-ink">
                    Ended on {new Date(sub.current_period_end).toLocaleDateString()}. You&apos;re on the Free plan until you renew.
                  </span>
                )}{" "}
                · {formatPrice(Number(sub.amount), sub.currency)}/month
              </div>
            </div>
            <div className="flex gap-2">
              <Link className="btn-green" href={`/subscribe/checkout?plan=${sub.plan_code}&currency=${sub.currency}`}>Renew</Link>
              <Link className="btn-ghost" href={home}>Continue</Link>
            </div>
          </div>
        ) : (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-[2rem] leading-tight font-black md:text-[2.5rem]">{teacher ? "School plan" : "You're on the Free plan"}</h1>
              <p className="mt-1 text-muted">
                {teacher
                  ? "ClassBridge is free for teachers. Add the School plan to give every learner in your classes full Premium access."
                  : "Keep learning for free, or upgrade to unlock the full library, unlimited AI help and detailed reports."}
              </p>
            </div>
            <Link className="btn-ghost" href={home}>{teacher ? "Back to classes" : "Continue on Free"}</Link>
          </div>
        )}
        <PlanGrid
          mode="choose"
          audience={teacher ? "teacher" : "parent"}
          initialCurrency={sub?.currency ?? currencyForCountry(s.account.country_code)}
          currentPlan={active ? sub?.plan_code : "free"}
        />
      </main>
    </>
  );
}
