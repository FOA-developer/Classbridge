import Link from "next/link";
import { requireActiveChild } from "@/lib/session";
import { getTopicsForChild, learnerContext, type TopicView } from "@/lib/data/learning";
import { recommendNext } from "@/lib/progress/recommend";
import { translator, type MessageKey } from "@/lib/i18n/messages";
import { PandaBuddy } from "@/components/panda/Panda";
import { PandaSitStand } from "@/components/panda/PandaSitStand";
import { namePandaAction } from "./actions";
import { StatusChip } from "@/components/StatusChip";
import { DownloadButton } from "@/components/DownloadButton";
import { ReminderBanner } from "@/components/ReminderBanner";
import { TONE, subjectTone } from "@/lib/ui/tone";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { Books } from "@phosphor-icons/react/dist/ssr/Books";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { Confetti } from "@phosphor-icons/react/dist/ssr/Confetti";
import { Lightning } from "@phosphor-icons/react/dist/ssr/Lightning";
import { Star } from "@phosphor-icons/react/dist/ssr/Star";
import { WifiSlash } from "@phosphor-icons/react/dist/ssr/WifiSlash";
import { localizeSubjects } from "@/lib/i18n/subjects";

export default async function LearnerHome() {
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const ctx = await learnerContext(s.supabase, child);

  if (!child.panda_name) {
    return (
      <div className="animate-rise mx-auto max-w-lg py-10 text-center">
        <PandaSitStand size={230} />
        <h1 className="mt-6 text-[2rem] font-black">{t("namePanda")}</h1>
        <p className="mt-2 text-lg text-muted">{t("namePandaPrompt")}</p>
        <form action={namePandaAction} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="panda_name" className="sr-only">{t("namePanda")}</label>
          <input id="panda_name" name="panda_name" className="input text-lg" maxLength={20} placeholder={t("pandaNamePlaceholder")} required autoFocus />
          <button className="btn-primary">{t("save")}</button>
        </form>
      </div>
    );
  }

  const [topics, { data: subjectRows }, { data: reminders }] = await Promise.all([
    getTopicsForChild(s.supabase, child, s.ent),
    s.supabase.from("subjects").select("*"),
    s.supabase.from("reminders").select("child_id, days, time").eq("child_id", child.id).eq("active", true),
  ]);
  // Only subjects that have topics for this child's class (uploaded curricula can add new subjects).
  const subjects = localizeSubjects(subjectRows as { id: string; name: string; icon: string }[] | null, child.language_code).filter((sub) =>
    topics.some((tp) => tp.subject_id === sub.id),
  );
  const recs = recommendNext(topics, topics.map((tp) => ({ topic_id: tp.id, status: tp.status })), s.ent.adaptiveRecommendations);
  const byId = new Map(topics.map((tp) => [tp.id, tp]));
  const reasonKey: Record<string, MessageKey> = { needs_practice: "reasonNeedsPractice", continue: "reasonContinue", next: "reasonNext" };
  const teacherTopics = topics.filter((tp) => tp.source === "teacher");

  const summary = (subjectId: string) => {
    const list = topics.filter((tp) => tp.subject_id === subjectId && tp.source === "seed");
    const mastered = list.filter((tp) => tp.status === "mastered").length;
    return { total: list.length, mastered };
  };

  const tpOf = (subjectId: string) => topics.filter((tp) => tp.subject_id === subjectId);
  const masteredAll = topics.filter((tp) => tp.status === "mastered").length;
  const inProgress = topics.filter((tp) => tp.status === "learning" || tp.status === "needs_practice").length;
  const curriculumGroups = [...new Set(teacherTopics.map((tp) => tp.curriculum_id))];

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-10">
        <PandaBuddy full size={150} name={child.panda_name} mood="happy" ttsLang={ctx.ttsLang} message={t("pandaGreeting", { name: child.display_name, panda: child.panda_name })} />
        <ReminderBanner reminders={(reminders ?? []).map((r) => ({ ...r, name: child.display_name }))} />

        <section aria-labelledby="today">
          <h2 id="today" className="mb-4 text-2xl font-black">{t("todaysLearning")}</h2>
          {recs.length ? (
            <ul className="stagger grid gap-3 sm:grid-cols-3">
              {recs.map((r) => {
                const tp = byId.get(r.topicId)!;
                const subject = subjects?.find((x) => x.id === tp.subject_id);
                const tone = TONE[tp.source === "teacher" ? "brown" : subjectTone(tp.subject_id)];
                return (
                  <li key={r.topicId}>
                    <Link href={`/learn/topic/${tp.id}`} className="card-link group flex h-full flex-col gap-3 p-5">
                      <span className={`grid h-12 w-12 place-items-center rounded-2xl text-2xl ${tone.soft}`} aria-hidden>{subject?.icon}</span>
                      <span className={`eyebrow ${r.reason === "needs_practice" ? "text-gold-ink" : tone.ink}`}>{t(reasonKey[r.reason])}</span>
                      <span className="text-lg leading-snug font-black">{tp.title}</span>
                      <span className="mt-auto flex items-center gap-1 text-sm font-bold text-muted">
                        {subject?.name}
                        <ArrowRight size={16} weight="bold" className="ml-auto text-maroon-ink transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="card flex items-center gap-3 text-lg font-bold text-green-ink"><Confetti size={28} weight="duotone" aria-hidden /> {t("allDone")}</p>
          )}
        </section>

        <section aria-labelledby="subjects" className="space-y-4">
          <h2 id="subjects" className="text-2xl font-black">{t("subjects")}</h2>
          {(subjects ?? []).map((sub, i) => {
            const sm = summary(sub.id);
            const pct = sm.total ? Math.round((sm.mastered / sm.total) * 100) : 0;
            const tone = TONE[subjectTone(sub.id, i)];
            return (
              <Link
                key={sub.id}
                href={`/learn/subject/${sub.id}`}
                className={`group block rounded-[1.5rem] p-5 transition-transform duration-150 ease-out sm:p-6 ${tone.fill}`}
                data-press style={{ "--depth": "5px", "--edge": tone.edge } as React.CSSProperties}
              >
                <span className="flex items-center gap-4">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-extrabold tracking-[0.14em] uppercase">{t("subjects")} · {tpOf(sub.id).length} {t("topics").toLowerCase()}</span>
                    <span className="mt-1 block text-2xl font-black">{sub.name}</span>
                    <span className="mt-3 block h-2.5 overflow-hidden rounded-full bg-black/20" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${sub.name} progress`}>
                      <span className="block h-full rounded-full bg-white/90" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="mt-1.5 block text-sm font-bold">{sm.mastered}/{sm.total} {t("mastered").toLowerCase()}</span>
                  </span>
                  <span className="hidden text-5xl sm:block" aria-hidden>{sub.icon}</span>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 transition-transform duration-200 ease-out group-hover:translate-x-0.5">
                    <ArrowRight size={22} weight="bold" aria-hidden />
                  </span>
                </span>
              </Link>
            );
          })}
        </section>

        {curriculumGroups.map((cid) => {
          const list = teacherTopics.filter((tp) => tp.curriculum_id === cid);
          return (
            <section key={cid} aria-label={list[0].className}>
              <div className="mb-3 rounded-[1.5rem] bg-brown px-5 py-4 text-white" data-press style={{ "--depth": "5px", "--edge": "var(--cb-brown-edge)" } as React.CSSProperties}>
                <span className="block text-xs font-extrabold tracking-[0.14em] uppercase">{t("teacherMaterials")}</span>
                <span className="mt-0.5 flex items-center gap-2 text-xl font-black"><ChalkboardTeacher size={24} weight="fill" aria-hidden /> {list[0].className}</span>
              </div>
              <TopicList topics={list} t={t} />
            </section>
          );
        })}
      </div>

      <aside className="space-y-4 xl:sticky xl:top-8 xl:self-start" aria-label={t("yourProgress")}>
        <section className="card">
          <h2 className="eyebrow">{t("yourProgress")}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-green-soft p-3 text-green-ink">
              <Star size={22} weight="fill" aria-hidden />
              <div className="mt-1 text-3xl font-black tabular-nums">{masteredAll}</div>
              <div className="text-xs font-bold">{t("topicsMastered")}</div>
            </div>
            <div className="rounded-2xl bg-gold-soft p-3 text-gold-ink">
              <Lightning size={22} weight="fill" aria-hidden />
              <div className="mt-1 text-3xl font-black tabular-nums">{inProgress}</div>
              <div className="text-xs font-bold">{t("inProgress")}</div>
            </div>
          </div>
        </section>
        {s.ent.offlineDownloads && (
          <section className="card">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-maroon-soft text-maroon-ink"><WifiSlash size={22} weight="duotone" aria-hidden /></span>
              <p className="text-sm font-bold">{t("downloadWeek")}</p>
            </div>
            <div className="mt-3"><DownloadButton childId={child.id} label={t("downloadOffline")} doneLabel={t("downloaded")} /></div>
          </section>
        )}
        <Link href="/learn/curriculum" className="card-link group flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brown-soft text-brown-ink"><Books size={22} weight="duotone" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-black">{t("myCurricula")}</span>
            <span className="block text-xs text-muted">{t("officialCurriculum")} · {t("findTeacher")}</span>
          </span>
          <ArrowRight size={18} weight="bold" className="text-maroon-ink transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden />
        </Link>
      </aside>
    </div>
  );
}

function TopicList({ topics, t }: { topics: TopicView[]; t: ReturnType<typeof translator> }) {
  return (
    <ul className="grid gap-2">
      {topics.map((tp) => (
        <li key={tp.id}>
          <Link href={`/learn/topic/${tp.id}`} className="card-link flex items-center justify-between gap-3 py-4">
            <span className="font-bold">{tp.title}</span>
            <StatusChip status={tp.status} t={t} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
