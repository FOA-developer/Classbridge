import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getChildren, requireParent } from "@/lib/session";
import { selectChildAction } from "./actions";
import { Logo } from "@/components/Logo";
import { PandaFace } from "@/components/panda/Panda";
import { ReminderBanner } from "@/components/ReminderBanner";
import { CacheProfilesForOffline } from "@/components/CacheProfilesForOffline";
import { currentPlan } from "@/lib/entitlements";
import { LockSimple } from "@phosphor-icons/react/dist/ssr/LockSimple";
import { Plus } from "@phosphor-icons/react/dist/ssr/Plus";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr/ShieldCheck";


export const metadata: Metadata = { title: "Who's learning?" };

const AVATAR = ["bg-maroon-soft", "bg-green-soft", "bg-gold-soft", "bg-brown-soft"];

export default async function ProfilesPage() {
  const s = await requireParent();
  const children = await getChildren(s);
  if (children.length === 0) redirect("/profiles/new");

  const [{ data: reminders }, { data: levels }] = await Promise.all([
    s.supabase.from("reminders").select("child_id, days, time, active").in("child_id", children.map((c) => c.id)).eq("active", true),
    s.supabase.from("levels").select("id, name").in("id", children.map((c) => c.level_id)),
  ]);
  const levelName = new Map((levels ?? []).map((l) => [l.id, l.name as string]));
  const canAdd = children.length < currentPlan(s.subscription).max_children;

  return (
    <main className="min-h-dvh px-4 py-6">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/parent" className="btn-ghost min-h-11 px-4 py-2 text-xs">
            <LockSimple size={18} weight="bold" aria-hidden /> Parent area
          </Link>
        </div>
        <div className="animate-rise mt-12 flex flex-col items-center text-center">
          <PandaFace mood="happy" size={104} />
          <h1 className="mt-4 text-[2rem] font-black md:text-[2.75rem]">Who&apos;s learning today?</h1>
          <p className="mt-1 text-muted">Tap your name to start.</p>
        </div>
        <ReminderBanner
          reminders={(reminders ?? []).map((r) => ({ ...r, name: children.find((c) => c.id === r.child_id)?.display_name ?? "" }))}
        />
        <ul className="stagger mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {children.map((c, i) => (
            <li key={c.id}>
              <form action={selectChildAction}>
                <input type="hidden" name="child_id" value={c.id} />
                <button
                  className="group flex w-full flex-col items-center gap-2 rounded-[1.75rem] border-2 border-line bg-card px-4 pt-6 pb-5 transition-[transform,box-shadow,border-color] duration-150 ease-out hover:border-line-strong"
                  data-press style={{ "--depth": "5px", "--edge": "var(--cb-line)" } as React.CSSProperties}
                >
                  <span className={`grid h-24 w-24 place-items-center rounded-full ${AVATAR[i % AVATAR.length]} transition-transform duration-200 ease-out group-hover:scale-105`}>
                    <PandaFace mood="happy" size={72} grounded={false} />
                  </span>
                  <span className="mt-1 text-xl font-black">{c.display_name}</span>
                  <span className="text-sm text-muted">{levelName.get(c.level_id)}</span>
                  {c.panda_name && <span className="chip bg-raised text-muted">with {c.panda_name}</span>}
                </button>
              </form>
            </li>
          ))}
          {canAdd && (
            <li>
              <Link
                href="/profiles/new"
                className="flex h-full min-h-56 w-full flex-col items-center justify-center gap-3 rounded-[1.75rem] border-2 border-dashed border-line-strong text-muted transition-colors duration-150 hover:border-maroon-ink hover:text-maroon-ink"
              >
                <span className="grid h-16 w-16 place-items-center rounded-full bg-raised">
                  <Plus size={28} weight="bold" aria-hidden />
                </span>
                <span className="font-extrabold">Add a child</span>
              </Link>
            </li>
          )}
        </ul>
        <p className="mx-auto mt-10 flex max-w-md items-start justify-center gap-2 text-center text-sm text-muted">
          <ShieldCheck size={18} weight="duotone" className="mt-px shrink-0" aria-hidden />
          Each child has their own profile and progress. Children can&apos;t see or change each other&apos;s learning.
        </p>
      </div>
      <CacheProfilesForOffline />
    </main>
  );
}
