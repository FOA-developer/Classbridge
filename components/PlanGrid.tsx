"use client";

import { useState } from "react";
import Link from "next/link";
import { PLANS, PLAN_PRICES } from "@/lib/curriculum/seed-data";
import { CURRENCIES, formatPrice } from "@/lib/money";

const COMPARISON: { feature: string; basic: string | boolean; premium: string | boolean }[] = [
  { feature: "Account, sign-in and family profiles", basic: true, premium: true },
  { feature: "Panda study buddy", basic: true, premium: true },
  { feature: "Full multilingual support (all available languages)", basic: true, premium: true },
  { feature: "Learning materials and quizzes", basic: "First 2 topics per subject", premium: "Full library" },
  { feature: "Progress tracking", basic: "Basic", premium: "Detailed reports" },
  { feature: "AI learning help (explain again, hints)", basic: "3 per day", premium: "Unlimited" },
  { feature: "Ask the panda questions about a topic", basic: false, premium: true },
  { feature: "Learning recommendations", basic: "Next topic", premium: "Adaptive (practise weak topics first)" },
  { feature: "Offline lessons", basic: true, premium: true },
];

const CURRENCY_LABEL: Record<string, string> = { NGN: "₦ Naira", USD: "US$ (Somalia)", TZS: "TZ Shilling", RWF: "RW Franc", SZL: "E Lilangeni" };

export function PlanGrid({
  initialCurrency = "NGN",
  mode = "browse",
  currentPlan,
}: {
  initialCurrency?: string;
  mode?: "browse" | "choose";
  currentPlan?: string | null;
}) {
  const [currency, setCurrency] = useState(initialCurrency);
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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => {
          const premium = p.tier === "premium";
          const price = PLAN_PRICES[p.code][currency];
          const isCurrent = currentPlan === p.code;
          return (
            <div key={p.code} className={`card flex flex-col ${premium ? "border-2 border-gold" : ""}`}>
              <div className="flex items-center justify-between">
                <span className={`chip ${premium ? "bg-gold-soft text-brown" : "bg-green-soft text-green"}`}>{premium ? "Premium" : "Basic"}</span>
                {p.code === "premium_family" && <span className="chip bg-maroon text-white">Best for families</span>}
              </div>
              <h3 className="mt-3 text-xl font-extrabold">{p.name}</h3>
              <p className="text-sm text-muted">{p.kind === "family" ? `Up to ${p.max_children} children` : "One learner"}</p>
              <div className="my-4">
                <span className="text-3xl font-black">{formatPrice(price, currency)}</span>
                <span className="text-muted"> /month</span>
              </div>
              <ul className="mb-5 space-y-1 text-sm">
                <li>✓ All languages included</li>
                <li>✓ Panda study buddy</li>
                <li>{premium ? "✓ Full lesson library" : "✓ Selected lessons & quizzes"}</li>
                <li>{premium ? "✓ Unlimited AI help" : "✓ 3 AI helps a day"}</li>
                <li>{premium ? "✓ Detailed parent reports" : "✓ Basic progress tracking"}</li>
              </ul>
              <div className="mt-auto">
                {mode === "choose" ? (
                  isCurrent ? (
                    <span className="btn-ghost w-full cursor-default">Current plan</span>
                  ) : (
                    <Link href={`/subscribe/checkout?plan=${p.code}&currency=${currency}`} className={`${premium ? "btn-primary" : "btn-green"} w-full`}>
                      Choose {p.name}
                    </Link>
                  )
                ) : (
                  <Link href={`/signup?role=parent&plan=${p.code}`} className={`${premium ? "btn-primary" : "btn-green"} w-full`}>
                    Get started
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
        <table className="w-full min-w-[520px] text-left text-sm">
          <caption className="sr-only">Basic and Premium feature comparison</caption>
          <thead className="bg-brown-soft">
            <tr>
              <th className="px-4 py-3">Feature</th>
              <th className="px-4 py-3">Basic</th>
              <th className="px-4 py-3">Premium</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((row) => (
              <tr key={row.feature} className="border-t border-line">
                <td className="px-4 py-3 font-semibold">{row.feature}</td>
                {[row.basic, row.premium].map((v, i) => (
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
