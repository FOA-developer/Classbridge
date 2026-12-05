"use client";

import { useActionState, useState } from "react";
import { FilePdf } from "@phosphor-icons/react/dist/csr/FilePdf";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { WarningCircle } from "@phosphor-icons/react/dist/csr/WarningCircle";
import { uploadCurriculumAction } from "./actions";

export function UploadCurriculumForm({ countries }: { countries: { code: string; name: string; curriculum_name: string }[] }) {
  const [state, action, pending] = useActionState(uploadCurriculumAction, undefined);
  const [country, setCountry] = useState("");
  const [fileName, setFileName] = useState("");
  const chosen = countries.find((c) => c.code === country);
  return (
    <form action={action} className="space-y-5">
      <fieldset>
        <legend className="label">1. Which country is this curriculum for?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {countries.map((c) => (
            <label
              key={c.code}
              className={`flex min-h-12 cursor-pointer flex-col justify-center rounded-2xl border-2 px-4 py-2 transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${
                country === c.code ? "border-maroon-ink bg-maroon-soft text-maroon-ink" : "border-line bg-card hover:border-line-strong"
              }`}
            >
              <input type="radio" name="country_code" value={c.code} required checked={country === c.code} onChange={() => setCountry(c.code)} className="sr-only" />
              <span className="font-extrabold">{c.name}</span>
            </label>
          ))}
        </div>
        {chosen && <p className="mt-2 text-xs text-muted">Topics will only be matched to {chosen.name}&apos;s classes ({chosen.curriculum_name}).</p>}
      </fieldset>

      <div>
        <span className="label">2. Curriculum PDF (one or many classes, up to 50 MB)</span>
        <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-strong bg-raised px-4 py-6 text-center transition-colors duration-150 hover:border-maroon-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold">
          <FilePdf size={34} weight="duotone" className="text-maroon-ink" aria-hidden />
          <span className="font-bold">{fileName || "Choose a PDF"}</span>
          <span className="text-xs text-muted">Text-based PDFs work best (scanned photos of pages can&apos;t be read)</span>
          <input name="file" type="file" accept="application/pdf,.pdf" required className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} />
        </label>
      </div>

      {state?.error && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl bg-maroon-soft px-4 py-3 text-sm font-bold text-maroon-ink">
          <WarningCircle size={20} weight="fill" className="mt-px shrink-0" aria-hidden /> {state.error}
        </p>
      )}
      <button className="btn-primary w-full" disabled={pending || !country}>
        <UploadSimple size={18} weight="bold" aria-hidden /> {pending ? "Uploading…" : "Upload and read curriculum"}
      </button>
    </form>
  );
}
