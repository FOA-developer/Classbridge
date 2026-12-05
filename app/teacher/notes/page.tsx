import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { Paperclip } from "@phosphor-icons/react/dist/ssr/Paperclip";
import { requireTeacher } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { AutoSubmitSelect } from "./AutoSubmitSelect";
import { QuickNoteUpload } from "./QuickNoteUpload";

export const metadata: Metadata = { title: "Notes" };

/**
 * Teachers browse the OFFICIAL curriculum (country → class → subject) and add notes to its topics:
 * upload a PDF straight from the list, or open a topic to write a lesson and manage files.
 * Opens on the teacher's own first class.
 */
export default async function TeacherNotes({ searchParams }: { searchParams: Promise<{ country?: string; level?: string; subject?: string }> }) {
  const s = await requireTeacher();
  const sp = await searchParams;
  const [ref, { data: classes }, { data: mine }] = await Promise.all([
    getRefData(s.supabase),
    s.supabase.from("classes").select("country_code, level_id, subject_id").eq("teacher_id", s.userId).order("created_at").limit(1),
    s.supabase.from("topic_notes").select("topic_id").eq("teacher_id", s.userId),
  ]);
  const home = classes?.[0];

  const country = sp.country && ref.countries.some((c) => c.code === sp.country) ? sp.country : (home?.country_code ?? s.account.country_code ?? "NG");
  const levels = ref.levels.filter((l) => l.country_code === country);
  const level = levels.find((l) => l.id === sp.level)?.id ?? levels.find((l) => l.id === home?.level_id)?.id ?? levels[0]?.id ?? "";

  const official = () => s.supabase.from("curriculum_topics").select("id, title, term, subject_id, sort").eq("level_id", level).is("curriculum_id", null).is("class_id", null);
  const first = await official().eq("archived", false).order("term").order("sort");
  const topics = ((first.error ? (await official().order("term").order("sort")).data : first.data) ?? []) as { id: string; title: string; term: number; subject_id: string }[];
  const subjectIds = [...new Set(topics.map((t) => t.subject_id))];
  const subject = subjectIds.includes(sp.subject ?? "") ? (sp.subject as string) : subjectIds.includes(home?.subject_id ?? "") ? (home!.subject_id as string) : (subjectIds[0] ?? "");
  const list = topics.filter((t) => t.subject_id === subject);

  const myNotes = new Set((mine ?? []).map((n) => n.topic_id as string));
  const subjectName = new Map(ref.subjects.map((x) => [x.id, x.name]));
  const terms = [...new Set(list.map((t) => t.term))].sort();
  const href = (subj: string) => `/teacher/notes?country=${country}&level=${level}&subject=${subj}`;

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-[2rem] leading-tight font-black">Notes</h1>
        <p className="max-w-2xl text-muted">
          Choose a class and subject from the official curriculum. Use <strong>Upload PDF</strong> on any topic to attach your notes, or open a topic to also
          write a lesson in your own words. Children in your classes see them, and so does any child who follows you.
        </p>
        <p className="mt-1 text-sm font-bold text-muted">You have notes on {myNotes.size} topic{myNotes.size === 1 ? "" : "s"}.</p>
      </div>

      <form className="card grid gap-3 sm:grid-cols-2" aria-label="Choose country and class">
        <div>
          <label className="label" htmlFor="country">Country</label>
          <AutoSubmitSelect id="country" name="country" defaultValue={country} className="input py-2">
            {ref.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </AutoSubmitSelect>
        </div>
        <div>
          <label className="label" htmlFor="level">Class</label>
          <AutoSubmitSelect id="level" name="level" defaultValue={level} className="input py-2" key={country}>
            {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </AutoSubmitSelect>
        </div>
        <noscript>
          <button className="btn-primary">Show topics</button>
        </noscript>
      </form>

      {subjectIds.length > 0 && (
        <nav aria-label="Subjects" className="flex flex-wrap gap-2">
          {subjectIds.map((id) => (
            <Link
              key={id}
              href={href(id)}
              aria-current={id === subject ? "page" : undefined}
              className={`chip min-h-10 px-4 py-2 text-sm transition-colors duration-150 ${id === subject ? "bg-maroon text-white" : "bg-card text-ink ring-1 ring-line hover:ring-line-strong"}`}
            >
              {subjectName.get(id) ?? id}
            </Link>
          ))}
        </nav>
      )}

      {list.length === 0 ? (
        <p className="card text-muted">No official topics for this class yet. They appear once the curriculum is published.</p>
      ) : (
        terms.map((term) => (
          <section key={term} className="space-y-2">
            <h2 className="eyebrow">Term {term}</h2>
            <ul className="grid gap-2">
              {list
                .filter((t) => t.term === term)
                .map((t) => (
                  <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3 py-3">
                    <Link href={`/teacher/notes/${t.id}`} className="group flex min-w-0 flex-1 items-center gap-2 font-bold hover:text-maroon-ink">
                      <span className="min-w-0">{t.title}</span>
                      {myNotes.has(t.id) && (
                        <span className="chip shrink-0 bg-green-soft px-2.5 py-1 text-green-ink">
                          <CheckCircle size={14} weight="fill" aria-hidden /> Your notes
                        </span>
                      )}
                    </Link>
                    <div className="flex items-start gap-2">
                      <QuickNoteUpload topicId={t.id} title={t.title} />
                      <Link href={`/teacher/notes/${t.id}`} className="btn-text min-h-10 px-3 text-xs">
                        {myNotes.has(t.id) ? <Paperclip size={16} weight="bold" aria-hidden /> : null}
                        {myNotes.has(t.id) ? "View notes" : "Write notes"}
                        <ArrowRight size={16} weight="bold" aria-hidden />
                      </Link>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
