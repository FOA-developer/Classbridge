import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveChild } from "@/lib/session";
import { getTopicsForChild, learnerContext, resolveLesson } from "@/lib/data/learning";
import { translator } from "@/lib/i18n/messages";
import { LessonPlayer } from "@/components/LessonPlayer";
import { PandaBuddy } from "@/components/panda/Panda";
import { hasAI } from "@/lib/env";
import { aiQuota } from "@/lib/data/ai-quota";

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
        <PandaBuddy name={child.panda_name} mood="encourage" message={`🔒 ${topic.title} — ${t("locked")}. Ask a grown-up about upgrading to Premium.`} />
        <Link href={back} className="btn-ghost mt-6">{t("backToTopics")}</Link>
      </div>
    );
  }

  const [{ data: subject }, ctx, quota] = await Promise.all([
    s.supabase.from("subjects").select("name").eq("id", topic.subject_id).maybeSingle(),
    learnerContext(s.supabase, child),
    aiQuota(s),
  ]);
  const lesson = await resolveLesson(s.supabase, { ...topic, subjectName: subject?.name ?? topic.subject_id }, child, ctx);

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
      <Link href={back} className="no-print text-sm font-bold text-muted hover:text-maroon">← {t("backToTopics")}</Link>
      <div className="mt-3">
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
    </div>
  );
}
