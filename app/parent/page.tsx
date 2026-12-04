import type { Metadata } from "next";
import Link from "next/link";
import { getChildren, requireParentUnlocked } from "@/lib/session";
import { getProgress, relativeTime } from "@/lib/data/progress";
import { currentPlan } from "@/lib/entitlements";
import { PandaFace } from "@/components/panda/Panda";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { ArrowsClockwise } from "@phosphor-icons/react/dist/ssr/ArrowsClockwise";
import { Bell } from "@phosphor-icons/react/dist/ssr/Bell";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { LockSimple } from "@phosphor-icons/react/dist/ssr/LockSimple";
import { Plus } from "@phosphor-icons/react/dist/ssr/Plus";
import { Star } from "@phosphor-icons/react/dist/ssr/Star";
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
      <main>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[2rem] leading-tight font-black">Hello, {s.account.display_name}</h1>
            <p className="text-muted">Here&apos;s how your children are getting on.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/profiles/new" className="btn-green min-h-11 px-4 py-2 text-xs"><Plus size={18} weight="bold" aria-hidden /> Add child</Link>
            <form action={lockParentAreaAction}><button className="btn-ghost min-h-11 px-4 py-2 text-xs"><LockSimple size={18} weight="bold" aria-hidden /> Lock &amp; switch to child</button></form>
          </div>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-labelledby="kids" className="stagger space-y-4">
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
                <Link key={c.id} href={`/parent/child/${c.id}`} className="card-link group p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-maroon-soft"><PandaFace size={44} mood="happy" grounded={false} /></span>
                      <div>
                        <div className="text-xl font-black">{c.display_name}</div>
                        <div className="text-sm text-muted">{levelName.get(c.level_id)} · learns in {langName.get(c.language_code)} · active {relativeTime(p.lastActive).toLowerCase()}</div>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-extrabold tracking-[0.08em] text-maroon-ink uppercase">View progress <ArrowRight size={16} weight="bold" className="transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden /></span>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <Stat label="Quizzes this week" value={String(p.quizzesThisWeek)} />
                    <Stat label="Average score" value={p.averagePct === null ? "—" : `${p.averagePct}%`} />
                    <Stat label="Topics mastered" value={String(p.masteredCount)} />
                  </dl>
                  {p.needsPractice.length > 0 ? (
                    <p className="mt-4 flex items-start gap-2 rounded-2xl bg-gold-soft px-4 py-3 text-sm text-gold-ink">
                      <ArrowsClockwise size={18} weight="bold" className="mt-px shrink-0" aria-hidden />
                      <span><strong>Needs more practice:</strong> {p.needsPractice.slice(0, 3).map((n) => n.topic).join(", ")}</span>
                    </p>
                  ) : p.attempts.length > 0 ? (
                    <p className="mt-4 flex items-center gap-2 rounded-2xl bg-green-soft px-4 py-3 text-sm text-green-ink"><CheckCircle size={18} weight="fill" aria-hidden /><span><strong>On track</strong>, with no topics needing extra practice right now.</span></p>
                  ) : (
                    <p className="mt-4 text-sm text-muted">No activity yet. Encourage {c.display_name} to try a first lesson!</p>
                  )}
                </Link>
              );
            })}
          </section>

          <aside className="space-y-4">
            <section className="card" aria-labelledby="updates">
              <div className="flex items-center justify-between">
                <h2 id="updates" className="flex items-center gap-2 text-lg font-black">
                  <Bell size={22} weight="duotone" className="text-maroon-ink" aria-hidden /> Learning updates {unread > 0 && <span className="chip bg-maroon text-white">{unread} new</span>}
                </h2>
                {unread > 0 && (
                  <form action={markNotificationsReadAction}><button className="btn-text min-h-9 px-2 text-[11px]">Mark all read</button></form>
                )}
              </div>
              <ul className="mt-4 space-y-2">
                {(notifications ?? []).length === 0 && <li className="text-sm text-muted">Updates appear here when your children complete activities.</li>}
                {(notifications ?? []).map((n) => (
                  <li key={n.id} className={`relative rounded-2xl py-2.5 pr-3 pl-6 text-sm ${n.read_at ? "bg-raised" : "bg-maroon-soft"}`}>
                    {!n.read_at && <span className="absolute top-4 left-2.5 h-2 w-2 rounded-full bg-maroon-ink" aria-label="New" />}
                    <div className="font-bold">{n.title}</div>
                    <div className="text-muted">{n.body} · {relativeTime(n.created_at)}</div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card">
              <h2 className="eyebrow">Your plan</h2>
              <p className="mt-2 text-sm">
                <strong className="text-xl font-black">{plan.name}</strong>
                {s.tier === "premium" && s.subscription && <> · until {new Date(s.subscription.current_period_end).toLocaleDateString()}</>}
              </p>
              <p className="text-xs text-muted">{children.length}/{plan.max_children} child profile{plan.max_children > 1 ? "s" : ""} used</p>
              <Link href="/subscribe" className={`${s.tier === "free" ? "btn-gold" : "btn-ghost"} mt-4 w-full`}>
                {s.tier === "free" ? <><Star size={18} weight="fill" aria-hidden /> Upgrade</> : "Manage plan"}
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
    <div className="flex flex-col-reverse rounded-2xl bg-raised px-3 py-3">
      <dt className="text-xs font-bold text-muted">{label}</dt>
      <dd className="text-2xl font-black tabular-nums">{value}</dd>
    </div>
  );
}
