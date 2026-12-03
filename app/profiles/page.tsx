import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getChildren, requireSubscribedParent } from "@/lib/session";
import { selectChildAction } from "./actions";
import { Logo } from "@/components/Logo";
import { PandaFace } from "@/components/panda/Panda";
import { ReminderBanner } from "@/components/ReminderBanner";
import { CacheProfilesForOffline } from "@/components/CacheProfilesForOffline";
import { PLANS } from "@/lib/curriculum/seed-data";

export const metadata: Metadata = { title: "Who's learning?" };

const AVATAR_BG = ["bg-maroon-soft", "bg-green-soft", "bg-gold-soft", "bg-brown-soft"];

export default async function ProfilesPage() {
  const s = await requireSubscribedParent();
  const children = await getChildren(s);
  if (children.length === 0) redirect("/profiles/new");

  const [{ data: reminders }, { data: levels }] = await Promise.all([
    s.supabase.from("reminders").select("child_id, days, time, active").in("child_id", children.map((c) => c.id)).eq("active", true),
    s.supabase.from("levels").select("id, name").in("id", children.map((c) => c.level_id)),
  ]);
  const levelName = new Map((levels ?? []).map((l) => [l.id, l.name as string]));
  const plan = PLANS.find((p) => p.code === s.subscription?.plan_code);
  const canAdd = !plan || children.length < plan.max_children;

  return (
    <main className="min-h-dvh bg-gradient-to-b from-green-soft to-paper px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/parent" className="btn-ghost px-4 py-2 text-sm">🔒 Parent area</Link>
        </div>
        <div className="mt-10 flex flex-col items-center text-center">
          <PandaFace mood="happy" size={110} />
          <h1 className="mt-3 text-3xl font-black md:text-4xl">Who&apos;s learning today?</h1>
        </div>
        <ReminderBanner
          reminders={(reminders ?? []).map((r) => ({ ...r, name: children.find((c) => c.id === r.child_id)?.display_name ?? "" }))}
        />
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {children.map((c, i) => (
            <form key={c.id} action={selectChildAction}>
              <input type="hidden" name="child_id" value={c.id} />
              <button className="card flex w-full flex-col items-center gap-2 p-6 transition hover:-translate-y-0.5 hover:border-maroon focus-visible:border-maroon">
                <span className={`flex h-20 w-20 items-center justify-center rounded-full text-4xl font-black text-maroon ${AVATAR_BG[i % 4]}`}>
                  {c.display_name.slice(0, 1).toUpperCase()}
                </span>
                <span className="text-xl font-extrabold">{c.display_name}</span>
                <span className="text-sm text-muted">{levelName.get(c.level_id)}</span>
                {c.panda_name && <span className="chip bg-green-soft text-green">🐼 {c.panda_name}</span>}
              </button>
            </form>
          ))}
          {canAdd && (
            <Link href="/profiles/new" className="card flex flex-col items-center justify-center gap-2 border-dashed p-6 text-muted hover:border-maroon hover:text-maroon">
              <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-line text-4xl">+</span>
              <span className="font-extrabold">Add a child</span>
            </Link>
          )}
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Each child has their own profile and progress. Children can&apos;t see or change each other&apos;s learning.
        </p>
      </div>
      <CacheProfilesForOffline />
    </main>
  );
}
