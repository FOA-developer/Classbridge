"use client";

import { Printer } from "@phosphor-icons/react/dist/csr/Printer";

export function PrintButton() {
  return (
    <button className="btn-primary min-h-11 px-4 py-2 text-xs" onClick={() => window.print()}>
      <Printer size={18} weight="bold" aria-hidden /> Print / save as PDF
    </button>
  );
}
