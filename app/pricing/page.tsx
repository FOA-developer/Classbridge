import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PlanGrid } from "@/components/PlanGrid";

export const metadata: Metadata = { title: "Plans & pricing" };

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-4xl font-black">Plans for every family and school</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Start on the Free plan. Upgrade to Individual for one learner, Family for several children, or School to give every
          learner in a teacher&apos;s classes full access. Paid plans are billed monthly, and every plan, including Free, has all available languages.
        </p>
        <div className="mt-8">
          <PlanGrid />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
