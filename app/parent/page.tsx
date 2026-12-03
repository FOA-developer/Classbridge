import type { Metadata } from "next";
import Link from "next/link";
import { getChildren, requireParentUnlocked } from "@/lib/session";
import { getProgress, relativeTime } from "@/lib/data/progress";
import { SiteHeader } from "@/components/SiteHeader";
import { currentPlan } from "@/lib/entitlements";
import { lockParentAreaAction, markNotificationsReadAction } from "./actions";

export const metadata: Metadata = { title: "Parent dashboard" };

export default async function ParentDashboard() {
  const s = await requireParentUnlocked();
  const children = await getChildren(s);
  const [progress, { data: notifications }, { data: levels }, { data: langs }] = await Promise.all([
    getProgress(s.supabase, children.map((c) => c.id)),
    s.supabase.from("notifications").select("*").eq("account_id", s.userId).order("created_at", { ascending: false }).limit(15),
    s.supabase.from("levels").select("id, name"),
    s.supabase.from("languages").select("code, native_name"),
  ]);
  const levelName = new Map((levels ?? []).map((l) => [l.id, l.name as string]));
  const langName = new Map((langs ?? []).map((l) => [l.code, l.native_name as string]));
  const unread = (notifications ?? []).filter((n) => !n.read_at).length;
  const plan = currentPlan(s.subscription);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-black">Hello, {s.account.display_name}</h1>
            <p className="text-muted">Here&apos;s how your children are getting on.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/profiles/new" className="btn-green px-4 py-2 text-sm">+ Add child</Link>
            <form action={lockParentAreaAction}><button className="btn-ghost px-4 py-2 text-sm">🔒 Lock & go to profiles</button></form>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <section aria-labelledby="kids" className="space-y-4">
            <h2 id="kids" className="sr-only">Children</h2>
            {children.length === 0 && (
              <div className="card text-center">
                <p className="font-bold">No child profiles yet.</p>
                <Link href="/profiles/new" className="btn-primary mt-3">Add your first child</Link>
              </div>
            )}
            {children.map((c) => {
              const p = progress.get(c.id)!;
              return (
                <Link key={c.id} href={`/parent/child/${c.id}`} className="card block transition hover:border-maroon">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-maroon-soft text-xl font-black text-maroon">{c.display_name[0]}</span>
                      <div>
                        <div className="text-xl font-extrabold">{c.display_name}</div>
                        <div className="text-sm text-muted">{levelName.get(c.level_id)} · learns in {langName.get(c.language_code)} · active {relativeTime(p.lastActive).toLowerCase()}</div>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-maroon">View progress →</span>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <Stat label="Quizzes this week" value={String(p.quizzesThisWeek)} />
                    <Stat label="Average score" value={p.averagePct === null ? "—" : `${p.averagePct}%`} />
                    <Stat label="Topics mastered" value={String(p.masteredCount)} />
                  </dl>
                  {p.needsPractice.length > 0 ? (
                    <p className="mt-3 rounded-2xl bg-gold-soft px-3 py-2 text-sm text-brown">
                      <strong>Needs more practice:</strong> {p.needsPractice.slice(0, 3).map((n) => n.topic).join(", ")}
                    </p>
                  ) : p.attempts.length > 0 ? (
                    <p className="mt-3 rounded-2xl bg-green-soft px-3 py-2 text-sm text-green"><strong>On track</strong>, with no topics needing extra practice right now.</p>
                  ) : (
                    <p className="mt-3 text-sm text-muted">No activity yet. Encourage {c.display_name} to try a first lesson!</p>
                  )}
                </Link>
              );
            })}
          </section>

          <aside className="space-y-4">
            <section className="card" aria-labelledby="updates">
              <div className="flex items-center justify-between">
                <h2 id="updates" className="text-lg font-extrabold">
                  Learning updates {unread > 0 && <span className="chip ml-1 bg-maroon text-white">{unread} new</span>}
                </h2>
                {unread > 0 && (
                  <form action={markNotificationsReadAction}><button className="text-xs font-bold text-maroon">Mark all read</button></form>
                )}
              </div>
              <ul className="mt-3 space-y-2">
                {(notifications ?? []).length === 0 && <li className="text-sm text-muted">Updates appear here when your children complete activities.</li>}
                {(notifications ?? []).map((n) => (
                  <li key={n.id} className={`rounded-2xl px-3 py-2 text-sm ${n.read_at ? "bg-paper" : "bg-maroon-soft"}`}>
                    <div className="font-bold">{n.title}</div>
                    <div className="text-muted">{n.body} · {relativeTime(n.created_at)}</div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card">
              <h2 className="text-lg font-extrabold">Subscription</h2>
              <p className="mt-1 text-sm">
                <strong>{plan.name} plan</strong>
                {s.tier === "premium" && s.subscription && <> · until {new Date(s.subscription.current_period_end).toLocaleDateString()}</>}
              </p>
              <p className="text-xs text-muted">{children.length}/{plan.max_children} child profile{plan.max_children > 1 ? "s" : ""} used</p>
              <Link href="/subscribe" className={`${s.tier === "free" ? "btn-gold" : "btn-ghost"} mt-3 w-full px-4 py-2 text-sm`}>
                {s.tier === "free" ? "⭐ Upgrade to Individual or Family" : "Manage plan"}
              </Link>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse rounded-2xl bg-paper px-2 py-3">
      <dt className="text-xs font-bold text-muted">{label}</dt>
      <dd className="text-2xl font-black">{value}</dd>
    </div>
  );
}
