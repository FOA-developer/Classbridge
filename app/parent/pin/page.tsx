import type { Metadata } from "next";
import Link from "next/link";
import { LockKey } from "@phosphor-icons/react/dist/ssr/LockKey";
import { requireParent } from "@/lib/session";
import { PinForm } from "./PinForm";

export const metadata: Metadata = { title: "Parent area" };

/** PIN gate, styled like a focused dialog: one icon, one question, one action, and a quiet way out. */
export default async function PinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const s = await requireParent();
  const { next } = await searchParams;
  const setup = !s.account.parent_pin_hash;
  return (
    <main className="mx-auto max-w-sm py-6 lg:py-14">
      <div className="animate-pop shell">
        <div className="shell-core text-center">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-maroon-soft text-maroon-ink">
            <LockKey size={40} weight="duotone" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-black">{setup ? "Create a parent PIN" : "Parent area"}</h1>
          <p className="mt-1 text-sm text-muted">
            {setup
              ? "This 4-digit PIN keeps account settings and other children's details safe on a shared device."
              : "Enter your 4-digit parent PIN."}
          </p>
          <PinForm setup={setup} next={next ?? "/parent"} />
          <Link href="/profiles" className="btn-text mt-2">Not now</Link>
        </div>
      </div>
    </main>
  );
}
