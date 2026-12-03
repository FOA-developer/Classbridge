"use client";

export function PrintButton() {
  return (
    <button className="btn-primary px-4 py-2 text-sm" onClick={() => window.print()}>
      🖨️ Print / save as PDF
    </button>
  );
}
