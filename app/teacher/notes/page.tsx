import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { requireTeacher } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";

export const metadata: Metadata = { title: "Notes" };

/** Teachers browse the OFFICIAL curriculum (country → class → subject) and add notes to its topics. */
export default async function TeacherNotes({ searchParams }: { searchParams: Promise<{ country?: string; level?: string; subject?: string }> }) {
  const s = await requireTeacher();
  const sp = await searchParams;
  const ref = await getRefData(s.supabase);
  const country = sp.country && ref.countries.some((c) => c.code === sp.country) ? sp.country : s.account.country_code ?? "NG";
  const levels = ref.levels.filter((l) => l.country_code === country);
  const level = levels.find((l) => l.id === sp.level)?.id ?? levels[0]?.id ?? "";

  const official = () => s.supabase.from("curriculum_topics").select("id, title, term, subject_id, sort").eq("level_id", level).is("curriculum_id", null).is("class_id", null);
  const first = await official().eq("archived", false).order("term").order("sort");
  const topics = ((first.error ? (await official().order("term").order("sort")).data : first.data) ?? []) as { id: string; title: string; term: number; subject_id: string }[];
  const subjectIds = [...new Set(topics.map((t) => t.subject_id))];
  const subject = subjectIds.includes(sp.subject ?? "") ? (sp.subject as string) : subjectIds[0] ?? "";
  const list = topics.filter((t) => t.subject_id === subject);

  const { data: mine } = await s.supabase.from("topic_notes").select("topic_id, updated_at").eq("teacher_id", s.userId);
  const myNotes = new Set((mine ?? []).map((n) => n.topic_id as string));
  const subjectName = new Map(ref.subjects.map((x) => [x.id, x.name]));
  const terms = [...new Set(list.map((t) => t.term))].sort();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-[2rem] leading-tight font-black">Notes</h1>
        <p className="max-w-2xl text-muted">
          Pick a class and subject from the official curriculum, then add your notes to any topic: a written lesson in your own words, worksheets,
          pictures or audio. Children in your classes see them, and so does any child who follows you.
        </p>
        <p className="mt-1 text-sm font-bold text-muted">You have notes on {myNotes.size} topic{myNotes.size === 1 ? "" : "s"}.</p>
      </div>

      <form className="card grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end" role="search" aria-label="Choose class and subject">
        <div>
          <label className="label" htmlFor="country">Country</label>
          <select id="country" name="country" defaultValue={country} className="input py-2">
            {ref.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="level">Class</label>
          <select id="level" name="level" defaultValue={level} className="input py-2" key={country}>
            {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="subject">Subject</label>
          <select id="subject" name="subject" defaultValue={subject} className="input py-2" key={level}>
            {subjectIds.map((id) => <option key={id} value={id}>{subjectName.get(id) ?? id}</option>)}
          </select>
        </div>
        <button className="btn-primary">Show topics</button>
      </form>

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
                  <li key={t.id}>
                    <Link href={`/teacher/notes/${t.id}`} className="card-link group flex items-center justify-between gap-3 py-4">
                      <span className="font-bold">{t.title}</span>
                      <span className="flex shrink-0 items-center gap-2 text-sm">
                        {myNotes.has(t.id) ? (
                          <span className="chip bg-green-soft px-3 py-1 text-green-ink"><CheckCircle size={14} weight="fill" aria-hidden /> Your notes</span>
                        ) : (
                          <span className="font-extrabold text-maroon-ink">Add notes</span>
                        )}
                        <ArrowRight size={16} weight="bold" className="text-maroon-ink transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
