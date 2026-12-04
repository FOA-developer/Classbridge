import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-line bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted">
        <div className="flex items-center gap-2">
          <LogoMark size={24} /> ClassBridge — Every child deserves the opportunity to learn, understand and grow.
        </div>
        <div className="flex gap-4">
          <Link href="/pricing" className="hover:text-maroon-ink">Pricing</Link>
          <Link href="/offline" className="hover:text-maroon-ink">Offline learning</Link>
          <Link href="/status" className="hover:text-maroon-ink">Prototype status</Link>
        </div>
      </div>
    </footer>
  );
}
