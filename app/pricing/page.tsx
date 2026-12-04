import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PlanGrid } from "@/components/PlanGrid";

export const metadata: Metadata = { title: "Plans & pricing" };

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pt-14 pb-24 md:pt-20">
        <div className="animate-rise mx-auto mb-14 max-w-2xl text-center">
          <h1 className="text-4xl font-black tracking-[-0.02em] md:text-[3.25rem] md:leading-[1.05]">Start free. Grow when you&apos;re ready.</h1>
          <p className="mt-4 text-lg text-muted">
            Every plan, including Free, has all available languages. Individual is for one learner, Family for up to four, and School gives every learner in a
            teacher&apos;s classes full access.
          </p>
        </div>
        <PlanGrid />
      </main>
      <SiteFooter />
    </>
  );
}
