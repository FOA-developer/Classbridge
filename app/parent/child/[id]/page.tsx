import Link from "next/link";
import { notFound } from "next/navigation";
import { requireParentUnlocked, withChildEntitlements, type Child } from "@/lib/session";
import { getProgress, relativeTime } from "@/lib/data/progress";
import { getTopicsForChild } from "@/lib/data/learning";
import { SiteHeader } from "@/components/SiteHeader";
import { StatusChip } from "@/components/StatusChip";
import { translator } from "@/lib/i18n/messages";
import { deleteChildAction, joinClassAction, leaveClassAction, saveReminderAction } from "../../actions";
import { OfflineDownloadsManager } from "./OfflineDownloadsManager";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function ChildDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const parent = await requireParentUnlocked();
  const { data: child } = await parent.supabase.from("children").select("*").eq("id", id).eq("parent_id", parent.userId).maybeSingle<Child>();
  if (!child) notFound();
  const s = await withChildEntitlements(parent, child.id);
  const t = translator("en");

  const [progressMap, topics, { data: subjects }, { data: memberships }, { data: reminder }, { data: level }, { data: lang }] = await Promise.all([
    getProgress(s.supabase, [child.id], 90),
    getTopicsForChild(s.supabase, child, s.ent),
    s.supabase.from("subjects").select("*"),
    s.supabase.from("class_members").select("class_id, joined_at, classes(name, join_code)").eq("child_id", child.id),
    s.supabase.from("reminders").select("*").eq("child_id", child.id).maybeSingle(),
    s.supabase.from("levels").select("name").eq("id", child.level_id).maybeSingle(),
    s.supabase.from("languages").select("native_name").eq("code", child.language_code).maybeSingle(),
  ]);
  const p = progressMap.get(child.id)!;
  const detailed = s.ent.detailedReports;
  const classes = (memberships ?? []) as unknown as { class_id: string; joined_at: string; classes: { name: string } | null }[];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Link href="/parent" className="text-sm font-bold text-muted hover:text-maroon">← Parent dashboard</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-3xl font-black">{child.display_name}&apos;s learning</h1>
            <p className="text-muted">{level?.name} · learns in {lang?.native_name} · panda: {child.panda_name ?? "not named yet"} · last active {relativeTime(p.lastActive).toLowerCase()}</p>
            {s.viaSchool && <p className="mt-1 text-sm font-bold text-green">🏫 Full Premium access through their school&apos;s School plan</p>}
          </div>
        </div>
        {sp.joined && <Banner tone="green">Linked to the class. The teacher can now see {child.display_name}&apos;s progress.</Banner>}
        {sp.joinError && <Banner tone="maroon">That class code wasn&apos;t found. Check it with the teacher.</Banner>}
        {sp.reminderSaved && <Banner tone="green">Reminder saved.</Banner>}
        {sp.deleteError && <Banner tone="maroon">Type &ldquo;delete&rdquo; to confirm removing the profile.</Banner>}

        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            {/* Progress by subject */}
            <section className="card">
              <h2 className="text-xl font-extrabold">Progress by subject</h2>
              {(subjects ?? []).map((sub) => {
                const list = topics.filter((tp) => tp.subject_id === sub.id);
                const mastered = list.filter((tp) => tp.status === "mastered").length;
                const practising = list.filter((tp) => tp.status !== "new").length;
                return (
                  <div key={sub.id} className="mt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold">{sub.icon} {sub.name}</h3>
                      <span className="text-sm text-muted">{mastered} mastered · {practising} started · {list.length} topics</span>
                    </div>
                    {detailed ? (
                      <ul className="mt-2 divide-y divide-line">
                        {list.map((tp) => (
                          <li key={tp.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                            <span>{tp.title}{tp.locked && <span className="ml-1 text-muted">🔒</span>}</span>
                            <span className="flex items-center gap-2">
                              {tp.status !== "new" && <span className="text-muted">{Math.round(tp.score * 100)}%</span>}
                              <StatusChip status={tp.status} t={t} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="mt-2 h-3 overflow-hidden rounded-full bg-green-soft">
                        <div className="h-full bg-green" style={{ width: `${list.length ? (mastered / list.length) * 100 : 0}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
              {!detailed && (
                <p className="mt-4 rounded-2xl bg-gold-soft px-3 py-2 text-sm text-brown">
                  ⭐ Premium shows a detailed report for every topic, with scores. <Link href="/subscribe" className="font-bold underline">Upgrade</Link>
                </p>
              )}
            </section>

            {/* Next steps */}
            <section className="card">
              <h2 className="text-xl font-extrabold">Suggested next steps</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {p.needsPractice.slice(0, 3).map((n) => (
                  <li key={n.topic_id}>Sit with {child.display_name} for another practice round on <strong>{n.topic}</strong>. The panda can explain it a different way.</li>
                ))}
                {p.quizzesThisWeek === 0 && <li>No quizzes yet this week. Try setting a learning reminder below.</li>}
                {p.masteredCount > 0 && <li>Celebrate the {p.masteredCount} topic{p.masteredCount > 1 ? "s" : ""} {child.display_name} has mastered!</li>}
                {p.needsPractice.length === 0 && p.quizzesThisWeek > 0 && <li>Great consistency. Keep the routine going.</li>}
              </ul>
            </section>

            {/* Activity history */}
            <section className="card">
              <h2 className="text-xl font-extrabold">Learning history</h2>
              {p.attempts.length === 0 ? (
                <p className="mt-2 text-sm text-muted">No completed activities yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line">
                  {p.attempts.slice(0, detailed ? 30 : 8).map((a, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 py-2 text-sm">
                      <span>
                        <strong>{a.topic}</strong>
                        <span className="text-muted"> · {new Date(a.created_at).toLocaleDateString()}{a.offline ? " · 📶 offline" : ""}</span>
                      </span>
                      <span className={`chip ${a.score / a.total >= 0.8 ? "bg-green-soft text-green" : a.score / a.total < 0.5 ? "bg-gold-soft text-brown" : "bg-paper text-ink"}`}>
                        {a.score}/{a.total}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section className="card">
              <h2 className="text-lg font-extrabold">⏰ Learning reminders</h2>
              <p className="text-sm text-muted">The panda will remind {child.display_name} when it&apos;s learning time on this device.</p>
              <form action={saveReminderAction} className="mt-3 space-y-3">
                <input type="hidden" name="child_id" value={child.id} />
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d, i) => (
                    <label key={d} className="cursor-pointer">
                      <input type="checkbox" name="days" value={i} defaultChecked={(reminder?.days ?? [1, 2, 3, 4, 5]).includes(i)} className="peer sr-only" />
                      <span className="chip bg-paper px-3 py-1.5 text-sm ring-1 ring-line peer-checked:bg-maroon peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-maroon">{d}</span>
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <label className="label mb-0" htmlFor="time">Time</label>
                  <input id="time" name="time" type="time" defaultValue={reminder?.time ?? "16:00"} className="input w-auto py-2" />
                </div>
                <label className="flex items-center gap-2 text-sm font-bold">
                  <input type="checkbox" name="active" defaultChecked={reminder ? reminder.active : true} /> Reminders on
                </label>
                <button className="btn-primary w-full px-4 py-2 text-sm">Save reminder</button>
              </form>
            </section>

            <section className="card">
              <h2 className="text-lg font-extrabold">🧑🏾‍🏫 Teacher&apos;s class</h2>
              {classes.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {classes.map((c) => (
                    <li key={c.class_id} className="flex items-center justify-between gap-2 rounded-2xl bg-paper px-3 py-2 text-sm">
                      <span className="font-bold">{c.classes?.name}</span>
                      <form action={leaveClassAction}>
                        <input type="hidden" name="child_id" value={child.id} />
                        <input type="hidden" name="class_id" value={c.class_id} />
                        <button className="text-xs font-bold text-maroon">Unlink</button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-muted">Not linked to a class yet.</p>
              )}
              <form action={joinClassAction} className="mt-3 flex gap-2">
                <input type="hidden" name="child_id" value={child.id} />
                <label htmlFor="code" className="sr-only">Class code</label>
                <input id="code" name="code" className="input py-2 uppercase" placeholder="Class code" maxLength={8} required />
                <button className="btn-green px-4 py-2 text-sm">Join</button>
              </form>
              <p className="mt-2 text-xs text-muted">Linking lets the teacher see {child.display_name}&apos;s learning progress. You can unlink any time.</p>
            </section>

            <OfflineDownloadsManager childId={child.id} childName={child.display_name} />

            <section className="card border-maroon-soft">
              <h2 className="text-lg font-extrabold text-maroon">Remove profile</h2>
              <p className="text-sm text-muted">This permanently deletes {child.display_name}&apos;s profile and learning history.</p>
              <form action={deleteChildAction} className="mt-2 flex gap-2">
                <input type="hidden" name="child_id" value={child.id} />
                <label htmlFor="confirm" className="sr-only">Type delete to confirm</label>
                <input id="confirm" name="confirm" className="input py-2" placeholder='Type "delete"' />
                <button className="btn px-4 py-2 text-sm text-maroon ring-2 ring-maroon">Delete</button>
              </form>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}

function Banner({ tone, children }: { tone: "green" | "maroon"; children: React.ReactNode }) {
  return (
    <p role="status" className={`mt-4 rounded-2xl px-4 py-3 text-sm font-bold ${tone === "green" ? "bg-green-soft text-green" : "bg-maroon-soft text-maroon"}`}>
      {children}
    </p>
  );
}
