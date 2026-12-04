import Link from "next/link";
import { PandaBuddy } from "@/components/panda/Panda";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <PandaBuddy mood="thinking" message="I looked everywhere, but this page isn't here. It may have moved, or the link has a typo." />
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">Go to the home page</Link>
        <Link href="/profiles" className="btn-ghost">Who&apos;s learning?</Link>
      </div>
    </main>
  );
}
