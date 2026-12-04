"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PandaBuddy } from "@/components/panda/Panda";

/** Route error boundary: says what happened and what to do next. Saved work is safe. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <PandaBuddy
        mood={offline ? "offline" : "encourage"}
        message={
          offline
            ? "You're offline, so this page couldn't load. Saved lessons still work in offline learning."
            : "This page didn't load properly. Your saved work is safe. Try again, and if it keeps happening, go back to the home page."
        }
      />
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">Try again</button>
        {offline ? <a href="/offline" className="btn-ghost">Open offline learning</a> : <Link href="/" className="btn-ghost">Home page</Link>}
      </div>
      {error.digest && <p className="mt-6 font-mono text-xs text-muted">Reference: {error.digest}</p>}
    </main>
  );
}
