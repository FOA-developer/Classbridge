"use client";

import { useActionState, useState } from "react";
import { createChildAction } from "../actions";

type Country = { code: string; name: string };
type Level = { id: string; country_code: string; name: string };
type Language = { code: string; name: string; native_name: string; status: string };

export function ChildForm({ countries, levels, languages, defaultCountry }: { countries: Country[]; levels: Level[]; languages: Language[]; defaultCountry: string }) {
  const [state, action, pending] = useActionState(createChildAction, undefined);
  const [country, setCountry] = useState(defaultCountry);
  const [language, setLanguage] = useState("en");
  const countryLevels = levels.filter((l) => l.country_code === country);

  return (
    <form action={action} className="mt-5 space-y-4">
      <div>
        <label className="label" htmlFor="display_name">Child&apos;s first name or nickname</label>
        <input id="display_name" name="display_name" className="input" maxLength={40} required autoComplete="off" />
        <p className="mt-1 text-xs text-muted">A first name or nickname is enough. Don&apos;t use a full name.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="country_code">Curriculum country</label>
          <select id="country_code" name="country_code" className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="level_id">Class</label>
          <select id="level_id" name="level_id" className="input" key={country} defaultValue={countryLevels[3]?.id ?? countryLevels[0]?.id}>
            {countryLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </div>
      <fieldset>
        <legend className="label">Learning language</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {languages.map((l) => (
            <label key={l.code} className={`flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 px-3 py-2 text-center font-extrabold transition-[border-color,background-color,transform] duration-150 ease-out active:scale-[0.97] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${language === l.code ? "border-maroon-ink bg-maroon-soft text-maroon-ink" : "border-line bg-card hover:border-line-strong"}`}>
              <input type="radio" name="language_code" value={l.code} checked={language === l.code} onChange={() => setLanguage(l.code)} className="sr-only" />
              {l.native_name}
              {l.status === "beta" && <span className="block text-[10px] font-bold uppercase text-muted">beta</span>}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">Your child can change this any time. More languages are coming.</p>
      </fieldset>
      <div>
        <label className="label" htmlFor="school">School (optional)</label>
        <input id="school" name="school" className="input" maxLength={80} />
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-raised p-4 text-sm">
        <input type="checkbox" name="consent" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cb-maroon)]" required />
        <span>
          I am this child&apos;s parent or guardian and I agree to ClassBridge storing their profile and learning progress to personalise their
          learning. I can delete it at any time.
        </span>
      </label>
      {state?.error && <p role="alert" className="rounded-2xl bg-maroon-soft px-4 py-3 text-sm font-bold text-maroon-ink">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Saving…" : "Create profile"}</button>
    </form>
  );
}
