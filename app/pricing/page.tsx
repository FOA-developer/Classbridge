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
        <h1 className="text-4xl font-black">Plans for every family</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Choose an Individual plan for one learner or a Family plan for several children. You&apos;re billed monthly and can
          upgrade to Premium any time. Every plan includes all available languages.
        </p>
        <div className="mt-8">
          <PlanGrid />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
