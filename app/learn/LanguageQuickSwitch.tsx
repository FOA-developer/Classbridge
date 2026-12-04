"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import { Translate } from "@phosphor-icons/react/dist/csr/Translate";
import { quickLanguageAction } from "./actions";

export function LanguageQuickSwitch({ current, languages, label }: { current: string; languages: { code: string; native_name: string; status: string }[]; label: string }) {
  const pathname = usePathname();
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form action={quickLanguageAction} ref={formRef}>
      <input type="hidden" name="back" value={pathname} />
      <label className="sr-only" htmlFor="quick-lang">{label}</label>
      <span className="relative inline-flex items-center">
        <Translate size={18} weight="bold" className="pointer-events-none absolute left-3 text-maroon-ink" aria-hidden />
        <select
          id="quick-lang"
          name="language_code"
          defaultValue={current}
          onChange={() => formRef.current?.requestSubmit()}
          className="min-h-11 appearance-none rounded-2xl border-2 border-line bg-card py-2 pr-9 pl-9 text-sm font-extrabold text-ink transition-colors duration-150 hover:border-line-strong"
          data-press style={{ "--depth": "3px", "--edge": "var(--cb-line)" } as React.CSSProperties}
        >
          {languages.map((l) => (
            <option key={l.code} value={l.code}>{l.native_name}{l.status === "beta" ? " (beta)" : ""}</option>
          ))}
        </select>
        <CaretDown size={14} weight="bold" className="pointer-events-none absolute right-3 text-muted" aria-hidden />
      </span>
    </form>
  );
}
