"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BookOpenText } from "@phosphor-icons/react/dist/csr/BookOpenText";
import { Books } from "@phosphor-icons/react/dist/csr/Books";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/csr/ChalkboardTeacher";
import { ChartBar } from "@phosphor-icons/react/dist/csr/ChartBar";
import { Crown } from "@phosphor-icons/react/dist/csr/Crown";
import { FilePlus } from "@phosphor-icons/react/dist/csr/FilePlus";
import { Files } from "@phosphor-icons/react/dist/csr/Files";
import { GearSix } from "@phosphor-icons/react/dist/csr/GearSix";
import { HouseSimple } from "@phosphor-icons/react/dist/csr/HouseSimple";
import { Shield } from "@phosphor-icons/react/dist/csr/Shield";
import { UsersThree } from "@phosphor-icons/react/dist/csr/UsersThree";
import type { Icon } from "@phosphor-icons/react";

/** Icons are referenced by key so server layouts can pass plain data to this client component. */
const ICONS: Record<string, Icon> = {
  home: HouseSimple,
  learn: BookOpenText,
  curricula: Books,
  teachers: ChalkboardTeacher,
  settings: GearSix,
  profiles: UsersThree,
  plan: Crown,
  classes: ChalkboardTeacher,
  publish: FilePlus,
  overview: ChartBar,
  users: UsersThree,
  materials: Files,
  admin: Shield,
};

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS | string; exact?: boolean };

function useIsActive() {
  const pathname = usePathname();
  const search = useSearchParams();
  return (item: NavItem) => {
    const [path, query] = item.href.split("?");
    if (query) {
      const want = new URLSearchParams(query);
      if (pathname !== path) return false;
      for (const [k, v] of want) if ((search.get(k) ?? (k === "tab" ? "overview" : null)) !== v) return false;
      return true;
    }
    return item.exact ? pathname === path : pathname === path || pathname.startsWith(path + "/");
  };
}

/** Desktop sidebar links: icon + small-caps label; the active item is outlined like a pressed tile. */
export function SideNavLinks({ items }: { items: NavItem[] }) {
  const isActive = useIsActive();
  return (
    <ul className="space-y-1.5">
      {items.map((item) => {
        const Ico = ICONS[item.icon] ?? HouseSimple;
        const active = isActive(item);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group flex min-h-12 items-center gap-3.5 rounded-2xl border-2 px-3.5 py-2.5 text-sm font-extrabold tracking-[0.08em] uppercase transition-[background-color,border-color,color] duration-150 ease-out ${
                active ? "border-maroon-ink/50 bg-maroon-soft text-maroon-ink" : "border-transparent text-muted hover:bg-raised hover:text-ink"
              }`}
            >
              <Ico size={26} weight={active ? "fill" : "duotone"} className="shrink-0 transition-transform duration-200 ease-out group-active:scale-90" aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Mobile bottom tab bar (fixed). */
export function BottomTabs({ items }: { items: NavItem[] }) {
  const isActive = useIsActive();
  return (
    <ul className="flex items-stretch justify-around">
      {items.map((item) => {
        const Ico = ICONS[item.icon] ?? HouseSimple;
        const active = isActive(item);
        return (
          <li key={item.href} className="flex-1">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold tracking-wide transition-colors duration-150 ${active ? "text-maroon-ink" : "text-muted"}`}
            >
              <span className={`grid h-8 w-12 place-items-center rounded-full transition-colors duration-200 ${active ? "bg-maroon-soft" : ""}`}>
                <Ico size={22} weight={active ? "fill" : "regular"} aria-hidden />
              </span>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
