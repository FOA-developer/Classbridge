"use client";

import { useActionState, useState } from "react";
import { createClassAction } from "./actions";

export function CreateClassForm({
  countries,
  levels,
  subjects,
  defaultCountry,
}: {
  countries: { code: string; name: string; curriculum_name: string }[];
  levels: { id: string; country_code: string; name: string }[];
  subjects: { id: string; name: string }[];
  defaultCountry: string;
}) {
  const [state, action, pending] = useActionState(createClassAction, undefined);
  const [country, setCountry] = useState(defaultCountry);
  const framework = countries.find((c) => c.code === country)?.curriculum_name;
  return (
    <form action={action} className="mt-3 space-y-3">
      <div>
        <label className="label" htmlFor="name">Class name</label>
        <input id="name" name="name" className="input" placeholder="e.g. Primary 4 Maths…" required />
      </div>
      <div>
        <label className="label" htmlFor="country_code">Curriculum framework</label>
        <select id="country_code" name="country_code" className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
        <p className="mt-1 text-xs text-muted">{framework}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="level_id">Class level</label>
          <select id="level_id" name="level_id" className="input" key={country}>
            {levels.filter((l) => l.country_code === country).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="subject_id">Subject</label>
          <select id="subject_id" name="subject_id" className="input">
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm font-bold text-maroon-ink">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create class & get code"}</button>
    </form>
  );
}
