"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { completeOnboardingAction, signInAction, signUpAction, type FormState } from "./actions";
import { COUNTRIES } from "@/lib/curriculum/seed-data";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/csr/ChalkboardTeacher";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { Circle } from "@phosphor-icons/react/dist/csr/Circle";
import { UsersThree } from "@phosphor-icons/react/dist/csr/UsersThree";
import { WarningCircle } from "@phosphor-icons/react/dist/csr/WarningCircle";

function Alert({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error)
    return (
      <p role="alert" className="animate-pop flex items-start gap-2 rounded-2xl bg-maroon-soft px-4 py-3 text-sm font-bold text-maroon-ink">
        <WarningCircle size={20} weight="fill" className="mt-px shrink-0" aria-hidden /> {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="animate-pop flex items-start gap-2 rounded-2xl bg-green-soft px-4 py-3 text-sm font-bold text-green-ink">
        <CheckCircle size={20} weight="fill" className="mt-px shrink-0" aria-hidden /> {state.message}
      </p>
    );
  return null;
}

function RolePicker({ role, setRole }: { role: string; setRole: (r: "parent" | "teacher") => void }) {
  return (
    <fieldset>
      <legend className="label">I am a…</legend>
      <div className="grid grid-cols-2 gap-3">
        {(["parent", "teacher"] as const).map((r) => {
          const on = role === r;
          const Ico = r === "parent" ? UsersThree : ChalkboardTeacher;
          return (
            <label
              key={r}
              className={`relative flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 px-3 pt-4 pb-3 text-center text-sm font-extrabold transition-[border-color,background-color,transform] duration-150 ease-out active:scale-[0.97] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${
                on ? "border-maroon-ink bg-maroon-soft text-maroon-ink" : "border-line bg-card text-ink hover:border-line-strong"
              }`}
              data-press style={{ "--depth": "4px", "--edge": on ? "var(--cb-maroon-ink)" : "var(--cb-line)" } as React.CSSProperties}
            >
              <input type="radio" name="role" value={r} checked={on} onChange={() => setRole(r)} className="sr-only" />
              <span className="absolute top-2 right-2" aria-hidden>
                {on ? <CheckCircle size={20} weight="fill" /> : <Circle size={20} className="text-line-strong" />}
              </span>
              <Ico size={34} weight="duotone" aria-hidden />
              {r === "parent" ? "Parent / guardian" : "Teacher"}
            </label>
          );
        })}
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
        <input id="email" name="email" type="email" className="input" autoComplete="email" spellCheck={false} autoCapitalize="none" required />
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
        <input id="email" name="email" type="email" className="input" autoComplete="email" spellCheck={false} autoCapitalize="none" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <Alert state={state} />
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <div className="flex items-center gap-3 pt-2 text-xs font-extrabold tracking-[0.14em] text-muted uppercase" aria-hidden>
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <Link href="/signup" className="btn-ghost w-full">Create a free account</Link>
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
