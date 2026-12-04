"use client";

import { useState } from "react";
import { updateLearnerSettingsAction } from "../actions";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { GlobeHemisphereEast } from "@phosphor-icons/react/dist/csr/GlobeHemisphereEast";
import { Translate } from "@phosphor-icons/react/dist/csr/Translate";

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

  const tile = (on: boolean, disabled = false) =>
    `relative flex min-h-14 flex-col justify-center rounded-2xl border-2 px-4 py-3 transition-[border-color,background-color,transform] duration-150 ease-out has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${
      disabled ? "cursor-not-allowed border-line bg-raised text-muted" : on ? "cursor-pointer border-maroon-ink bg-maroon-soft text-maroon-ink active:scale-[0.98]" : "cursor-pointer border-line bg-card hover:border-line-strong active:scale-[0.98]"
    }`;

  return (
    <form action={updateLearnerSettingsAction} className="mt-8 space-y-10">
      <fieldset>
        <legend className="flex w-full items-center gap-2 border-b border-line pb-3 text-xl font-black">
          <Translate size={24} weight="duotone" className="text-maroon-ink" aria-hidden /> {labels.chooseLanguage}
        </legend>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {languages.map((l) => {
            const planned = l.status === "planned";
            const on = lang === l.code;
            return (
              <label key={l.code} className={`${tile(on, planned)} text-center`} data-press style={planned ? undefined : ({ "--depth": "4px", "--edge": on ? "var(--cb-maroon-ink)" : "var(--cb-line)" } as React.CSSProperties)}>
                <input type="radio" name="language_code" value={l.code} checked={on} disabled={planned} onChange={() => setLang(l.code)} className="sr-only" />
                <span className="font-extrabold">{l.native_name}</span>
                {(planned || l.status === "beta") && <span className="text-[11px] font-bold tracking-wide uppercase opacity-80">{planned ? "coming soon" : labels.beta}</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="flex w-full items-center gap-2 border-b border-line pb-3 text-xl font-black">
          <GlobeHemisphereEast size={24} weight="duotone" className="text-green-ink" aria-hidden /> {labels.chooseRegion}
        </legend>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {countries.map((c) => {
            const on = country === c.code;
            return (
              <label key={c.code} className={tile(on)} data-press style={{ "--depth": "4px", "--edge": on ? "var(--cb-maroon-ink)" : "var(--cb-line)" } as React.CSSProperties}>
                <input type="radio" name="country_code" value={c.code} checked={on} onChange={() => setCountry(c.code)} className="sr-only" />
                {on && <CheckCircle size={20} weight="fill" className="absolute top-3 right-3" aria-hidden />}
                <span className="block pr-6 font-extrabold">{c.name}</span>
                <span className={`block text-xs ${on ? "opacity-80" : "text-muted"}`}>{c.curriculum_name}</span>
              </label>
            );
          })}
        </div>
        <div className="mt-6">
          <label className="label" htmlFor="level_id">{labels.level}</label>
          <select id="level_id" name="level_id" className="input" key={country} defaultValue={defaultLevel}>
            {countryLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </fieldset>

      <button className="btn-primary w-full">{labels.save}</button>
    </form>
  );
}
