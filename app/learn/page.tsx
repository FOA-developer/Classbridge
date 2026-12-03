import Link from "next/link";
import { requireActiveChild } from "@/lib/session";
import { getTopicsForChild, learnerContext, type TopicView } from "@/lib/data/learning";
import { recommendNext } from "@/lib/progress/recommend";
import { translator, type MessageKey } from "@/lib/i18n/messages";
import { PandaBuddy, PandaFace } from "@/components/panda/Panda";
import { namePandaAction } from "./actions";
import { StatusChip } from "@/components/StatusChip";
import { DownloadButton } from "@/components/DownloadButton";
import { ReminderBanner } from "@/components/ReminderBanner";

export default async function LearnerHome() {
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const ctx = await learnerContext(s.supabase, child);

  if (!child.panda_name) {
    return (
      <div className="mx-auto max-w-lg py-8 text-center">
        <div className="flex justify-center"><PandaFace mood="happy" size={160} /></div>
        <h1 className="mt-4 text-3xl font-black">{t("namePanda")}</h1>
        <p className="mt-2 text-lg text-muted">{t("namePandaPrompt")}</p>
        <form action={namePandaAction} className="mt-6 flex gap-2">
          <label htmlFor="panda_name" className="sr-only">{t("namePanda")}</label>
          <input id="panda_name" name="panda_name" className="input text-lg" maxLength={20} placeholder={t("pandaNamePlaceholder")} required autoFocus />
          <button className="btn-primary">{t("save")}</button>
        </form>
      </div>
    );
  }

  const [topics, { data: subjects }, { data: reminders }] = await Promise.all([
    getTopicsForChild(s.supabase, child, s.ent),
    s.supabase.from("subjects").select("*"),
    s.supabase.from("reminders").select("child_id, days, time").eq("child_id", child.id).eq("active", true),
  ]);
  const recs = recommendNext(topics, topics.map((tp) => ({ topic_id: tp.id, status: tp.status })), s.ent.adaptiveRecommendations);
  const byId = new Map(topics.map((tp) => [tp.id, tp]));
  const reasonKey: Record<string, MessageKey> = { needs_practice: "reasonNeedsPractice", continue: "reasonContinue", next: "reasonNext" };
  const teacherTopics = topics.filter((tp) => tp.source === "teacher");

  const summary = (subjectId: string) => {
    const list = topics.filter((tp) => tp.subject_id === subjectId && tp.source === "seed");
    const mastered = list.filter((tp) => tp.status === "mastered").length;
    return { total: list.length, mastered };
  };

  return (
    <div className="space-y-8">
      <PandaBuddy
        name={child.panda_name}
        mood="happy"
        ttsLang={ctx.ttsLang}
        message={t("pandaGreeting", { name: child.display_name, panda: child.panda_name })}
      />
      <ReminderBanner reminders={(reminders ?? []).map((r) => ({ ...r, name: child.display_name }))} />

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-black">{t("todaysLearning")}</h2>
          {s.ent.offlineDownloads && <DownloadButton childId={child.id} label={t("downloadWeek")} doneLabel={t("downloaded")} />}
        </div>
        {recs.length ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {recs.map((r) => {
              const tp = byId.get(r.topicId)!;
              return (
                <Link key={r.topicId} href={`/learn/topic/${tp.id}`} className="card group flex flex-col gap-2 transition hover:-translate-y-0.5 hover:border-maroon">
                  <span className={`chip w-fit ${r.reason === "needs_practice" ? "bg-gold-soft text-brown" : "bg-green-soft text-green"}`}>{t(reasonKey[r.reason])}</span>
                  <span className="text-lg font-extrabold group-hover:text-maroon">{tp.title}</span>
                  <span className="text-sm text-muted">{subjects?.find((x) => x.id === tp.subject_id)?.name}</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="card text-lg font-bold text-green">{t("allDone")}</p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-2xl font-black">{t("subjects")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(subjects ?? []).map((sub) => {
            const sm = summary(sub.id);
            const pct = sm.total ? Math.round((sm.mastered / sm.total) * 100) : 0;
            return (
              <Link key={sub.id} href={`/learn/subject/${sub.id}`} className="card flex items-center gap-4 transition hover:border-maroon">
                <span className="text-4xl" aria-hidden>{sub.icon}</span>
                <span className="flex-1">
                  <span className="block text-xl font-extrabold">{sub.name}</span>
                  <span className="mt-2 block h-3 overflow-hidden rounded-full bg-green-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${sub.name} progress`}>
                    <span className="block h-full rounded-full bg-green" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="mt-1 block text-sm text-muted">{sm.mastered}/{sm.total} {t("mastered").toLowerCase()}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {teacherTopics.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl font-black">🧑🏾‍🏫 {teacherTopics[0].className}</h2>
          <TopicList topics={teacherTopics} t={t} />
        </section>
      )}
    </div>
  );
}

function TopicList({ topics, t }: { topics: TopicView[]; t: ReturnType<typeof translator> }) {
  return (
    <div className="grid gap-2">
      {topics.map((tp) => (
        <Link key={tp.id} href={`/learn/topic/${tp.id}`} className="card flex items-center justify-between gap-3 py-4">
          <span className="font-bold">{tp.title}</span>
          <StatusChip status={tp.status} t={t} />
        </Link>
      ))}
    </div>
  );
}
