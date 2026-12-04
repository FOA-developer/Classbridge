import type { Metadata } from "next";
import { SignInForm } from "../AuthForms";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-center text-[1.75rem] leading-tight font-black">Welcome back</h1>
      <p className="mt-1 mb-7 text-center text-muted">Sign in to your family or teacher account.</p>
      <SignInForm next={next} />
    </>
  );
}
