import type { Metadata } from "next";
import Link from "next/link";
import { requireSubscribedParent } from "@/lib/session";
import { Logo } from "@/components/Logo";
import { PinForm } from "./PinForm";

export const metadata: Metadata = { title: "Parent area" };

export default async function PinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const s = await requireSubscribedParent();
  const { next } = await searchParams;
  const setup = !s.account.parent_pin_hash;
  return (
    <main className="flex min-h-dvh items-start justify-center bg-gradient-to-b from-brown-soft to-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          <Link href="/profiles" className="text-sm font-bold text-muted">← Profiles</Link>
        </div>
        <div className="card p-6 text-center">
          <div className="text-4xl" aria-hidden>🔒</div>
          <h1 className="mt-2 text-2xl font-black">{setup ? "Create a parent PIN" : "Parent area"}</h1>
          <p className="mt-1 text-sm text-muted">
            {setup
              ? "This 4-digit PIN keeps account settings and other children's details safe on a shared device."
              : "Enter your 4-digit parent PIN."}
          </p>
          <PinForm setup={setup} next={next ?? "/parent"} />
        </div>
      </div>
    </main>
  );
}
