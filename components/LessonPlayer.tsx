"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayableLesson } from "@/lib/lesson";
import { translator } from "@/lib/i18n/messages";
import { PandaBuddy, type PandaMood } from "@/components/panda/Panda";
import { recordAttempt, recordEvent } from "@/lib/offline/sync";
import { ListenButton } from "@/components/ListenButton";
import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { Barbell } from "@phosphor-icons/react/dist/csr/Barbell";
import { CaretLeft } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { ChatCircleDots } from "@phosphor-icons/react/dist/csr/ChatCircleDots";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { CircleNotch } from "@phosphor-icons/react/dist/csr/CircleNotch";
import { HandsClapping } from "@phosphor-icons/react/dist/csr/HandsClapping";
import { Info } from "@phosphor-icons/react/dist/csr/Info";
import { Lightbulb } from "@phosphor-icons/react/dist/csr/Lightbulb";
import { PencilSimpleLine } from "@phosphor-icons/react/dist/csr/PencilSimpleLine";
import { Sparkle } from "@phosphor-icons/react/dist/csr/Sparkle";
import { Trophy } from "@phosphor-icons/react/dist/csr/Trophy";
import { WifiSlash } from "@phosphor-icons/react/dist/csr/WifiSlash";
import { X } from "@phosphor-icons/react/dist/csr/X";

type Props = {
  lesson: PlayableLesson;
  childId: string;
  childName: string;
  pandaName: string;
  uiLang: string;
  ttsLang: string | null;
  languageBeta: boolean;
  aiEnabled: boolean; // AI help allowed for this plan & environment
  askEnabled: boolean; // Premium "ask the panda"
  isDraftCurriculum: boolean;
  backHref: string;
  onExit?: () => void; // offline app uses callbacks instead of links
};

type AIState = { loading: boolean; text: string | null; error: string | null };
const EMPTY_AI: AIState = { loading: false, text: null, error: null };

export function LessonPlayer(p: Props) {
  const t = translator(p.uiLang);
  const { content } = p.lesson;
  const [stage, setStage] = useState<"lesson" | "quiz" | "done">("lesson");
  const [section, setSection] = useState(0);
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [ai, setAI] = useState<AIState>(EMPTY_AI);
  const [askText, setAskText] = useState("");
  const [saved, setSaved] = useState<"saving" | "saved" | "queued" | null>(null);
  const [panda, setPanda] = useState<{ mood: PandaMood; msg: string }>({ mood: "idle", msg: t("pandaLesson") });
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void recordEvent({ child_id: p.childId, type: "lesson_opened", topic_id: p.lesson.topicId });
  }, [p.childId, p.lesson.topicId]);

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  async function callAI(action: "explain" | "hint" | "wrong" | "ask", body: Record<string, unknown>) {
    if (!navigator.onLine || !p.aiEnabled) {
      setAI({ loading: false, text: null, error: t("aiOffline") });
      setPanda({ mood: "offline", msg: t("aiOffline") });
      return;
    }
    setAI({ loading: true, text: null, error: null });
    setPanda({ mood: "thinking", msg: t("pandaThinking") });
    try {
      const res = await fetch(`/api/ai/${action}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data.error === "limit"
            ? "You've used today's AI help. It comes back tomorrow, or ask a grown-up about upgrading."
            : data.error === "premium"
              ? "Asking questions is part of the Individual, Family and School plans."
              : data.error === "input"
                ? "Please ask a short question about this lesson, without personal details."
                : t("aiOffline");
        setAI({ loading: false, text: null, error: msg });
        setPanda({ mood: "encourage", msg });
        return;
      }
      setAI({ loading: false, text: data.text, error: null });
      setPanda({ mood: "happy", msg: t("keepGoing") });
      void recordEvent({ child_id: p.childId, type: action === "hint" || action === "ask" ? action : "explain_again", topic_id: p.lesson.topicId });
    } catch {
      setAI({ loading: false, text: null, error: t("aiOffline") });
      setPanda({ mood: "offline", msg: t("aiOffline") });
    }
  }

  const item = content.quiz[q];

  function check() {
    if (picked === null) return;
    setChecked(true);
    setAI(EMPTY_AI);
    const correct = picked === item.answer;
    setPanda(correct ? { mood: "happy", msg: t("pandaCorrect") } : { mood: "encourage", msg: t("pandaWrong") });
  }

  async function nextQuestion() {
    const all = [...answers, picked!];
    setAnswers(all);
    setPicked(null);
    setChecked(false);
    setAI(EMPTY_AI);
    if (q + 1 < content.quiz.length) {
      setQ(q + 1);
      setPanda({ mood: "idle", msg: `${q + 2} / ${content.quiz.length}` });
      return;
    }
    const score = all.filter((a, i) => a === content.quiz[i].answer).length;
    setStage("done");
    setPanda({ mood: "happy", msg: t("pandaDone") });
    scrollTop();
    setSaved("saving");
    try {
      const r = await recordAttempt({ child_id: p.childId, topic_id: p.lesson.topicId, lesson_id: p.lesson.lessonId, score, total: content.quiz.length, answers: all });
      setSaved(r.queued ? "queued" : "saved");
      void recordEvent({ child_id: p.childId, type: "lesson_completed", topic_id: p.lesson.topicId, payload: { score, total: content.quiz.length } });
    } catch {
      setSaved("queued");
    }
  }

  function restart() {
    setStage("quiz");
    setQ(0);
    setAnswers([]);
    setPicked(null);
    setChecked(false);
    setSaved(null);
    setAI(EMPTY_AI);
    setPanda({ mood: "idle", msg: t("practice") });
  }

  const score = answers.filter((a, i) => a === content.quiz[i]?.answer).length;
  const steps = content.sections.length + content.quiz.length;
  const doneSteps = stage === "lesson" ? section + 1 : stage === "quiz" ? content.sections.length + q + (checked ? 1 : 0) : steps;
  const pct = Math.round((doneSteps / steps) * 100);
  const isRight = checked && picked === item?.answer;

  return (
    <div ref={topRef} className="mx-auto max-w-3xl scroll-mt-24 space-y-6" lang={p.lesson.languageCode}>
      {/* Progress bar with close, like a focused lesson screen */}
      <div className="flex items-center gap-3">
        {p.onExit ? (
          <button type="button" onClick={p.onExit} aria-label={t("backToTopics")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted transition-[background-color,transform] duration-150 hover:bg-raised active:scale-90">
            <X size={24} weight="bold" aria-hidden />
          </button>
        ) : (
          <a href={p.backHref} aria-label={t("backToTopics")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted transition-[background-color,transform] duration-150 hover:bg-raised active:scale-90">
            <X size={24} weight="bold" aria-hidden />
          </a>
        )}
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Lesson progress">
          <div className="relative h-full origin-left rounded-full bg-green transition-transform duration-300 ease-out" style={{ transform: `scaleX(${pct / 100})` }}>
            <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/30" aria-hidden />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {p.lesson.aiGenerated && <span className="chip bg-brown-soft text-brown-ink"><Sparkle size={14} weight="fill" aria-hidden /> {t("aiGenerated")}</span>}
        {p.languageBeta && !p.lesson.fallbackLanguage && <span className="chip bg-gold-soft text-gold-ink">{t("betaTranslation")}</span>}
        {p.isDraftCurriculum && <span className="chip bg-brown-soft text-brown-ink"><Info size={14} weight="fill" aria-hidden /> {t("pendingReview")}</span>}
      </div>
      {p.lesson.fallbackLanguage && <p className="rounded-2xl bg-gold-soft px-4 py-3 text-sm font-bold text-gold-ink">{t("showingEnglish")}</p>}

      <h1 className="text-[1.75rem] leading-tight font-black md:text-[2.25rem]">{content.title}</h1>

      <PandaBuddy name={p.pandaName} mood={panda.mood} message={panda.msg} ttsLang={p.ttsLang} size={76} compact />

      {stage === "lesson" && (
        <div className="space-y-5">
          {section === 0 && <p className="text-lg leading-relaxed">{content.intro}</p>}
          <article key={section} className="animate-rise card space-y-4 p-6 md:p-8">
            <p className="eyebrow">{section + 1} / {content.sections.length}</p>
            <h2 className="text-2xl font-black text-maroon-ink">{content.sections[section].heading}</h2>
            <p className="text-lg leading-relaxed">{content.sections[section].body}</p>
            {content.sections[section].example && (
              <div className="flex gap-3 rounded-2xl bg-green-soft p-4">
                <Lightbulb size={24} weight="fill" className="mt-0.5 shrink-0 text-green-ink" aria-hidden />
                <div>
                  <div className="eyebrow text-green-ink">{t("example")}</div>
                  <p className="mt-0.5 text-lg">{content.sections[section].example}</p>
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
            <ListenButton
              text={[content.sections[section].heading, content.sections[section].body, content.sections[section].example].filter(Boolean).join(". ")}
              lang={p.lesson.languageCode}
              label={t("listen")}
              className="btn-ghost min-h-11 px-4 py-2 text-xs"
            />
            <button
              type="button"
              className="btn-ghost min-h-11 px-4 py-2 text-xs"
              disabled={ai.loading}
              onClick={() => callAI("explain", { topicTitle: p.lesson.topicTitle, sectionHeading: content.sections[section].heading, sectionBody: content.sections[section].body })}
            >
              <ChatCircleDots size={18} weight="fill" aria-hidden /> {t("explainAgain")}
            </button>
            </div>
            <AIBox ai={ai} t={t} />
          </article>

          {section === content.sections.length - 1 && (
            <div className="rounded-2xl border-2 border-dashed border-line-strong p-5">
              <div className="eyebrow">{t("summary")}</div>
              <p className="mt-1 text-lg">{content.summary}</p>
            </div>
          )}

          {p.askEnabled && section === content.sections.length - 1 && (
            <form
              className="card flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                if (askText.trim()) void callAI("ask", { topicTitle: p.lesson.topicTitle, question: askText });
              }}
            >
              <label htmlFor="ask" className="sr-only">{t("askPanda", { panda: p.pandaName })}</label>
              <input id="ask" className="input" maxLength={300} value={askText} onChange={(e) => setAskText(e.target.value)} placeholder={t("askPanda", { panda: p.pandaName })} />
              <button className="btn-green" disabled={ai.loading || !askText.trim()}>{t("ask")}</button>
            </form>
          )}

          <div className="flex justify-between gap-3 border-t border-line pt-5">
            <button className="btn-ghost" disabled={section === 0} onClick={() => { setSection(section - 1); setAI(EMPTY_AI); }}>
              <CaretLeft size={18} weight="bold" aria-hidden /> {t("back")}
            </button>
            {section < content.sections.length - 1 ? (
              <button className="btn-primary min-w-36" onClick={() => { setSection(section + 1); setAI(EMPTY_AI); scrollTop(); }}>
                {t("next")} <CaretRight size={18} weight="bold" aria-hidden />
              </button>
            ) : (
              <button className="btn-green" onClick={() => { setStage("quiz"); setAI(EMPTY_AI); setPanda({ mood: "idle", msg: `1 / ${content.quiz.length}` }); scrollTop(); }}>
                <PencilSimpleLine size={18} weight="bold" aria-hidden /> {t("startPractice")}
              </button>
            )}
          </div>
        </div>
      )}

      {stage === "quiz" && item && (
        <div key={q} className="animate-rise space-y-5">
          <div>
            <p className="eyebrow">{t("practice")} · {q + 1}/{content.quiz.length}</p>
            <h2 className="mt-1 text-2xl leading-snug font-black">{item.question}</h2>
            <ListenButton
              text={`${item.question} ${item.choices.map((c, i) => `${String.fromCharCode(65 + i)}: ${c}`).join(". ")}`}
              lang={p.lesson.languageCode}
              label={t("listen")}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={item.question}>
            {item.choices.map((c, i) => {
              const isAnswer = checked && i === item.answer;
              const isWrongPick = checked && i === picked && picked !== item.answer;
              const selected = picked === i;
              const look = isAnswer
                ? { cls: "border-green bg-green-soft text-green-ink", edge: "var(--cb-green)" }
                : isWrongPick
                  ? { cls: "border-maroon-ink bg-maroon-soft text-maroon-ink", edge: "var(--cb-maroon-ink)" }
                  : selected
                    ? { cls: "border-maroon-ink bg-maroon-soft text-ink", edge: "var(--cb-maroon-ink)" }
                    : { cls: "border-line bg-card text-ink hover:border-line-strong", edge: "var(--cb-line)" };
              return (
                <button
                  key={i}
                  role="radio"
                  aria-checked={selected}
                  disabled={checked}
                  onClick={() => setPicked(i)}
                  className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-bold transition-[transform,box-shadow,border-color,background-color] duration-150 ease-out disabled:cursor-default ${look.cls}`}
                  data-press style={{ "--depth": "4px", "--edge": look.edge } as React.CSSProperties}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 text-sm font-black ${selected || isAnswer ? "border-current" : "border-line text-muted"}`} aria-hidden>
                    {isAnswer ? <Check size={16} weight="bold" /> : isWrongPick ? <X size={16} weight="bold" /> : String.fromCharCode(65 + i)}
                  </span>
                  {c}
                </button>
              );
            })}
          </div>

          <AIBox ai={ai} t={t} />

          {/* Feedback + action bar */}
          <div
            className={`sticky bottom-24 z-10 rounded-[1.5rem] border-2 p-4 transition-colors duration-200 lg:bottom-4 ${
              !checked ? "border-line bg-card" : isRight ? "border-green bg-green-soft" : "border-gold bg-gold-soft"
            }`}
            style={{ boxShadow: "var(--cb-shadow-lift)" }}
          >
            {checked && (
              <div className="animate-pop mb-3 flex items-start gap-3" role="status">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white ${isRight ? "bg-green" : "bg-gold text-on-gold"}`}>
                  {isRight ? <Check size={22} weight="bold" aria-hidden /> : <Lightbulb size={22} weight="fill" aria-hidden />}
                </span>
                <div className="min-w-0">
                  <div className={`text-lg font-black ${isRight ? "text-green-ink" : "text-gold-ink"}`}>{isRight ? t("correct") : t("notQuite")}</div>
                  <p className="text-ink">{item.explanation}</p>
                  {!isRight && (
                    <button
                      className="btn-text -ml-3 mt-1 min-h-9"
                      disabled={ai.loading}
                      onClick={() => callAI("wrong", { question: item.question, choices: item.choices, chosen: picked, answer: item.answer })}
                    >
                      <ChatCircleDots size={18} weight="fill" aria-hidden /> {t("explainAgain")}
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {!checked ? (
                <>
                  <button className="btn-ghost" disabled={ai.loading} onClick={() => callAI("hint", { question: item.question, choices: item.choices })}>
                    <Lightbulb size={18} weight="bold" aria-hidden /> {t("hint")}
                  </button>
                  <button className="btn-primary min-w-40" disabled={picked === null} onClick={check}>{t("checkAnswer")}</button>
                </>
              ) : (
                <button className={`${isRight ? "btn-green" : "btn-gold"} ml-auto min-w-40`} onClick={nextQuestion}>
                  {q + 1 < content.quiz.length ? t("next") : t("finish")} <CaretRight size={18} weight="bold" aria-hidden />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {stage === "done" && (
        <div className="animate-pop shell">
          <div className="shell-core space-y-5 text-center">
            <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-gold-soft text-gold-ink">
              {score === content.quiz.length ? <Trophy size={60} weight="fill" aria-hidden /> : score >= content.quiz.length / 2 ? <HandsClapping size={60} weight="fill" aria-hidden /> : <Barbell size={60} weight="fill" aria-hidden />}
            </div>
            <h2 className="text-[2rem] font-black">{t("yourScore", { score, total: content.quiz.length })}</h2>
            <ol className="flex justify-center gap-1.5" aria-label="Answers">
              {content.quiz.map((qq, i) => (
                <li key={i} className={`h-3 w-8 rounded-full ${answers[i] === qq.answer ? "bg-green" : "bg-gold"}`} aria-label={answers[i] === qq.answer ? t("correct") : t("notQuite")} />
              ))}
            </ol>
            <p className="flex min-h-6 items-center justify-center gap-1.5 text-sm font-bold text-muted" role="status">
              {saved === "saving" ? t("loading") : saved === "queued" ? <><WifiSlash size={16} weight="bold" aria-hidden /> {t("pandaOffline")}</> : saved === "saved" ? <><CheckCircle size={16} weight="fill" className="text-green-ink" aria-hidden /> Saved</> : ""}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button className="btn-ghost" onClick={restart}><ArrowCounterClockwise size={18} weight="bold" aria-hidden /> {t("retry")}</button>
              {p.onExit ? (
                <button className="btn-primary" onClick={p.onExit}>{t("backToTopics")}</button>
              ) : (
                <a className="btn-primary" href={p.backHref}>{t("backToTopics")}</a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AIBox({ ai, t }: { ai: AIState; t: ReturnType<typeof translator> }) {
  if (ai.loading)
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-raised p-4 font-bold text-muted" role="status">
        <CircleNotch size={20} weight="bold" className="animate-spin" aria-hidden /> {t("pandaThinking")}
      </p>
    );
  if (ai.error) return <p className="animate-pop rounded-2xl bg-brown-soft p-4 text-sm font-bold text-brown-ink">{ai.error}</p>;
  if (ai.text)
    return (
      <div className="animate-pop rounded-2xl border-2 border-green/60 bg-card p-5">
        <p className="text-lg whitespace-pre-line">{ai.text}</p>
        <p className="mt-2 flex items-center gap-1 text-xs font-bold text-muted"><Sparkle size={14} weight="fill" aria-hidden /> {t("aiGenerated")}</p>
      </div>
    );
  return null;
}
