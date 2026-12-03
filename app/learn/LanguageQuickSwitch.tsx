"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { quickLanguageAction } from "./actions";

export function LanguageQuickSwitch({ current, languages, label }: { current: string; languages: { code: string; native_name: string; status: string }[]; label: string }) {
  const pathname = usePathname();
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form action={quickLanguageAction} ref={formRef}>
      <input type="hidden" name="back" value={pathname} />
      <label className="sr-only" htmlFor="quick-lang">{label}</label>
      <select
        id="quick-lang"
        name="language_code"
        defaultValue={current}
        onChange={() => formRef.current?.requestSubmit()}
        className="rounded-2xl border-2 border-line bg-white px-3 py-2 text-sm font-bold"
      >
        {languages.map((l) => (
          <option key={l.code} value={l.code}>🗣️ {l.native_name}{l.status === "beta" ? " (beta)" : ""}</option>
        ))}
      </select>
    </form>
  );
}
