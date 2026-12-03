"use client";

import { useState } from "react";
import { updateLearnerSettingsAction } from "../actions";

type Props = {
  child: { language_code: string; country_code: string; level_id: string };
  countries: { code: string; name: string; curriculum_name: string }[];
  levels: { id: string; country_code: string; name: string }[];
  languages: { code: string; native_name: string; name: string; status: string }[];
  labels: { chooseLanguage: string; chooseRegion: string; level: string; save: string; beta: string };
};

export function SettingsForm({ child, countries, levels, languages, labels }: Props) {
  const [lang, setLang] = useState(child.language_code);
  const [country, setCountry] = useState(child.country_code);
  const countryLevels = levels.filter((l) => l.country_code === country);
  // Keep the same class position when switching country so learners land on a comparable level.
  const currentIndex = Math.max(0, levels.filter((l) => l.country_code === child.country_code).findIndex((l) => l.id === child.level_id));
  const defaultLevel = country === child.country_code ? child.level_id : countryLevels[Math.min(currentIndex, countryLevels.length - 1)]?.id;

  return (
    <form action={updateLearnerSettingsAction} className="mt-6 space-y-6">
      <fieldset className="card">
        <legend className="px-1 text-lg font-extrabold">🗣️ {labels.chooseLanguage}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {languages.map((l) => {
            const planned = l.status === "planned";
            return (
              <label
                key={l.code}
                className={`rounded-2xl border-2 px-3 py-3 text-center font-bold ${planned ? "cursor-not-allowed border-line bg-paper text-muted" : lang === l.code ? "cursor-pointer border-maroon bg-maroon-soft text-maroon" : "cursor-pointer border-line bg-white"}`}
              >
                <input type="radio" name="language_code" value={l.code} checked={lang === l.code} disabled={planned} onChange={() => setLang(l.code)} className="sr-only" />
                {l.native_name}
                <span className="block text-[10px] font-bold uppercase">{planned ? "coming soon" : l.status === "beta" ? labels.beta : ""}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="card">
        <legend className="px-1 text-lg font-extrabold">🌍 {labels.chooseRegion}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {countries.map((c) => (
            <label key={c.code} className={`cursor-pointer rounded-2xl border-2 px-4 py-3 ${country === c.code ? "border-maroon bg-maroon-soft" : "border-line bg-white"}`}>
              <input type="radio" name="country_code" value={c.code} checked={country === c.code} onChange={() => setCountry(c.code)} className="sr-only" />
              <span className="block font-extrabold">{c.name}</span>
              <span className="block text-xs text-muted">{c.curriculum_name}</span>
            </label>
          ))}
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="level_id">{labels.level}</label>
          <select id="level_id" name="level_id" className="input" key={country} defaultValue={defaultLevel}>
            {countryLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </fieldset>

      <button className="btn-primary w-full text-lg">{labels.save}</button>
    </form>
  );
}
