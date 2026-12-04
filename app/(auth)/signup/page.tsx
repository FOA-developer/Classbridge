import type { Metadata } from "next";
import { SignUpForm } from "../AuthForms";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ role?: string; plan?: string }> }) {
  const { role, plan } = await searchParams;
  return (
    <>
      <h1 className="text-center text-[1.75rem] leading-tight font-black">Create your ClassBridge account</h1>
      <p className="mt-1 mb-7 text-center text-muted">Parents and guardians create a family account. Teachers create a teacher account.</p>
      <SignUpForm initialRole={role === "teacher" ? "teacher" : "parent"} plan={plan} />
    </>
  );
}
