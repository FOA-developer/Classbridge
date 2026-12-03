import type { Metadata } from "next";
import { SignInForm } from "../AuthForms";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="mb-1 text-2xl font-black">Welcome back</h1>
      <p className="mb-5 text-sm text-muted">Sign in to your family or teacher account.</p>
      <SignInForm next={next} />
    </>
  );
}
