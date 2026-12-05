import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { Flag } from "@phosphor-icons/react/dist/ssr/Flag";
import { Plus } from "@phosphor-icons/react/dist/ssr/Plus";
import { Star } from "@phosphor-icons/react/dist/ssr/Star";
import { UsersThree } from "@phosphor-icons/react/dist/ssr/UsersThree";
import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacher } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { CreateClassForm } from "./CreateClassForm";
import { updateSchoolAction } from "./actions";
import { relativeTime } from "@/lib/data/progress";

export const metadata: Metadata = { title: "Teacher dashboard" };

export default async function TeacherHome() {
  const s = await requireTeacher();
  const [{ data: classes }, ref, { data: noteRows }] = await Promise.all([
    s.supabase.from("classes").select("*, class_members(child_id), levels(name), subjects(name, icon), countries(name)").eq("teacher_id", s.userId).order("created_at"),
    getRefData(s.supabase),
    s.supabase.from("topic_notes").select("topic_id, hidden, updated_at, curriculum_topics(title, level_id, subject_id)").eq("teacher_id", s.userId).order("updated_at", { ascending: false }).limit(20),
  ]);
  const notes = ((noteRows ?? []) as unknown as { topic_id: string; hidden: boolean; updated_at: string; curriculum_topics: { title: string; level_id: string; subject_id: string } | null }[])
    .filter((n) => n.curriculum_topics)
    .map((n) => ({ ...n, ...n.curriculum_topics! }));
  const levelName = new Map(ref.levels.map((l) => [l.id, l.name]));
  const subjectName = new Map(ref.subjects.map((x) => [x.id, x.name]));
  type Row = { id: string; name: string; join_code: string; class_members: { child_id: string }[]; levels: { name: string }; subjects: { name: string; icon: string }; countries: { name: string } };
  const rows = (classes ?? []) as unknown as Row[];

  // Learners needing support across all classes
  const childIds = [...new Set(rows.flatMap((r) => r.class_members.map((m) => m.child_id)))];
  const { data: needs } = childIds.length
    ? await s.supabase.from("topic_mastery").select("child_id").in("child_id", childIds).eq("status", "needs_practice")
    : { data: [] as { child_id: string }[] };
  const needsByChild = new Set((needs ?? []).map((n) => n.child_id));

  return (
    <>
      <main>
        <h1 className="text-[2rem] leading-tight font-black">Welcome, {s.account.display_name}</h1>
        <p className="text-muted">Share your class code with parents. Once they link their child, you&apos;ll see that child&apos;s progress here.</p>
        <form action={updateSchoolAction} className="mt-3 flex max-w-xl flex-wrap items-end gap-2">
          <div className="min-w-56 flex-1">
            <label className="label" htmlFor="school_name">Your school (shown on your public teacher page)</label>
            <input id="school_name" name="school_name" defaultValue={s.account.school_name ?? ""} className="input py-2" placeholder="e.g. Unity Primary School, Lagos…" maxLength={100} />
          </div>
          <button className="btn-ghost px-4 py-2 text-sm">Save</button>
        </form>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
          <section className="space-y-3" aria-label="Your classes">
            <h2 className="text-xl font-black">Your classes</h2>
            {rows.length === 0 && <div className="card text-muted">You haven&apos;t created a class yet. Start with the form on the right.</div>}
            {rows.map((c) => {
              const learners = c.class_members.length;
              const support = c.class_members.filter((m) => needsByChild.has(m.child_id)).length;
              return (
                <Link key={c.id} href={`/teacher/class/${c.id}`} className="card-link flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xl font-black">{c.subjects.icon} {c.name}</div>
                    <div className="text-sm text-muted">{c.levels.name} · {c.subjects.name} · {c.countries.name}</div>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="chip bg-paper px-3 py-1 text-ink ring-1 ring-line"><UsersThree size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{learners} learner{learners === 1 ? "" : "s"}</span>
                    {support > 0 && <span className="chip bg-gold-soft px-3 py-1 text-brown-ink"><Flag size={18} weight="fill" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{support} need support</span>}
                    <span className="chip bg-maroon-soft px-3 py-1 font-mono text-maroon-ink">Code {c.join_code}</span>
                  </div>
                </Link>
              );
            })}
          </section>

          <section className="space-y-3" aria-label="Your notes">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-black">Your notes</h2>
              <Link href="/teacher/notes" className="btn-green min-h-11 px-4 py-2 text-xs"><Plus size={18} weight="bold" aria-hidden /> Add notes</Link>
            </div>
            <p className="text-sm text-muted">
              The official curriculum is set by ClassBridge. Add your notes and files to its topics: children in your classes and children who follow you will see them.
            </p>
            {notes.length === 0 && <div className="card text-muted">No notes yet. Open Notes, pick a class and subject, and add notes to a topic.</div>}
            {notes.map((n) => (
              <Link key={n.topic_id} href={`/teacher/notes/${n.topic_id}`} className="card-link flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-extrabold">{n.title}</div>
                  <div className="text-sm text-muted">{levelName.get(n.level_id)} · {subjectName.get(n.subject_id)} · updated {relativeTime(n.updated_at)}</div>
                </div>
                {n.hidden ? <span className="chip bg-maroon-soft px-3 py-1 text-maroon-ink">Hidden by admin</span> : <span className="chip bg-green-soft px-3 py-1 text-green-ink">Visible to your learners</span>}
              </Link>
            ))}
          </section>
          </div>
          <aside className="space-y-4">
            <section className="card">
              <h2 className="text-lg font-black">Create a class</h2>
              <CreateClassForm countries={ref.countries} levels={ref.levels} subjects={ref.subjects} defaultCountry={s.account.country_code ?? "NG"} />
            </section>
            <section className={`card ${s.tier === "premium" ? "border-green" : "border-2 border-gold"}`}>
              <h2 className="text-lg font-black"><Buildings size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}School plan</h2>
              {s.tier === "premium" && s.subscription ? (
                <p className="mt-1 text-sm">
                  Active until <strong>{new Date(s.subscription.current_period_end).toLocaleDateString()}</strong>. Every learner in your classes has full Premium access.
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted">
                  ClassBridge is free for teachers. With the School plan, every learner linked to your classes gets the full library, unlimited AI help and adaptive practice.
                </p>
              )}
              <Link href="/subscribe" className={`${s.tier === "premium" ? "btn-ghost" : "btn-gold"} mt-3 w-full px-4 py-2 text-sm`}>
                {s.tier === "premium" ? "Manage plan" : <><Star size={18} weight="fill" aria-hidden /> Get the School plan</>}
              </Link>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}
