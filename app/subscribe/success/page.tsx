import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { PandaBuddy } from "@/components/panda/Panda";
import { requireParent } from "@/lib/session";
import { PLANS } from "@/lib/curriculum/seed-data";

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  await requireParent();
  const { plan } = await searchParams;
  const p = PLANS.find((x) => x.code === plan);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-lg px-4 py-12">
        <div className="card text-center">
          <div className="flex justify-center">
            <PandaBuddy mood="happy" message={`You're all set with ${p?.name ?? "your plan"}! Let's add your children's profiles.`} />
          </div>
          <Link href="/profiles" className="btn-primary mt-6">Continue</Link>
        </div>
      </main>
    </>
  );
}
