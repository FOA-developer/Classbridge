import type { Metadata } from "next";
import Link from "next/link";
import { getChildren, isParentUnlocked, requireSubscribedParent } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { ChildForm } from "./ChildForm";
import { Logo } from "@/components/Logo";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Add a child" };

export default async function NewChildPage() {
  const s = await requireSubscribedParent();
  const children = await getChildren(s);
  // Adding a profile is an account control: PIN-protected once the family has one.
  if (children.length > 0 && s.account.parent_pin_hash && !(await isParentUnlocked(s))) redirect("/parent/pin?next=/profiles/new");
  const ref = await getRefData(s.supabase);
  return (
    <main className="min-h-dvh bg-gradient-to-b from-green-soft to-paper px-4 py-8">
      <div className="mx-auto max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          {children.length > 0 && <Link href="/profiles" className="text-sm font-bold text-muted">← Back</Link>}
        </div>
        <div className="card p-6">
          <h1 className="text-2xl font-black">Add a child profile</h1>
          <p className="mt-1 text-sm text-muted">We only ask for what we need to choose the right lessons.</p>
          <ChildForm
            countries={ref.countries}
            levels={ref.levels}
            languages={ref.languages.filter((l) => l.status !== "planned")}
            defaultCountry={s.account.country_code ?? "NG"}
          />
        </div>
      </div>
    </main>
  );
}
