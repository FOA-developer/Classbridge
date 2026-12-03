import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { PandaBuddy } from "@/components/panda/Panda";
import { requireSession } from "@/lib/session";
import { PLANS } from "@/lib/curriculum/seed-data";

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const s = await requireSession();
  const teacher = s.account.role === "teacher";
  const { plan } = await searchParams;
  const p = PLANS.find((x) => x.code === plan);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-lg px-4 py-12">
        <div className="card text-center">
          <div className="flex justify-center">
            <PandaBuddy mood="happy" message={
              teacher
                ? `You're all set with the ${p?.name ?? "School"} plan! Every learner in your classes now has full Premium access.`
                : `You're all set with the ${p?.name ?? "new"} plan! Let's go learn.`
            } />
          </div>
          <Link href={teacher ? "/teacher" : "/profiles"} className="btn-primary mt-6">Continue</Link>
        </div>
      </main>
    </>
  );
}
