/**
 * Placeholder logo: a cloud-bridge arching over a simplified silhouette of Africa.
 * Works in full colour and single colour (pass mono). To be replaced by the Graphics Designer's final mark.
 */
export function LogoMark({ size = 40, mono = false }: { size?: number; mono?: boolean }) {
  const maroon = mono ? "currentColor" : "var(--cb-maroon)";
  const green = mono ? "currentColor" : "var(--cb-green)";
  const gold = mono ? "currentColor" : "var(--cb-gold)";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="ClassBridge logo">
      {/* Africa silhouette (simplified) */}
      <path
        d="M24 14c4-2 9-2 12 0l4 1 3 4 4 1 2 4-1 4 3 3-2 4-4 2-2 5-3 4-1 5-4 3-3-2-1-5-2-4 0-5-4-3-4-1-3-4 0-4 2-4 3-4z"
        fill={green}
        opacity={mono ? 0.35 : 1}
      />
      {/* Bridge arch */}
      <path d="M6 44c8-16 44-16 52 0" fill="none" stroke={maroon} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M14 38v8M24 34v12M40 34v12M50 38v8" stroke={maroon} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M4 47h56" stroke={maroon} strokeWidth="4" strokeLinecap="round" />
      {/* Cloud */}
      <path
        d="M41 12a6 6 0 0 1 11.5 1.5A4.5 4.5 0 0 1 52 22H39a4.5 4.5 0 0 1 2-10z"
        fill={mono ? "currentColor" : "var(--cb-card)"}
        stroke={gold}
        strokeWidth="2.5"
      />
    </svg>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className="text-xl font-extrabold tracking-tight">
        <span className="text-maroon-ink">Class</span>
        <span className="text-green-ink">Bridge</span>
      </span>
    </span>
  );
}
