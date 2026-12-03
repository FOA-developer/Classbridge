"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { completeOnboardingAction, signInAction, signUpAction, type FormState } from "./actions";
import { COUNTRIES } from "@/lib/curriculum/seed-data";

function Alert({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error) return <p role="alert" className="rounded-2xl bg-maroon-soft px-4 py-3 text-sm font-bold text-maroon">{state.error}</p>;
  if (state.message) return <p role="status" className="rounded-2xl bg-green-soft px-4 py-3 text-sm font-bold text-green">{state.message}</p>;
  return null;
}

function RolePicker({ role, setRole }: { role: string; setRole: (r: "parent" | "teacher") => void }) {
  return (
    <fieldset>
      <legend className="label">I am a…</legend>
      <div className="grid grid-cols-2 gap-2">
        {(["parent", "teacher"] as const).map((r) => (
          <label key={r} className={`cursor-pointer rounded-2xl border-2 p-3 text-center font-bold ${role === r ? "border-maroon bg-maroon-soft text-maroon" : "border-line bg-white"}`}>
            <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
            {r === "parent" ? "👨‍👩‍👧 Parent / guardian" : "🧑🏾‍🏫 Teacher"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function CountrySelect() {
  return (
    <div>
      <label className="label" htmlFor="country">Country</label>
      <select id="country" name="country" className="input" defaultValue="NG">
        {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </select>
    </div>
  );
}

export function SignUpForm({ initialRole, plan }: { initialRole: "parent" | "teacher"; plan?: string }) {
  const [state, action, pending] = useActionState(signUpAction, undefined);
  const [role, setRole] = useState(initialRole);
  return (
    <form action={action} className="space-y-4">
      {plan && <input type="hidden" name="plan" value={plan} />}
      <RolePicker role={role} setRole={setRole} />
      <div>
        <label className="label" htmlFor="name">{role === "parent" ? "Your name (parent or guardian)" : "Your name"}</label>
        <input id="name" name="name" className="input" autoComplete="name" required />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required />
      </div>
      <CountrySelect />
      {role === "parent" && (
        <p className="text-xs text-muted">
          Only adults create accounts. You&apos;ll add your children&apos;s profiles next, and you stay in control of their information.
        </p>
      )}
      <Alert state={state} />
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
      <p className="text-center text-sm text-muted">Already have an account? <Link className="font-bold text-maroon" href="/login">Sign in</Link></p>
    </form>
  );
}

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signInAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <Alert state={state} />
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p className="text-center text-sm text-muted">New to ClassBridge? <Link className="font-bold text-maroon" href="/signup">Create an account</Link></p>
    </form>
  );
}

export function OnboardingForm({ name, role }: { name: string; role: "parent" | "teacher" }) {
  const [state, action, pending] = useActionState(completeOnboardingAction, undefined);
  const [r, setR] = useState(role);
  return (
    <form action={action} className="space-y-4">
      <RolePicker role={r} setRole={setR} />
      <div>
        <label className="label" htmlFor="name">Your name</label>
        <input id="name" name="name" className="input" defaultValue={name} required />
      </div>
      <CountrySelect />
      <Alert state={state} />
      <button className="btn-primary w-full" disabled={pending}>Continue</button>
    </form>
  );
}
