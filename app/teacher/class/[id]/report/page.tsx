import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/session";
import { getClassForTeacher } from "@/lib/data/teacher";
import { relativeTime } from "@/lib/data/progress";
import { STATUS_LABEL } from "@/lib/progress/mastery";
import { Logo } from "@/components/Logo";
import { PrintButton } from "./PrintButton";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireTeacher();
  const data = await getClassForTeacher(s, id);
  if (!data) notFound();
  const { cls, learners, topics } = data;
  const practised = topics.filter((tp) => learners.some((l) => l.progress.mastery.some((m) => m.topic_id === tp.id)));

  const classAvg = (() => {
    const all = learners.flatMap((l) => l.progress.attempts);
    const t = all.reduce((acc, a) => ({ s: acc.s + a.score, t: acc.t + a.total }), { s: 0, t: 0 });
    return t.t ? Math.round((t.s / t.t) * 100) : null;
  })();

  return (
    <main className="mx-auto max-w-5xl bg-card px-4 py-8 print:px-0">
      <div className="no-print mb-4 flex justify-between">
        <Link href={`/teacher/class/${cls.id}`} className="btn-text -ml-3"><ArrowLeft size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Back to class</Link>
        <PrintButton />
      </div>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-maroon-ink pb-4">
        <div>
          <h1 className="text-[2rem] leading-tight font-black">Learning report · {cls.name}</h1>
          <p className="text-muted">{cls.levelName} · {cls.subjectName} · {cls.curriculumName} · generated {new Date().toLocaleDateString()}</p>
        </div>
        <Logo />
      </header>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Learners", String(learners.length)],
          ["Class average", classAvg === null ? "—" : `${classAvg}%`],
          ["Quizzes completed", String(learners.reduce((n, l) => n + l.progress.attempts.length, 0))],
          ["Topics practised", `${practised.length}/${topics.length}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-paper p-3 text-center">
            <div className="text-2xl font-black">{v}</div>
            <div className="text-xs font-bold text-muted">{k}</div>
          </div>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-black">Topic overview</h2>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-brown-soft">
              <tr>
                <th className="px-2 py-2">Topic</th>
                {learners.map((l) => <th key={l.id} className="px-2 py-2">{l.display_name}</th>)}
              </tr>
            </thead>
            <tbody>
              {practised.map((tp) => (
                <tr key={tp.id} className="border-t border-line">
                  <td className="px-2 py-2 font-semibold">{tp.title}</td>
                  {learners.map((l) => {
                    const m = l.progress.mastery.find((x) => x.topic_id === tp.id);
                    return (
                      <td key={l.id} className={`px-2 py-2 ${m?.status === "needs_practice" ? "bg-gold-soft font-bold text-brown-ink" : m?.status === "mastered" ? "text-green-ink" : ""}`}>
                        {m ? `${STATUS_LABEL[m.status]} (${Math.round(m.score * 100)}%)` : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {practised.length === 0 && (
                <tr><td className="px-2 py-3 text-muted" colSpan={learners.length + 1}>No practice recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        {learners.map((l) => (
          <div key={l.id} className="break-inside-avoid rounded-2xl border border-line p-4">
            <h3 className="text-lg font-black">{l.display_name}</h3>
            <p className="text-sm text-muted">
              Last active {relativeTime(l.progress.lastActive).toLowerCase()} · {l.progress.attempts.length} quizzes · average{" "}
              {l.progress.averagePct === null ? "—" : `${l.progress.averagePct}%`}
            </p>
            {l.progress.needsPractice.length > 0 ? (
              <p className="mt-2 text-sm"><strong className="text-brown-ink">Needs support:</strong> {l.progress.needsPractice.map((n) => n.topic).join(", ")}</p>
            ) : (
              <p className="mt-2 text-sm text-green-ink">No topics flagged.</p>
            )}
          </div>
        ))}
      </section>
      <p className="mt-8 text-xs text-muted">
        These figures come from ClassBridge practice activities and are only a guide. They support your professional judgement and don&apos;t replace it.
      </p>
    </main>
  );
}
