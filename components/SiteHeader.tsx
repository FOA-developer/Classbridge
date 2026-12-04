import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getSession } from "@/lib/session";
import { signOutAction } from "@/app/(auth)/actions";
import { isAdminEmail } from "@/lib/env";

/** Public / account-flow header: a floating bar detached from the page edge. */
export async function SiteHeader() {
  const s = await getSession();
  const role = s?.account?.role;
  const link = "rounded-xl px-3 py-2 text-sm font-extrabold text-muted transition-colors duration-150 hover:bg-raised hover:text-ink";
  return (
    <header className="no-print sticky top-0 z-20 px-3 pt-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-[1.25rem] border border-line bg-card/85 py-2 pr-2 pl-4 shadow-[var(--cb-shadow)] backdrop-blur-md">
        <Link href="/" aria-label="ClassBridge home">
          <Logo size={32} />
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center justify-end gap-1">
          <Link href="/pricing" className={`${link} hidden sm:inline-flex`}>Pricing</Link>
          {role === "parent" && (
            <>
              <Link href="/profiles" className={link}>Profiles</Link>
              <Link href="/parent" className={`${link} hidden sm:inline-flex`}>Parent area</Link>
            </>
          )}
          {role === "teacher" && <Link href="/teacher" className={link}>My classes</Link>}
          {isAdminEmail(s?.email) && <Link href="/admin" className={link}>Admin</Link>}
          {s ? (
            <form action={signOutAction}>
              <button className={link}>Sign out</button>
            </form>
          ) : (
            <>
              <Link href="/login" className={link}>Sign in</Link>
              <Link href="/signup" className="btn-primary min-h-10 px-4 py-2 text-xs">Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
