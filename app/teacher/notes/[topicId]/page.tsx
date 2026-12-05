import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { requireTeacher } from "@/lib/session";
import { FileIcon } from "@/components/FileIcon";
import { formatBytes, signMaterials, type Material } from "@/lib/data/curricula";
import { NoteFileForm } from "./NoteFileForm";
import { deleteNoteAction, deleteNoteFileAction, saveNoteAction } from "../actions";

export const metadata: Metadata = { title: "Topic notes" };

export default async function TopicNotesPage({ params, searchParams }: { params: Promise<{ topicId: string }>; searchParams: Promise<{ saved?: string }> }) {
  const s = await requireTeacher();
  const { topicId } = await params;
  const sp = await searchParams;
  const { data: topic } = await s.supabase
    .from("curriculum_topics")
    .select("id, title, term, objectives, level_id, subject_id, country_code, levels(name), subjects(name), countries(name)")
    .eq("id", topicId)
    .is("curriculum_id", null)
    .maybeSingle();
  if (!topic) notFound();
  const tp = topic as unknown as {
    id: string; title: string; term: number; objectives: string[]; level_id: string; subject_id: string; country_code: string;
    levels: { name: string }; subjects: { name: string }; countries: { name: string };
  };
  const { data: note } = await s.supabase.from("topic_notes").select("*").eq("teacher_id", s.userId).eq("topic_id", topicId).maybeSingle();
  const { data: fileRows } = note
    ? await s.supabase.from("materials").select("*").eq("note_id", note.id).order("created_at")
    : { data: [] as Material[] };
  const files = await signMaterials((fileRows ?? []) as Material[]);
  const back = `/teacher/notes?country=${tp.country_code}&level=${tp.level_id}&subject=${tp.subject_id}`;

  return (
    <main className="space-y-6">
      <Link href={back} className="btn-text -ml-3"><ArrowLeft size={18} weight="bold" aria-hidden /> {tp.levels.name} · {tp.subjects.name}</Link>
      <div>
        <p className="eyebrow">{tp.countries.name} · {tp.levels.name} · {tp.subjects.name} · Term {tp.term}</p>
        <h1 className="mt-1 text-[2rem] leading-tight font-black">{tp.title}</h1>
        {tp.objectives?.length > 0 && <p className="mt-1 text-sm text-muted">{tp.objectives.join(" · ")}</p>}
        {note?.hidden && <p className="mt-2 chip bg-maroon-soft px-3 py-1 text-maroon-ink">Hidden by ClassBridge admin</p>}
      </div>
      {sp.saved && (
        <p role="status" className="animate-pop flex items-center gap-2 rounded-2xl bg-green-soft px-4 py-3 font-bold text-green-ink">
          <CheckCircle size={20} weight="fill" aria-hidden /> Notes saved. Your learners can see them now.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card space-y-3">
          <h2 className="text-xl font-black">Your lesson notes</h2>
          <form action={saveNoteAction} className="space-y-3">
            <input type="hidden" name="topic_id" value={tp.id} />
            <label className="sr-only" htmlFor="lesson_text">Lesson notes for {tp.title}</label>
            <textarea
              id="lesson_text"
              name="lesson_text"
              rows={14}
              defaultValue={note?.lesson_text ?? ""}
              className="input text-base"
              placeholder="Explain the topic the way you teach it: key ideas, worked examples, local examples and a few practice questions…"
            />
            <button className="btn-primary">Save notes</button>
          </form>
        </section>

        <aside className="order-first space-y-4 xl:order-none">
          <section className="card space-y-3">
            <h2 className="text-lg font-black">Upload your notes</h2>
            <p className="text-sm text-muted">PDF, Word, PowerPoint, pictures or audio (up to 10 MB each).</p>
            {files.length > 0 && (
              <ul className="divide-y divide-line rounded-2xl border border-line text-sm">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="min-w-0 truncate">
                      <FileIcon mime={f.mime_type} className="inline align-[-5px]" />{" "}
                      {f.url ? <a href={f.url} target="_blank" rel="noreferrer" className="font-bold hover:text-maroon-ink">{f.title}</a> : <span className="font-bold">{f.title}</span>}
                      <span className="text-muted"> · {formatBytes(f.size_bytes)}</span>
                    </span>
                    <form action={deleteNoteFileAction}>
                      <input type="hidden" name="material_id" value={f.id} />
                      <button className="text-xs font-bold text-muted hover:text-maroon-ink">Remove</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <NoteFileForm topicId={tp.id} />
          </section>
          {note && (
            <details className="card">
              <summary className="btn-text -ml-3 cursor-pointer list-none">Delete my notes for this topic…</summary>
              <form action={deleteNoteAction} className="mt-2 rounded-2xl bg-maroon-soft p-4">
                <input type="hidden" name="topic_id" value={tp.id} />
                <p className="text-sm font-bold text-maroon-ink">This removes your written notes and all {files.length} files for this topic. It can&apos;t be undone.</p>
                <button className="btn-primary mt-3 w-full">Yes, delete my notes</button>
              </form>
            </details>
          )}
        </aside>
      </div>
    </main>
  );
}
