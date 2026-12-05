import Link from "next/link";
import { notFound } from "next/navigation";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowsClockwise } from "@phosphor-icons/react/dist/ssr/ArrowsClockwise";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { Info } from "@phosphor-icons/react/dist/ssr/Info";
import { Lock } from "@phosphor-icons/react/dist/ssr/Lock";
import { Play } from "@phosphor-icons/react/dist/ssr/Play";
import { Star } from "@phosphor-icons/react/dist/ssr/Star";
import { requireActiveChild } from "@/lib/session";
import { getTopicsForChild, type TopicView } from "@/lib/data/learning";
import { translator } from "@/lib/i18n/messages";
import { DownloadButton } from "@/components/DownloadButton";
import { PandaFace } from "@/components/panda/Panda";
import { TONE, subjectTone, type Tone } from "@/lib/ui/tone";
import { subjectName } from "@/lib/i18n/subjects";

/** Horizontal offsets that make the path wind left and right (px, from the centre line). */
const WIND = [0, 52, 78, 52, 0, -52, -78, -52];

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const { data: subject } = await s.supabase.from("subjects").select("*").eq("id", id).maybeSingle();
  if (!subject) notFound();
  const topics = (await getTopicsForChild(s.supabase, child, s.ent)).filter((tp) => tp.subject_id === id);
  const terms = [...new Set(topics.map((tp) => tp.term))].sort();
  const isDraft = topics.some((tp) => tp.source === "seed" && tp.review_status === "draft");
  const tone = subjectTone(id);
  // The next thing to do: first open topic that isn't mastered.
  const current = topics.find((tp) => !tp.locked && tp.status !== "mastered")?.id;

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/learn" className="btn-text -ml-3">
        <ArrowLeft size={18} weight="bold" aria-hidden /> {t("back")}
      </Link>

      {terms.map((term, ti) => {
        const list = topics.filter((tp) => tp.term === term);
        return (
          <section key={term} className="mt-6" aria-labelledby={`term-${term}`}>
            {/* Unit banner */}
            <div className={`sticky top-16 z-10 rounded-[1.5rem] px-5 py-4 lg:top-4 ${TONE[tone].fill}`} data-press style={{ "--depth": "5px", "--edge": TONE[tone].edge } as React.CSSProperties}>
              <p className="text-xs font-extrabold tracking-[0.14em] uppercase">
                {t("unit")} {ti + 1} · {t("term")} {term}
              </p>
              <h1 id={`term-${term}`} className="mt-0.5 flex items-center gap-2 text-2xl font-black">
                <span aria-hidden>{subject.icon}</span> {subjectName(subject.id, child.language_code, subject.name)}
              </h1>
            </div>
            {ti === 0 && isDraft && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-brown-ink">
                <Info size={16} weight="fill" aria-hidden /> {t("pendingReview")}
              </p>
            )}

            <ol className="stagger relative mt-8 flex flex-col items-center gap-7 pb-6">
              {list.map((tp, i) => {
                const x = WIND[i % WIND.length];
                return (
                  <li key={tp.id} className="relative flex w-full flex-col items-center" style={{ transform: `translateX(${x}px)` }}>
                    <PathNode tp={tp} tone={tp.source === "teacher" ? "brown" : tone} current={tp.id === current} t={t} />
                    {tp.id === current && x <= 0 && (
                      <span className="pointer-events-none absolute top-0 left-[calc(50%+4.5rem)] hidden sm:block" aria-hidden>
                        <PandaFace size={84} mood="happy" />
                      </span>
                    )}
                    {tp.id === current && x > 0 && (
                      <span className="pointer-events-none absolute top-0 right-[calc(50%+4.5rem)] hidden sm:block" aria-hidden>
                        <PandaFace size={84} mood="happy" />
                      </span>
                    )}
                    <span className="mt-3 flex max-w-[14rem] items-center gap-1.5 text-center text-sm leading-tight font-extrabold">
                      <span className={tp.locked ? "text-muted" : ""}>{tp.title}</span>
                      {!tp.locked && s.ent.offlineDownloads && <DownloadButton small childId={child.id} topicIds={[tp.id]} label="" doneLabel="" />}
                    </span>
                    {(tp.notesCount ?? 0) > 0 && (
                      <span className="mt-1 chip bg-brown-soft text-brown-ink">
                        <ChalkboardTeacher size={14} weight="fill" aria-hidden /> {t("teacherNotes")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** A round, pressable lesson button. Its icon and colour show the topic's state. */
function PathNode({ tp, tone, current, t }: { tp: TopicView; tone: Tone; current: boolean; t: ReturnType<typeof translator> }) {
  const base =
    "relative grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full transition-transform duration-150 ease-out focus-visible:outline-offset-4";
  if (tp.locked) {
    return (
      <Link
        href="/parent/subscription"
        className={`${base} bg-raised text-muted`}
        data-press style={{ "--depth": "6px", "--edge": "var(--cb-line-strong)" } as React.CSSProperties}
        aria-label={`${tp.title}: ${t("locked")}`}
      >
        <Lock size={28} weight="fill" aria-hidden />
      </Link>
    );
  }
  const status = tp.status;
  const fill =
    status === "needs_practice" ? TONE.gold : status === "new" && !current ? null : TONE[tone];
  const Icon = status === "mastered" ? Star : status === "needs_practice" ? ArrowsClockwise : status === "learning" ? Check : Play;
  const label = `${tp.title}: ${t(status === "mastered" ? "mastered" : status === "needs_practice" ? "needsPractice" : status === "learning" ? "learningStatus" : "notStarted")}`;
  return (
    <span className="relative">
      {current && (
        <span className="panda-bob absolute -top-11 left-1/2 -translate-x-1/2 rounded-xl border-2 border-line bg-card px-3 py-1 text-xs font-extrabold tracking-[0.12em] whitespace-nowrap text-maroon-ink uppercase" aria-hidden>
          {t("startLesson")}
        </span>
      )}
      <Link
        href={`/learn/topic/${tp.id}`}
        aria-label={label}
        aria-current={current ? "step" : undefined}
        className={`${base} ${fill ? fill.fill : "border-4 border-line bg-card text-muted"} ${current ? "ring-[6px] ring-gold/35" : ""}`}
        data-press style={{ "--depth": "6px", "--edge": fill ? fill.edge : "var(--cb-line)" } as React.CSSProperties}
      >
        <Icon size={30} weight={status === "mastered" || current ? "fill" : "bold"} aria-hidden />
      </Link>
    </span>
  );
}
