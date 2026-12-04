"use client";

import { GlobeHemisphereEast } from "@phosphor-icons/react/dist/csr/GlobeHemisphereEast";
import { useActionState, useState } from "react";
import { createCurriculumAction } from "../actions";

export function NewCurriculumForm({
  countries,
  levels,
  subjects,
  classes,
  defaults,
}: {
  countries: { code: string; name: string; curriculum_name: string }[];
  levels: { id: string; country_code: string; name: string }[];
  subjects: { id: string; name: string }[];
  classes: { id: string; name: string }[];
  defaults: { country: string; level?: string; subject?: string; classId?: string; title?: string };
}) {
  const [state, action, pending] = useActionState(createCurriculumAction, undefined);
  const [country, setCountry] = useState(defaults.country);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="title">Curriculum title</label>
        <input id="title" name="title" className="input" defaultValue={defaults.title} placeholder="e.g. Primary 4 Maths: Unity Primary scheme of work…" required />
      </div>
      <div>
        <label className="label" htmlFor="description">Short description (optional)</label>
        <textarea id="description" name="description" rows={3} className="input" placeholder="What it covers and who it's for…" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="country_code">Country</label>
          <select id="country_code" name="country_code" className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="level_id">Class level</label>
          <select id="level_id" name="level_id" className="input" key={country} defaultValue={defaults.level}>
            {levels.filter((l) => l.country_code === country).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="subject_id">Subject</label>
          <select id="subject_id" name="subject_id" className="input" defaultValue={defaults.subject}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      {classes.length > 0 && (
        <div>
          <label className="label" htmlFor="class_id">Link to one of your classes (optional)</label>
          <select id="class_id" name="class_id" className="input" defaultValue={defaults.classId ?? ""}>
            <option value="">Not linked to a class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <p className="mt-1 text-xs text-muted">Learners in a linked class get this curriculum automatically. Everyone else can add it from your teacher page.</p>
        </div>
      )}
      <p className="rounded-2xl bg-green-soft px-4 py-3 text-sm text-green-ink">
        <GlobeHemisphereEast size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Published curricula and materials are visible to every ClassBridge user. Don&apos;t include learners&apos; personal information.
      </p>
      {state?.error && <p role="alert" className="text-sm font-bold text-maroon-ink">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create curriculum"}</button>
    </form>
  );
}
