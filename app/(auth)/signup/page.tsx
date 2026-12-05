import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { signOutAction } from "../actions";
import { SignUpForm } from "../AuthForms";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ role?: string; plan?: string }> }) {
  const { role, plan } = await searchParams;
  const s = await getSession();
  return (
    <>
      <h1 className="text-center text-[1.75rem] leading-tight font-black">Create your ClassBridge account</h1>
      <p className="mt-1 mb-7 text-center text-muted">Parents and guardians create a family account. Teachers create a teacher account.</p>
      {s && (
        <div role="status" className="mb-6 rounded-2xl border-2 border-gold/60 bg-gold-soft p-4 text-sm text-gold-ink">
          <p className="font-bold">
            You&apos;re already signed in{s.account ? <> as a <strong>{s.account.role}</strong> ({s.account.display_name})</> : null}.
          </p>
          <p className="mt-1">To create a different account (for example a teacher account), sign out first and use a different email.</p>
          <form action={signOutAction} className="mt-3">
            <button className="btn-ghost min-h-10 px-4 py-2 text-xs">Sign out</button>
          </form>
        </div>
      )}
      <SignUpForm initialRole={role === "teacher" ? "teacher" : "parent"} plan={plan} />
    </>
  );
}
