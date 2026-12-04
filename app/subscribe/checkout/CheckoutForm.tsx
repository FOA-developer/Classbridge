"use client";

import { useActionState } from "react";
import { checkoutAction } from "../actions";

export function CheckoutForm({ plan, currency, label }: { plan: string; currency: string; label: string }) {
  const [state, action, pending] = useActionState(checkoutAction, undefined);
  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="currency" value={currency} />
      <fieldset className="space-y-2" aria-describedby="sim-note">
        <legend className="label">Payment method (demo)</legend>
        {["Card", "Bank transfer", "Mobile money"].map((m, i) => (
          <label key={m} className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-card px-4 py-3 font-semibold has-[:checked]:border-maroon-ink">
            <input type="radio" name="method" value={m} defaultChecked={i === 0} /> {m}
          </label>
        ))}
        <p id="sim-note" className="text-xs text-muted">No payment details are collected in this prototype.</p>
      </fieldset>
      {state?.error && <p role="alert" className="rounded-2xl bg-maroon-soft px-4 py-3 text-sm font-bold text-maroon-ink">{state.error}</p>}
      <button className="btn-primary w-full text-lg" disabled={pending}>{pending ? "Processing…" : label}</button>
    </form>
  );
}
