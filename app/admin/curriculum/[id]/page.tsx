import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { WarningCircle } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { requireAdmin } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { PandaLoader } from "@/components/panda/PandaLoader";
import type { CurriculumImport, ImportItem } from "@/lib/data/curriculum-import";
import { deleteImportAction, publishImportAction, retryImportAction } from "../actions";
import { AutoRefresh } from "./AutoRefresh";

export const metadata: Metadata = { title: "Review curriculum" };
export const dynamic = "force-dynamic";

export default async function ReviewImport({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ published?: string; error?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const db = createServiceClient();
  const { data: imp } = await db.from("curriculum_imports").select("*").eq("id", id).maybeSingle<CurriculumImport>();
  if (!imp) notFound();
  const [{ data: country }, { data: levels }] = await Promise.all([
    db.from("countries").select("name, curriculum_name").eq("code", imp.country_code).single(),
    db.from("levels").select("id, name").eq("country_code", imp.country_code).order("sort"),
  ]);
  const levelName = new Map((levels ?? []).map((l) => [l.id as string, l.name as string]));
  const levelOrder = new Map((levels ?? []).map((l, i) => [l.id as string, i]));

  // Group by the AI's (subject, class); unmatched classes come last.
  const groups = new Map<string, { subject: string; level_id: string; items: ImportItem[] }>();
  for (const it of imp.extracted ?? []) {
    const key = `${it.subject}|${it.level_id}`;
    const g = groups.get(key) ?? { subject: it.subject, level_id: it.level_id, items: [] };
    g.items.push(it);
    groups.set(key, g);
  }
  const sorted = [...groups.entries()].sort(
    ([, a], [, b]) => (levelOrder.get(a.level_id) ?? 999) - (levelOrder.get(b.level_id) ?? 999) || a.subject.localeCompare(b.subject),
  );
  const unmatched = sorted.filter(([, g]) => !g.level_id).reduce((n, [, g]) => n + g.items.length, 0);

  return (
    <main className="space-y-6">
      <Link href="/admin/curriculum" className="btn-text -ml-3">
        <ArrowLeft size={18} weight="bold" aria-hidden /> All uploads
      </Link>
      <div>
        <p className="eyebrow">{country?.name} · {country?.curriculum_name}</p>
        <h1 className="mt-1 text-[1.75rem] leading-tight font-black break-words">{imp.file_name}</h1>
        <p className="text-muted">
          {imp.pages ? `${imp.pages} pages · ` : ""}
          {imp.extracted?.length ?? 0} topics found
        </p>
      </div>

      {sp.published && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-green-soft px-4 py-3 font-bold text-green-ink">
          <CheckCircle size={22} weight="fill" aria-hidden /> Published {sp.published} topics as the official {country?.name} curriculum.
        </p>
      )}
      {sp.error && (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-maroon-soft px-4 py-3 font-bold text-maroon-ink">
          <WarningCircle size={22} weight="fill" aria-hidden /> {sp.error}
        </p>
      )}

      {imp.status === "processing" && (
        <section className="card grid place-items-center py-10 text-center">
          <AutoRefresh />
          <PandaLoader size={170} message="Reading the curriculum… long documents can take a few minutes." />
          <p className="mt-2 text-sm text-muted">{imp.extracted?.length ?? 0} topics found so far. This page updates by itself.</p>
        </section>
      )}

      {imp.status === "failed" && (
        <section className="card space-y-3">
          <p className="flex items-start gap-2 font-bold text-maroon-ink">
            <WarningCircle size={22} weight="fill" className="mt-px shrink-0" aria-hidden /> {imp.error ?? "Reading this document failed."}
          </p>
          <div className="flex flex-wrap gap-2">
            <form action={retryImportAction}>
              <input type="hidden" name="import_id" value={imp.id} />
              <button className="btn-primary">Try again</button>
            </form>
            <form action={deleteImportAction}>
              <input type="hidden" name="import_id" value={imp.id} />
              <button className="btn-ghost">Delete upload</button>
            </form>
          </div>
        </section>
      )}

      {imp.status === "published" && (
        <section className="card">
          <p className="font-bold text-green-ink">
            This curriculum is live for {country?.name}
            {imp.published_at ? ` since ${new Date(imp.published_at).toLocaleDateString()}` : ""}. Children in these classes now see these topics, and teachers can add notes to them.
          </p>
        </section>
      )}

      {imp.status === "ready" && (
        <form action={publishImportAction} className="space-y-5">
          <input type="hidden" name="import_id" value={imp.id} />
          <input type="hidden" name="all_ids" value={(imp.extracted ?? []).map((i) => i.id).join(",")} />
          <div className="rounded-2xl bg-gold-soft px-4 py-3 text-sm text-gold-ink">
            <strong>Check before publishing.</strong> Fix a class, subject or topic title if the AI got it wrong (click a title to edit it), untick anything that isn&apos;t a real topic, and untick a
            whole group to leave it out. Publishing <strong>replaces</strong> the current topics for each class and subject you publish (old ones are kept in the
            background so children&apos;s past progress isn&apos;t lost).
            {unmatched > 0 && <> {unmatched} topics couldn&apos;t be matched to a {country?.name} class: choose a class for them or leave them unticked.</>}
          </div>

          {sorted.map(([key, g]) => {
            const terms = [...new Set(g.items.map((i) => i.term))].sort();
            return (
              <fieldset key={key} className="card space-y-4">
                <legend className="sr-only">{g.subject} · {levelName.get(g.level_id) ?? "Unmatched class"}</legend>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="flex min-h-11 items-center gap-2 font-black">
                    <input type="checkbox" name={`g:${key}:include`} defaultChecked={Boolean(g.level_id)} className="h-5 w-5 accent-[var(--cb-maroon)]" />
                    Publish
                  </label>
                  <div className="min-w-48 flex-1">
                    <label className="label" htmlFor={`s-${key}`}>Subject</label>
                    <input id={`s-${key}`} name={`g:${key}:subject`} defaultValue={g.subject} className="input py-2" maxLength={60} />
                  </div>
                  <div className="min-w-48 flex-1">
                    <label className="label" htmlFor={`l-${key}`}>Class</label>
                    <select id={`l-${key}`} name={`g:${key}:level`} defaultValue={g.level_id} className="input py-2">
                      <option value="">Choose a class…</option>
                      {(levels ?? []).map((l) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </div>
                  <span className="chip bg-raised px-3 py-1 text-muted">{g.items.length} topics</span>
                </div>
                {terms.map((term) => (
                  <div key={term}>
                    <p className="eyebrow mb-1.5">Term {term}</p>
                    <ul className="divide-y divide-line rounded-2xl border border-line">
                      {g.items
                        .filter((i) => i.term === term)
                        .map((i) => (
                          <li key={i.id}>
                            <div className="flex items-start gap-3 px-3 py-2.5">
                              <input type="checkbox" name={`keep:${i.id}`} defaultChecked aria-label={`Publish ${i.title}`} className="mt-2.5 h-4 w-4 shrink-0 accent-[var(--cb-maroon)]" />
                              <span className="min-w-0 flex-1">
                                <label className="sr-only" htmlFor={`t-${i.id}`}>Topic title</label>
                                <input id={`t-${i.id}`} name={`title:${i.id}`} defaultValue={i.title} maxLength={160} className="w-full rounded-xl border border-transparent bg-transparent px-2 py-1 font-bold transition-colors duration-150 hover:border-line focus:border-maroon-ink focus:bg-card focus:outline-none" />
                                {i.objectives.length > 0 && <span className="block px-2 text-xs text-muted">{i.objectives.join(" · ")}</span>}
                              </span>
                            </div>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </fieldset>
            );
          })}

          <div className="sticky bottom-24 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border-2 border-line bg-card p-4 shadow-[var(--cb-shadow-lift)] lg:bottom-4">
            <p className="text-sm text-muted">Publishing makes these the official {country?.name} topics for every child in these classes.</p>
            <button className="btn-primary">Publish as official curriculum</button>
          </div>
        </form>
      )}
    </main>
  );
}
