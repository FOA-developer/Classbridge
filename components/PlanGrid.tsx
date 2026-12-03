"use client";

import { useState } from "react";
import Link from "next/link";
import { PLANS, PLAN_PRICES } from "@/lib/curriculum/seed-data";
import { planAudienceLabel } from "@/lib/entitlements";
import { CURRENCIES, formatPrice } from "@/lib/money";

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
  free: ["✓ Selected lessons & quizzes", "✓ 3 AI helps a day", "✓ Basic progress tracking"],
  individual: ["✓ Full lesson library", "✓ Unlimited AI help", "✓ Detailed parent reports"],
  family: ["✓ Full lesson library", "✓ Unlimited AI help", "✓ Detailed reports for each child"],
  school: ["✓ Premium for every linked learner", "✓ Unlimited AI help", "✓ Class learning reports"],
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
      <div className="mb-6 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Currency">
        <span className="text-sm font-bold text-muted">Show prices in:</span>
        {CURRENCIES.map((c) => (
          <button
            key={c}
            role="radio"
            aria-checked={c === currency}
            onClick={() => setCurrency(c)}
            className={`chip px-3 py-1.5 text-sm ${c === currency ? "bg-maroon text-white" : "bg-white text-ink ring-1 ring-line"}`}
          >
            {CURRENCY_LABEL[c]}
          </button>
        ))}
      </div>

      <div className={`grid gap-4 md:grid-cols-2 ${plans.length >= 4 ? "lg:grid-cols-4" : plans.length === 3 ? "lg:grid-cols-3" : ""}`}>
        {plans.map((p) => {
          const free = p.tier === "free";
          const school = p.kind === "school";
          const price = PLAN_PRICES[p.code][currency];
          const isCurrent = currentPlan === p.code;
          const signupHref = school ? `/signup?role=teacher&plan=${p.code}` : free ? "/signup?role=parent" : `/signup?role=parent&plan=${p.code}`;
          return (
            <div key={p.code} className={`card flex flex-col ${free ? "" : "border-2 border-gold"}`}>
              <div className="flex items-center justify-between">
                <span className={`chip ${free ? "bg-green-soft text-green" : "bg-gold-soft text-brown"}`}>
                  {free ? "Free" : school ? "For schools" : "Premium"}
                </span>
                {p.code === "family" && <span className="chip bg-maroon text-white">Best for families</span>}
              </div>
              <h3 className="mt-3 text-xl font-extrabold">{p.name}</h3>
              <p className="text-sm text-muted">{planAudienceLabel(p)}</p>
              <div className="my-4">
                {free ? (
                  <span className="text-3xl font-black">Free</span>
                ) : (
                  <>
                    <span className="text-3xl font-black">{formatPrice(price, currency)}</span>
                    <span className="text-muted"> /month</span>
                  </>
                )}
              </div>
              <ul className="mb-5 space-y-1 text-sm">
                <li>✓ All languages included</li>
                <li>✓ Panda study buddy</li>
                {HIGHLIGHTS[p.code]?.map((h) => <li key={h}>{h}</li>)}
              </ul>
              <div className="mt-auto">
                {mode === "choose" ? (
                  isCurrent ? (
                    <span className="btn-ghost w-full cursor-default">Current plan</span>
                  ) : free ? (
                    <span className="block text-center text-sm text-muted">You return to Free if a paid plan ends</span>
                  ) : (
                    <Link href={`/subscribe/checkout?plan=${p.code}&currency=${currency}`} className="btn-primary w-full">
                      Choose {p.name}
                    </Link>
                  )
                ) : (
                  <Link href={signupHref} className={`${free ? "btn-green" : "btn-primary"} w-full`}>
                    {free ? "Start for free" : "Get started"}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {currency !== "NGN" && (
        <p className="mt-3 text-xs text-muted">
          Prices in {currency} are approximate conversions from the Naira price and will be updated before launch.
        </p>
      )}

      <div className="card mt-8 overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Free, Premium and School feature comparison</caption>
          <thead className="bg-brown-soft">
            <tr>
              <th className="px-4 py-3">Feature</th>
              <th className="px-4 py-3">Free</th>
              <th className="px-4 py-3">Individual &amp; Family</th>
              <th className="px-4 py-3">School</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((row) => (
              <tr key={row.feature} className="border-t border-line">
                <td className="px-4 py-3 font-semibold">{row.feature}</td>
                {[row.free, row.premium, row.school].map((v, i) => (
                  <td key={i} className="px-4 py-3">
                    {v === true ? <span className="font-bold text-green">✓</span> : v === false ? <span className="text-muted">—</span> : v}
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
