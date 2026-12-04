"use client";

import { useState } from "react";
import Link from "next/link";
import { PLANS, PLAN_PRICES } from "@/lib/curriculum/seed-data";
import { planAudienceLabel } from "@/lib/entitlements";
import { CURRENCIES, formatPrice } from "@/lib/money";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { Minus } from "@phosphor-icons/react/dist/csr/Minus";


type Cell = string | boolean;
const COMPARISON: { feature: string; free: Cell; premium: Cell; school: Cell }[] = [
  { feature: "Who it's for", free: "One learner", premium: "Individual: 1 learner · Family: up to 4", school: "Every learner in a teacher's classes" },
  { feature: "Account, sign-in and child profiles", free: true, premium: true, school: true },
  { feature: "Panda study buddy", free: true, premium: true, school: true },
  { feature: "Full multilingual support (all available languages)", free: true, premium: true, school: true },
  { feature: "Learning materials and quizzes", free: "First 2 topics per subject", premium: "Full library", school: "Full library" },
  { feature: "Progress tracking", free: "Basic", premium: "Detailed reports", school: "Detailed reports + class reports" },
  { feature: "AI learning help (explain again, hints)", free: "3 per day", premium: "Unlimited", school: "Unlimited" },
  { feature: "Ask the panda questions about a topic", free: false, premium: true, school: true },
  { feature: "Learning recommendations", free: "Next topic", premium: "Adaptive (practise weak topics first)", school: "Adaptive" },
  { feature: "Offline lessons", free: true, premium: true, school: true },
];

const CURRENCY_LABEL: Record<string, string> = { NGN: "₦ Naira", USD: "US$ (Somalia)", TZS: "TZ Shilling", RWF: "RW Franc", SZL: "E Lilangeni" };

const HIGHLIGHTS: Record<string, string[]> = {
  free: ["Selected lessons & quizzes", "3 AI helps a day", "Basic progress tracking"],
  individual: ["Full lesson library", "Unlimited AI help", "Detailed parent reports"],
  family: ["Full lesson library", "Unlimited AI help", "Detailed reports for each child"],
  school: ["Premium for every linked learner", "Unlimited AI help", "Class learning reports"],
};

export function PlanGrid({
  initialCurrency = "NGN",
  mode = "browse",
  audience,
  currentPlan,
}: {
  initialCurrency?: string;
  mode?: "browse" | "choose";
  /** In "choose" mode, only show the plans this account type can buy (Free is always shown to parents). */
  audience?: "parent" | "teacher";
  currentPlan?: string | null;
}) {
  const [currency, setCurrency] = useState(initialCurrency);
  const plans = audience ? PLANS.filter((p) => p.audience === audience) : PLANS;
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <span id="currency-label" className="eyebrow">Prices in</span>
        <div role="radiogroup" aria-labelledby="currency-label" className="inline-flex flex-wrap gap-1 rounded-2xl border border-line bg-raised p-1">
          {CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === currency}
              onClick={() => setCurrency(c)}
              className={`min-h-10 rounded-xl px-3.5 text-sm font-extrabold transition-[background-color,color,box-shadow] duration-200 ease-out ${
                c === currency ? "bg-card text-ink shadow-[var(--cb-shadow)]" : "text-muted hover:text-ink"
              }`}
            >
              {CURRENCY_LABEL[c]}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid items-stretch gap-4 md:grid-cols-2 ${plans.length >= 4 ? "lg:grid-cols-4" : plans.length === 3 ? "lg:grid-cols-3" : ""}`}>
        {plans.map((p) => {
          const free = p.tier === "free";
          const school = p.kind === "school";
          const featured = p.code === "family";
          const price = PLAN_PRICES[p.code][currency];
          const isCurrent = currentPlan === p.code;
          const signupHref = school ? `/signup?role=teacher&plan=${p.code}` : free ? "/signup?role=parent" : `/signup?role=parent&plan=${p.code}`;
          return (
            <article
              key={p.code}
              className={`relative flex flex-col rounded-[1.75rem] border-2 bg-card p-6 transition-transform duration-200 ease-out ${
                featured ? "border-maroon-ink lg:-translate-y-2" : "border-line"
              }`}
              data-press style={{ "--depth": "6px", "--edge": featured ? "var(--cb-maroon-edge)" : "var(--cb-line)" } as React.CSSProperties}
            >
              {featured && (
                <span className="absolute -top-3.5 left-6 rounded-full bg-maroon px-3 py-1 text-[11px] font-extrabold tracking-[0.12em] text-white uppercase">
                  Best for families
                </span>
              )}
              <span className={`eyebrow ${free ? "text-green-ink" : school ? "text-brown-ink" : "text-gold-ink"}`}>
                {free ? "Free forever" : school ? "For schools" : "Premium"}
              </span>
              <h3 className="mt-2 text-2xl font-black">{p.name}</h3>
              <p className="text-sm text-muted">{planAudienceLabel(p)}</p>
              <div className="my-6 flex items-baseline gap-1">
                <span className="text-4xl font-black tracking-tight tabular-nums">{free ? "₦0" : formatPrice(price, currency)}</span>
                <span className="text-sm font-bold text-muted">/month</span>
              </div>
              <ul className="mb-7 space-y-2.5 text-sm">
                {["All languages included", "Panda study buddy", ...(HIGHLIGHTS[p.code] ?? [])].map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-px shrink-0 text-green-ink" aria-hidden />
                    {h}
                  </li>
                ))}
              </ul>
              <div className="mt-auto">
                {mode === "choose" ? (
                  isCurrent ? (
                    <span className="btn-ghost w-full cursor-default">Current plan</span>
                  ) : free ? (
                    <p className="text-center text-sm text-muted">You return to Free if a paid plan ends</p>
                  ) : (
                    <Link href={`/subscribe/checkout?plan=${p.code}&currency=${currency}`} className={`${featured ? "btn-primary" : "btn-ghost"} w-full`}>
                      Choose {p.name}
                    </Link>
                  )
                ) : (
                  <Link href={signupHref} className={`${featured ? "btn-primary" : free ? "btn-green" : "btn-ghost"} w-full`}>
                    {free ? "Start for free" : "Get started"}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {currency !== "NGN" && (
        <p className="mt-4 text-xs text-muted">Prices in {currency} are approximate conversions from the Naira price and will be updated before launch.</p>
      )}

      <div className="card mt-14 overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="px-6 pt-6 pb-2 text-left text-xl font-black">Compare plans</caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="px-6 py-3 eyebrow">Feature</th>
              <th scope="col" className="px-4 py-3 eyebrow">Free</th>
              <th scope="col" className="px-4 py-3 eyebrow">Individual &amp; Family</th>
              <th scope="col" className="px-4 py-3 eyebrow">School</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((row) => (
              <tr key={row.feature} className="border-t border-line first:border-t-0">
                <th scope="row" className="px-6 py-3.5 font-bold">{row.feature}</th>
                {[row.free, row.premium, row.school].map((v, i) => (
                  <td key={i} className="px-4 py-3.5 text-muted">
                    {v === true ? (
                      <CheckCircle size={20} weight="fill" className="text-green-ink" aria-label="Included" />
                    ) : v === false ? (
                      <Minus size={20} className="text-line-strong" aria-label="Not included" />
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
