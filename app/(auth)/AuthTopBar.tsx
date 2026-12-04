"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "@phosphor-icons/react/dist/csr/X";

/** Close (back to home) on the left; the "other" auth action on the right. */
export function AuthTopBar() {
  const pathname = usePathname();
  const onLogin = pathname.startsWith("/login");
  return (
    <div className="flex items-center justify-between px-4 pt-4 sm:px-8 sm:pt-8">
      <Link
        href="/"
        aria-label="Close and go to the home page"
        className="grid h-11 w-11 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-150 ease-out hover:bg-raised hover:text-ink active:scale-90"
      >
        <X size={26} weight="bold" aria-hidden />
      </Link>
      {!pathname.startsWith("/onboarding") && (
        <Link href={onLogin ? "/signup" : "/login"} className="btn-ghost min-h-11 px-5 py-2 text-xs text-maroon-ink">
          {onLogin ? "Create account" : "Sign in"}
        </Link>
      )}
    </div>
  );
}
