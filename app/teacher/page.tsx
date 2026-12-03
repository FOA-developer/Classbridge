import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacher } from "@/lib/session";
import { SiteHeader } from "@/components/SiteHeader";
import { getRefData } from "@/lib/data/learning";
import { CreateClassForm } from "./CreateClassForm";

export const metadata: Metadata = { title: "Teacher dashboard" };

export default async function TeacherHome() {
  const s = await requireTeacher();
  const [{ data: classes }, ref] = await Promise.all([
    s.supabase.from("classes").select("*, class_members(child_id), levels(name), subjects(name, icon), countries(name)").eq("teacher_id", s.userId).order("created_at"),
    getRefData(s.supabase),
  ]);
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
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-3xl font-black">Welcome, {s.account.display_name}</h1>
        <p className="text-muted">Share your class code with parents. Once they link their child, you&apos;ll see that child&apos;s progress here.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <section className="space-y-3" aria-label="Your classes">
            {rows.length === 0 && <div className="card text-muted">You haven&apos;t created a class yet. Start with the form on the right.</div>}
            {rows.map((c) => {
              const learners = c.class_members.length;
              const support = c.class_members.filter((m) => needsByChild.has(m.child_id)).length;
              return (
                <Link key={c.id} href={`/teacher/class/${c.id}`} className="card flex flex-wrap items-center justify-between gap-4 transition hover:border-maroon">
                  <div>
                    <div className="text-xl font-extrabold">{c.subjects.icon} {c.name}</div>
                    <div className="text-sm text-muted">{c.levels.name} · {c.subjects.name} · {c.countries.name}</div>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="chip bg-paper px-3 py-1 text-ink ring-1 ring-line">👥 {learners} learner{learners === 1 ? "" : "s"}</span>
                    {support > 0 && <span className="chip bg-gold-soft px-3 py-1 text-brown">⚑ {support} need support</span>}
                    <span className="chip bg-maroon-soft px-3 py-1 font-mono text-maroon">Code {c.join_code}</span>
                  </div>
                </Link>
              );
            })}
          </section>
          <aside className="card h-fit">
            <h2 className="text-lg font-extrabold">Create a class</h2>
            <CreateClassForm countries={ref.countries} levels={ref.levels} subjects={ref.subjects} defaultCountry={s.account.country_code ?? "NG"} />
          </aside>
        </div>
      </main>
    </>
  );
}
