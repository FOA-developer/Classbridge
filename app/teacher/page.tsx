import { Books } from "@phosphor-icons/react/dist/ssr/Books";
import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { Flag } from "@phosphor-icons/react/dist/ssr/Flag";
import { GlobeHemisphereEast } from "@phosphor-icons/react/dist/ssr/GlobeHemisphereEast";
import { Plus } from "@phosphor-icons/react/dist/ssr/Plus";
import { Star } from "@phosphor-icons/react/dist/ssr/Star";
import { UsersThree } from "@phosphor-icons/react/dist/ssr/UsersThree";
import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacher } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { CreateClassForm } from "./CreateClassForm";
import { updateSchoolAction } from "./actions";
import { topicCounts, type Curriculum } from "@/lib/data/curricula";

export const metadata: Metadata = { title: "Teacher dashboard" };

export default async function TeacherHome() {
  const s = await requireTeacher();
  const [{ data: classes }, ref, { data: curriculaRows }, { count: fileCount }] = await Promise.all([
    s.supabase.from("classes").select("*, class_members(child_id), levels(name), subjects(name, icon), countries(name)").eq("teacher_id", s.userId).order("created_at"),
    getRefData(s.supabase),
    s.supabase.from("curricula").select("*").eq("owner_id", s.userId).order("created_at", { ascending: false }),
    s.supabase.from("materials").select("id", { count: "exact", head: true }).eq("owner_id", s.userId),
  ]);
  const curricula = (curriculaRows ?? []) as Curriculum[];
  const counts = await topicCounts(s.supabase, curricula.map((c) => c.id));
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

          <section className="space-y-3" aria-label="Your curricula and materials">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-black"><Books size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Your published curricula &amp; materials</h2>
              <Link href="/teacher/curricula/new" className="btn-green min-h-11 px-4 py-2 text-xs"><Plus size={18} weight="bold" aria-hidden /> New curriculum</Link>
            </div>
            <p className="text-sm text-muted">
              Everything you publish is visible to every ClassBridge user. Learners can add your curricula from your teacher page.
              {curricula.length > 0 && <> You have {curricula.length} curricul{curricula.length === 1 ? "um" : "a"} and {fileCount ?? 0} file{fileCount === 1 ? "" : "s"}.</>}
            </p>
            {curricula.length === 0 && <div className="card text-muted">Nothing published yet. Create a curriculum, then add topics, your own lessons and files.</div>}
            {curricula.map((c) => (
              <Link key={c.id} href={`/teacher/curricula/${c.id}`} className="card-link flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-black">{c.title}</div>
                  <div className="text-sm text-muted">{levelName.get(c.level_id)} · {subjectName.get(c.subject_id)}</div>
                </div>
                <div className="flex gap-2 text-sm">
                  <span className="chip bg-paper px-3 py-1 ring-1 ring-line">{counts.get(c.id) ?? 0} topics</span>
                  {c.hidden ? <span className="chip bg-maroon-soft px-3 py-1 text-maroon-ink">Hidden by admin</span> : <span className="chip bg-green-soft px-3 py-1 text-green-ink"><GlobeHemisphereEast size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Published</span>}
                </div>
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
