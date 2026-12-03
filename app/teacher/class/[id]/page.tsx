import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/session";
import { getClassForTeacher } from "@/lib/data/teacher";
import { relativeTime } from "@/lib/data/progress";
import { SiteHeader } from "@/components/SiteHeader";
import { CurriculumInput } from "./CurriculumInput";
import { deleteTopicAction, removeLearnerAction } from "../../actions";
import { hasAI } from "@/lib/env";

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireTeacher();
  const data = await getClassForTeacher(s, id);
  if (!data) notFound();
  const { cls, learners, topics } = data;

  // Topic-level "needs support" view
  const supportByTopic = new Map<string, { topic: string; names: string[] }>();
  for (const l of learners)
    for (const n of l.progress.needsPractice) {
      const e = supportByTopic.get(n.topic_id) ?? { topic: n.topic, names: [] };
      e.names.push(l.display_name);
      supportByTopic.set(n.topic_id, e);
    }
  const teacherTopics = topics.filter((tp) => tp.class_id === cls.id);
  const seedTopics = topics.filter((tp) => tp.class_id === null);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Link href="/teacher" className="text-sm font-bold text-muted hover:text-maroon">← My classes</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-black">{cls.subjectIcon} {cls.name}</h1>
            <p className="text-muted">{cls.levelName} · {cls.subjectName} · {cls.curriculumName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-2xl bg-maroon-soft px-4 py-2 text-center">
              <div className="text-xs font-bold text-maroon">Class join code</div>
              <div className="font-mono text-2xl font-black tracking-widest text-maroon">{cls.join_code}</div>
            </div>
            <Link href={`/teacher/class/${cls.id}/report`} className="btn-ghost">📄 Learning report</Link>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">
            <section className="card">
              <h2 className="text-xl font-extrabold">Assigned learners ({learners.length})</h2>
              {learners.length === 0 ? (
                <p className="mt-2 text-sm text-muted">
                  No learners yet. Give parents the code <strong className="font-mono">{cls.join_code}</strong>. They enter it in their parent area to link their child.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="text-muted">
                      <tr>
                        <th className="py-2">Learner</th>
                        <th>Last active</th>
                        <th>Quizzes</th>
                        <th>Average</th>
                        <th>Mastered</th>
                        <th>Needs practice</th>
                        <th className="sr-only">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {learners.map((l) => (
                        <tr key={l.id} className="border-t border-line">
                          <td className="py-2 font-bold">{l.display_name}</td>
                          <td>{relativeTime(l.progress.lastActive)}</td>
                          <td>{l.progress.attempts.length}</td>
                          <td>{l.progress.averagePct === null ? "—" : `${l.progress.averagePct}%`}</td>
                          <td>{l.progress.masteredCount}</td>
                          <td>{l.progress.needsPractice.length > 0 ? <span className="chip bg-gold-soft text-brown">⚑ {l.progress.needsPractice.length}</span> : "—"}</td>
                          <td>
                            <form action={removeLearnerAction}>
                              <input type="hidden" name="class_id" value={cls.id} />
                              <input type="hidden" name="child_id" value={l.id} />
                              <button className="text-xs font-bold text-muted hover:text-maroon">Remove</button>
                            </form>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card">
              <h2 className="text-xl font-extrabold">⚑ Learners who need additional support</h2>
              {supportByTopic.size === 0 ? (
                <p className="mt-2 text-sm text-muted">No one is flagged right now. Learners are flagged when their recent practice on a topic is below 50%.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {[...supportByTopic.values()]
                    .sort((a, b) => b.names.length - a.names.length)
                    .map((e) => (
                      <li key={e.topic} className="rounded-2xl bg-gold-soft px-4 py-3">
                        <div className="font-extrabold text-brown">{e.topic}</div>
                        <div className="text-sm">{e.names.join(", ")}</div>
                      </li>
                    ))}
                </ul>
              )}
              <p className="mt-3 text-xs text-muted">These are suggestions from practice results. You decide what support each learner needs.</p>
            </section>

            <section className="card">
              <h2 className="text-xl font-extrabold">Curriculum coverage</h2>
              <p className="text-sm text-muted">A topic shows ✓ once a lesson exists for it. Lessons are created the first time a learner opens the topic.</p>
              <ul className="mt-3 divide-y divide-line text-sm">
                {[...teacherTopics, ...seedTopics].map((tp) => (
                  <li key={tp.id} className="flex items-center justify-between gap-2 py-2">
                    <span>
                      <span className="text-muted">T{tp.term} · </span>
                      {tp.title}
                      {tp.source === "teacher" ? (
                        <span className="chip ml-2 bg-maroon-soft text-maroon">Your topic</span>
                      ) : tp.review_status === "draft" ? (
                        <span className="chip ml-2 bg-brown-soft text-brown">Draft, pending review</span>
                      ) : null}
                    </span>
                    <span className="flex items-center gap-2">
                      {tp.lessonLanguages.length > 0 ? (
                        <span className="chip bg-green-soft text-green">✓ {tp.lessonLanguages.join(", ")}</span>
                      ) : (
                        <span className="chip bg-paper text-muted ring-1 ring-line">No lesson yet</span>
                      )}
                      {tp.source === "teacher" && (
                        <form action={deleteTopicAction}>
                          <input type="hidden" name="class_id" value={cls.id} />
                          <input type="hidden" name="topic_id" value={tp.id} />
                          <button className="text-xs font-bold text-muted hover:text-maroon" aria-label={`Delete ${tp.title}`}>✕</button>
                        </form>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-6">
            <CurriculumInput classId={cls.id} aiAvailable={hasAI()} />
          </aside>
        </div>
      </main>
    </>
  );
}
