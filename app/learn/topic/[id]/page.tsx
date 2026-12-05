import Link from "next/link";
import { FileIcon } from "@/components/FileIcon";
import { notFound } from "next/navigation";
import { requireActiveChild } from "@/lib/session";
import { getTopicsForChild, learnerContext, resolveLesson } from "@/lib/data/learning";
import { translator } from "@/lib/i18n/messages";
import { LessonPlayer } from "@/components/LessonPlayer";
import { PandaBuddy } from "@/components/panda/Panda";
import { hasAI } from "@/lib/env";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { aiQuota } from "@/lib/data/ai-quota";
import { formatBytes } from "@/lib/data/curricula";
import { childTeacherIds, notesForTopic } from "@/lib/data/notes";

export const maxDuration = 120; // first-time AI lesson generation can take a little while

export default async function TopicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);

  const topics = await getTopicsForChild(s.supabase, child, s.ent);
  const topic = topics.find((tp) => tp.id === id);
  if (!topic) notFound();
  const back = `/learn/subject/${topic.subject_id}`;

  if (topic.locked) {
    return (
      <div className="mx-auto max-w-lg py-8 text-center">
        <PandaBuddy name={child.panda_name} mood="encourage" message={`${topic.title} — ${t("locked")}. Ask a grown-up about upgrading your plan.`} />
        <Link href={back} className="btn-ghost mt-6">{t("backToTopics")}</Link>
      </div>
    );
  }

  const [{ data: subject }, ctx, quota] = await Promise.all([
    s.supabase.from("subjects").select("name").eq("id", topic.subject_id).maybeSingle(),
    learnerContext(s.supabase, child),
    aiQuota(s),
  ]);
  const [lesson, notes] = await Promise.all([
    resolveLesson(s.supabase, { ...topic, subjectName: subject?.name ?? topic.subject_id }, child, ctx),
    (topic.notesCount ?? 0) > 0
      ? childTeacherIds(s.supabase, child.id).then((ids) => notesForTopic(s.supabase, topic.id, ids.all))
      : Promise.resolve([]),
  ]);
  // Notes from the child's class teachers and followed teachers (written lesson + files).
  const teacherPanel = notes.length ? (
    <section className="mt-8 space-y-4" aria-label={t("teacherMaterials")}>
      {notes.map((n) => (
        <article key={n.id} className="card space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-black">
            <ChalkboardTeacher size={24} weight="duotone" className="text-brown-ink" aria-hidden />
            {t("teacherMaterials")}: {n.teacher.display_name}
            {n.teacher.school_name && <span className="text-sm font-bold text-muted">· {n.teacher.school_name}</span>}
          </h2>
          {n.lesson_text && <div className="text-lg leading-relaxed whitespace-pre-wrap">{n.lesson_text}</div>}
          {n.files.length > 0 && (
            <ul className="space-y-2">
              {n.files.map((f) => (
                <li key={f.id}>
                  {f.url ? (
                    <a href={f.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3 font-bold hover:border-maroon-ink">
                      <span><FileIcon mime={f.mime_type} className="inline align-[-5px]" /> {f.title}</span>
                      <span className="text-sm font-normal text-muted">{formatBytes(f.size_bytes)} ↗</span>
                    </a>
                  ) : (
                    <span className="block rounded-2xl border border-line px-4 py-3 text-muted"><FileIcon mime={f.mime_type} className="inline align-[-5px]" /> {f.title}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </section>
  ) : null;

  if (!lesson && teacherPanel) {
    return (
      <div>
        <Link href={back} className="no-print btn-text -ml-3"><ArrowLeft size={18} weight="bold" aria-hidden /> {t("backToTopics")}</Link>
        <h1 className="mt-3 text-3xl font-black">{topic.title}</h1>
        {teacherPanel}
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="mx-auto max-w-lg py-8 text-center">
        <PandaBuddy name={child.panda_name} mood="offline" message={t("lessonNotReady")} ttsLang={ctx.ttsLang} />
        <Link href={back} className="btn-ghost mt-6">{t("backToTopics")}</Link>
      </div>
    );
  }

  return (
    <div>
      <div>
        <LessonPlayer
          lesson={lesson}
          childId={child.id}
          childName={child.display_name}
          pandaName={child.panda_name ?? "Panda"}
          uiLang={child.language_code}
          ttsLang={ctx.ttsLang}
          languageBeta={ctx.languageStatus === "beta"}
          aiEnabled={hasAI() && quota.allowed}
          askEnabled={hasAI() && s.ent.askQuestions}
          isDraftCurriculum={topic.source === "seed" && topic.review_status === "draft"}
          backHref={back}
        />
      </div>
      {teacherPanel}
    </div>
  );
}
