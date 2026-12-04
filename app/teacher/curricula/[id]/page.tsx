import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { GlobeHemisphereEast } from "@phosphor-icons/react/dist/ssr/GlobeHemisphereEast";
import { Paperclip } from "@phosphor-icons/react/dist/ssr/Paperclip";
import { PencilSimple } from "@phosphor-icons/react/dist/ssr/PencilSimple";
import { PushPin } from "@phosphor-icons/react/dist/ssr/PushPin";
import type { Metadata } from "next";
import { FileIcon } from "@/components/FileIcon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/session";
import { hasAI, hasServiceRole } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { formatBytes, signMaterials, type Curriculum, type Material } from "@/lib/data/curricula";
import { CurriculumInput } from "./CurriculumInput";
import { UploadMaterialForm } from "./UploadMaterialForm";
import { deleteCurriculumAction, deleteMaterialAction, deleteTopicAction, saveLessonTextAction, updateCurriculumAction } from "../actions";

export const metadata: Metadata = { title: "Manage curriculum" };

type Topic = { id: string; title: string; term: number; objectives: string[]; lesson_text: string | null };

export default async function ManageCurriculumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireTeacher();
  const { data } = await s.supabase
    .from("curricula")
    .select("*, levels(name), subjects(name, icon), countries(name), classes(name)")
    .eq("id", id)
    .eq("owner_id", s.userId)
    .maybeSingle();
  if (!data) notFound();
  const cur = data as unknown as Curriculum & { levels: { name: string }; subjects: { name: string; icon: string }; countries: { name: string }; classes: { name: string } | null };

  const [{ data: topicRows }, { data: materialRows }, { count: followers }] = await Promise.all([
    s.supabase.from("curriculum_topics").select("id, title, term, objectives, lesson_text").eq("curriculum_id", id).order("sort"),
    s.supabase.from("materials").select("*").eq("curriculum_id", id).order("created_at"),
    // Follower counts aren't visible to teachers through RLS (they're family data), so count server-side.
    hasServiceRole()
      ? createServiceClient().from("child_curricula").select("child_id", { count: "exact", head: true }).eq("curriculum_id", id)
      : Promise.resolve({ count: 0 }),
  ]);
  const topics = (topicRows ?? []) as Topic[];
  const materials = await signMaterials((materialRows ?? []) as Material[]);
  const generalFiles = materials.filter((m) => !m.topic_id);
  const filesFor = (topicId: string) => materials.filter((m) => m.topic_id === topicId);

  return (
    <>
      <main>
        <Link href="/teacher" className="btn-text -ml-3"><ArrowLeft size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Teacher dashboard</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[2rem] leading-tight font-black">{cur.subjects.icon} {cur.title}</h1>
            <p className="text-muted">
              {cur.levels.name} · {cur.subjects.name} · {cur.countries.name}
              {cur.classes && <> · linked to class <strong>{cur.classes.name}</strong></>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            {cur.hidden ? (
              <span className="chip bg-maroon-soft px-3 py-1 text-maroon-ink">Hidden by ClassBridge admin</span>
            ) : (
              <span className="chip bg-green-soft px-3 py-1 text-green-ink"><GlobeHemisphereEast size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Published to all users</span>
            )}
            <span className="chip bg-paper px-3 py-1 ring-1 ring-line"><PushPin size={18} weight="fill" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{followers ?? 0} learner{followers === 1 ? "" : "s"} added it</span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <section className="card">
              <h2 className="text-xl font-black">Topics &amp; lessons ({topics.length})</h2>
              <p className="text-sm text-muted">
                For each topic you can write your own lesson. Learners get it as an interactive lesson and quiz in their own language
                {hasAI() ? "" : " (needs the AI key; until then they see your text as written)"}. You can also attach files.
              </p>
              {topics.length === 0 && <p className="mt-3 rounded-2xl bg-paper p-3 text-sm text-muted">No topics yet. Add them with the form on the right.</p>}
              <ul className="mt-3 space-y-3">
                {topics.map((tp) => (
                  <li key={tp.id} className="rounded-2xl border border-line p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold"><span className="text-muted">T{tp.term} · </span>{tp.title}</div>
                        {tp.objectives.length > 0 && <div className="text-xs text-muted">{tp.objectives.join(" · ")}</div>}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {tp.lesson_text ? <span className="chip bg-green-soft text-green-ink"><Check size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Written lesson</span> : <span className="chip bg-paper text-muted ring-1 ring-line">No written lesson</span>}
                          {filesFor(tp.id).length > 0 && <span className="chip bg-gold-soft text-brown-ink"><Paperclip size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{filesFor(tp.id).length} file{filesFor(tp.id).length > 1 ? "s" : ""}</span>}
                        </div>
                      </div>
                      <form action={deleteTopicAction}>
                        <input type="hidden" name="curriculum_id" value={cur.id} />
                        <input type="hidden" name="topic_id" value={tp.id} />
                        <button className="text-xs font-bold text-muted hover:text-maroon-ink" aria-label={`Delete ${tp.title}`}>Delete</button>
                      </form>
                    </div>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-bold text-maroon-ink"><PencilSimple size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{tp.lesson_text ? "Edit" : "Write"} lesson &amp; attach files</summary>
                      <form action={saveLessonTextAction} className="mt-2 space-y-2">
                        <input type="hidden" name="curriculum_id" value={cur.id} />
                        <input type="hidden" name="topic_id" value={tp.id} />
                        <label className="sr-only" htmlFor={`lesson-${tp.id}`}>Lesson for {tp.title}</label>
                        <textarea
                          id={`lesson-${tp.id}`}
                          name="lesson_text"
                          rows={7}
                          defaultValue={tp.lesson_text ?? ""}
                          className="input text-sm"
                          placeholder="Explain the topic the way you teach it: key ideas, worked examples, local examples, and a few practice questions."
                        />
                        <button className="btn-primary px-4 py-2 text-sm">Save lesson</button>
                      </form>
                      {filesFor(tp.id).length > 0 && <FileList files={filesFor(tp.id)} curriculumId={cur.id} />}
                      <div className="mt-3 rounded-2xl bg-paper p-3">
                        <UploadMaterialForm curriculumId={cur.id} topicId={tp.id} compact />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card">
              <h2 className="text-xl font-black"><Paperclip size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Curriculum files</h2>
              <p className="text-sm text-muted">Scheme of work, syllabus, textbooks or anything for the whole curriculum.</p>
              {generalFiles.length > 0 && <FileList files={generalFiles} curriculumId={cur.id} />}
              <div className="mt-3">
                <UploadMaterialForm curriculumId={cur.id} />
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <CurriculumInput curriculumId={cur.id} aiAvailable={hasAI()} />
            <section className="card space-y-3">
              <h2 className="text-lg font-black">Details</h2>
              <form action={updateCurriculumAction} className="space-y-2">
                <input type="hidden" name="curriculum_id" value={cur.id} />
                <label className="label" htmlFor="title">Title</label>
                <input id="title" name="title" defaultValue={cur.title} className="input" required minLength={3} maxLength={100} />
                <label className="label" htmlFor="description">Description</label>
                <textarea id="description" name="description" defaultValue={cur.description ?? ""} rows={3} className="input" maxLength={600} />
                <button className="btn-ghost w-full px-4 py-2 text-sm">Save details</button>
              </form>
              <details className="border-t border-line pt-3">
                <summary className="btn-text -ml-3 cursor-pointer list-none">Delete this curriculum…</summary>
                <form action={deleteCurriculumAction} className="mt-2 rounded-2xl bg-maroon-soft p-4">
                  <input type="hidden" name="curriculum_id" value={cur.id} />
                  <p className="text-sm font-bold text-maroon-ink">This removes all {topics.length} topics, written lessons and files for every learner. It can&apos;t be undone.</p>
                  <button className="btn-primary mt-3 w-full">Yes, delete curriculum</button>
                </form>
              </details>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}

function FileList({ files, curriculumId }: { files: (Material & { url: string | null })[]; curriculumId: string }) {
  return (
    <ul className="mt-2 divide-y divide-line rounded-2xl border border-line text-sm">
      {files.map((f) => (
        <li key={f.id} className="flex items-center justify-between gap-2 px-3 py-2">
          <span className="min-w-0 truncate">
            <FileIcon mime={f.mime_type} className="inline align-[-5px]" />{" "}
            {f.url ? <a href={f.url} target="_blank" rel="noreferrer" className="font-bold hover:text-maroon-ink">{f.title}</a> : <span className="font-bold">{f.title}</span>}
            <span className="text-muted"> · {formatBytes(f.size_bytes)}</span>
            {f.hidden && <span className="chip ml-2 bg-maroon-soft text-maroon-ink">Hidden by admin</span>}
          </span>
          <form action={deleteMaterialAction}>
            <input type="hidden" name="curriculum_id" value={curriculumId} />
            <input type="hidden" name="material_id" value={f.id} />
            <button className="text-xs font-bold text-muted hover:text-maroon-ink">Remove</button>
          </form>
        </li>
      ))}
    </ul>
  );
}
