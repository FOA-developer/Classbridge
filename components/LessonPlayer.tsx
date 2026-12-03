"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayableLesson } from "@/lib/lesson";
import { translator } from "@/lib/i18n/messages";
import { PandaBuddy, type PandaMood } from "@/components/panda/Panda";
import { recordAttempt, recordEvent } from "@/lib/offline/sync";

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

  return (
    <div ref={topRef} className="mx-auto max-w-3xl space-y-5" lang={p.lesson.languageCode}>
      <div className="flex flex-wrap gap-2">
        {p.lesson.aiGenerated && <span className="chip bg-brown-soft text-brown">✨ {t("aiGenerated")}</span>}
        {p.languageBeta && !p.lesson.fallbackLanguage && <span className="chip bg-gold-soft text-brown">{t("betaTranslation")}</span>}
        {p.isDraftCurriculum && <span className="chip bg-brown-soft text-brown">ⓘ {t("pendingReview")}</span>}
      </div>
      {p.lesson.fallbackLanguage && <p className="rounded-2xl bg-gold-soft px-4 py-3 text-sm font-bold text-brown">{t("showingEnglish")}</p>}

      <h1 className="text-3xl font-black">{content.title}</h1>

      <PandaBuddy name={p.pandaName} mood={panda.mood} message={panda.msg} ttsLang={p.ttsLang} size={72} compact />

      {stage === "lesson" && (
        <div className="space-y-4">
          {section === 0 && <p className="text-lg">{content.intro}</p>}
          <ol className="flex gap-1.5" aria-label="Lesson progress">
            {content.sections.map((_, i) => (
              <li key={i} className={`h-2 flex-1 rounded-full ${i <= section ? "bg-green" : "bg-green-soft"}`} aria-current={i === section ? "step" : undefined} />
            ))}
          </ol>
          <article className="card space-y-3">
            <h2 className="text-2xl font-extrabold text-maroon">{content.sections[section].heading}</h2>
            <p className="text-lg leading-relaxed">{content.sections[section].body}</p>
            {content.sections[section].example && (
              <div className="rounded-2xl bg-green-soft p-4">
                <div className="text-xs font-extrabold uppercase text-green">{t("example")}</div>
                <p className="text-lg">{content.sections[section].example}</p>
              </div>
            )}
            <div>
              <button
                type="button"
                className="btn-ghost px-4 py-2 text-sm"
                disabled={ai.loading}
                onClick={() => callAI("explain", { topicTitle: p.lesson.topicTitle, sectionHeading: content.sections[section].heading, sectionBody: content.sections[section].body })}
              >
                🐼 {t("explainAgain")}
              </button>
            </div>
            <AIBox ai={ai} t={t} />
          </article>

          {section === content.sections.length - 1 && (
            <div className="rounded-2xl border-2 border-dashed border-line p-4">
              <div className="text-xs font-extrabold uppercase text-muted">{t("summary")}</div>
              <p className="text-lg">{content.summary}</p>
            </div>
          )}

          {p.askEnabled && section === content.sections.length - 1 && (
            <form
              className="card flex flex-col gap-2 sm:flex-row"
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

          <div className="flex justify-between gap-3">
            <button className="btn-ghost" disabled={section === 0} onClick={() => { setSection(section - 1); setAI(EMPTY_AI); }}>
              ← {t("back")}
            </button>
            {section < content.sections.length - 1 ? (
              <button className="btn-primary" onClick={() => { setSection(section + 1); setAI(EMPTY_AI); scrollTop(); }}>
                {t("next")} →
              </button>
            ) : (
              <button className="btn-green" onClick={() => { setStage("quiz"); setAI(EMPTY_AI); setPanda({ mood: "idle", msg: `1 / ${content.quiz.length}` }); scrollTop(); }}>
                {t("startPractice")} ✏️
              </button>
            )}
          </div>
        </div>
      )}

      {stage === "quiz" && item && (
        <div className="card space-y-4">
          <div className="text-sm font-bold text-muted">{t("practice")} · {q + 1}/{content.quiz.length}</div>
          <h2 className="text-2xl font-extrabold">{item.question}</h2>
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={item.question}>
            {item.choices.map((c, i) => {
              const isAnswer = checked && i === item.answer;
              const isWrongPick = checked && i === picked && picked !== item.answer;
              return (
                <button
                  key={i}
                  role="radio"
                  aria-checked={picked === i}
                  disabled={checked}
                  onClick={() => setPicked(i)}
                  className={`rounded-2xl border-2 px-4 py-4 text-left text-lg font-bold transition ${
                    isAnswer ? "border-green bg-green-soft text-green" : isWrongPick ? "border-maroon bg-maroon-soft text-maroon" : picked === i ? "border-maroon bg-white" : "border-line bg-white hover:border-brown"
                  }`}
                >
                  {isAnswer ? "✓ " : isWrongPick ? "✗ " : ""}{c}
                </button>
              );
            })}
          </div>

          {checked && (
            <div className={`rounded-2xl p-4 ${picked === item.answer ? "bg-green-soft" : "bg-gold-soft"}`} role="status">
              <div className="font-extrabold">{picked === item.answer ? t("correct") : t("notQuite")}</div>
              <p>{item.explanation}</p>
              {picked !== item.answer && (
                <button
                  className="mt-2 text-sm font-bold text-maroon underline"
                  disabled={ai.loading}
                  onClick={() => callAI("wrong", { question: item.question, choices: item.choices, chosen: picked, answer: item.answer })}
                >
                  🐼 {t("explainAgain")}
                </button>
              )}
            </div>
          )}
          <AIBox ai={ai} t={t} />

          <div className="flex flex-wrap justify-between gap-2">
            {!checked ? (
              <>
                <button className="btn-ghost" disabled={ai.loading} onClick={() => callAI("hint", { question: item.question, choices: item.choices })}>
                  💡 {t("hint")}
                </button>
                <button className="btn-primary" disabled={picked === null} onClick={check}>{t("checkAnswer")}</button>
              </>
            ) : (
              <button className="btn-primary ml-auto" onClick={nextQuestion}>
                {q + 1 < content.quiz.length ? `${t("next")} →` : t("finish")}
              </button>
            )}
          </div>
        </div>
      )}

      {stage === "done" && (
        <div className="card space-y-4 text-center">
          <div className="text-5xl" aria-hidden>{score === content.quiz.length ? "🌟" : score >= content.quiz.length / 2 ? "👏" : "💪"}</div>
          <h2 className="text-3xl font-black">{t("yourScore", { score, total: content.quiz.length })}</h2>
          <p className="text-sm font-bold text-muted" role="status">
            {saved === "saving" ? t("loading") : saved === "queued" ? `📶 ${t("pandaOffline")}` : saved === "saved" ? "✓" : ""}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn-ghost" onClick={restart}>↻ {t("retry")}</button>
            {p.onExit ? (
              <button className="btn-primary" onClick={p.onExit}>{t("backToTopics")}</button>
            ) : (
              <a className="btn-primary" href={p.backHref}>{t("backToTopics")}</a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AIBox({ ai, t }: { ai: AIState; t: ReturnType<typeof translator> }) {
  if (ai.loading) return <p className="animate-pulse rounded-2xl bg-paper p-3 text-muted">🐼 {t("pandaThinking")}</p>;
  if (ai.error) return <p className="rounded-2xl bg-brown-soft p-3 text-sm font-semibold text-brown">{ai.error}</p>;
  if (ai.text)
    return (
      <div className="rounded-2xl border-2 border-green bg-white p-4">
        <p className="whitespace-pre-line text-lg">{ai.text}</p>
        <p className="mt-1 text-xs text-muted">✨ {t("aiGenerated")}</p>
      </div>
    );
  return null;
}
