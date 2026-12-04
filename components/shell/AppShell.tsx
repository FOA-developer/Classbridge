import { Suspense } from "react";
import Link from "next/link";
import { Logo, LogoMark } from "@/components/Logo";
import { BottomTabs, SideNavLinks, type NavItem } from "./NavLinks";

/**
 * App frame for signed-in areas (learner, parent, teacher, admin):
 * desktop = fixed left sidebar + content; mobile = slim top bar + bottom tabs.
 * `actions` sit top-right (language switch, profile switch…); `sidebarFooter` sits at the bottom of the sidebar.
 */
export function AppShell({
  nav,
  home,
  actions,
  sidebarFooter,
  children,
  label,
}: {
  nav: NavItem[];
  home: string;
  actions?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  children: React.ReactNode;
  /** Accessible name for the navigation landmark */
  label: string;
}) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 hidden h-dvh flex-col border-r border-line px-4 py-6 lg:flex">
        <Link href={home} className="mb-8 px-2" aria-label="ClassBridge home">
          <Logo />
        </Link>
        <nav aria-label={label} className="flex-1">
          <Suspense fallback={null}>
            <SideNavLinks items={nav} />
          </Suspense>
        </nav>
        {sidebarFooter && <div className="mt-6 border-t border-line pt-4">{sidebarFooter}</div>}
      </aside>

      <div className="flex min-w-0 flex-col pb-24 lg:pb-0">
        <header className="no-print sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-md lg:static lg:border-0 lg:bg-transparent lg:backdrop-blur-none">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 lg:px-8 lg:pt-6 lg:pb-0">
            <Link href={home} className="lg:hidden" aria-label="ClassBridge home">
              <LogoMark size={36} />
            </Link>
            <div className="ml-auto flex items-center gap-2">{actions}</div>
          </div>
        </header>
        <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</div>
      </div>

      <nav aria-label={label} className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <Suspense fallback={null}>
          <BottomTabs items={nav.slice(0, 5)} />
        </Suspense>
      </nav>
    </div>
  );
}
