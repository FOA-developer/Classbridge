import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getSession } from "@/lib/session";
import { signOutAction } from "@/app/(auth)/actions";

export async function SiteHeader() {
  const s = await getSession();
  const role = s?.account?.role;
  return (
    <header className="no-print border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="ClassBridge home">
          <Logo />
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm font-bold">
          <Link href="/pricing" className="hidden text-muted hover:text-maroon sm:inline">Pricing</Link>
          {role === "parent" && (
            <>
              <Link href="/profiles" className="text-muted hover:text-maroon">Profiles</Link>
              <Link href="/parent" className="text-muted hover:text-maroon">Parent area</Link>
            </>
          )}
          {role === "teacher" && <Link href="/teacher" className="text-muted hover:text-maroon">My classes</Link>}
          {s ? (
            <form action={signOutAction}>
              <button className="text-muted hover:text-maroon">Sign out</button>
            </form>
          ) : (
            <>
              <Link href="/login" className="text-muted hover:text-maroon">Sign in</Link>
              <Link href="/signup" className="btn-primary px-4 py-2 text-sm">Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
