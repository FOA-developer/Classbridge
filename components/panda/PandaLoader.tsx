"use client";

import { useEffect, useId, useState } from "react";
import { PandaDefs, pandaIds } from "./shading";
import { SittingPandaArt } from "./art";

/**
 * Loading state: the ClassBridge panda (same real-panda markings as the hero) sits munching bamboo,
 * then crouches, jumps, does a flip and lands, on a loop. Messages underneath rotate.
 * Reduced motion: the panda sits still and only the message changes.
 */
const MESSAGES = [
  "Loading… good things take time",
  "Munching some bamboo while we get it ready…",
  "Getting your learning space ready…",
  "Almost there…",
];


export function PandaLoader({ size = 200, message, messages = MESSAGES }: { size?: number; message?: string; messages?: { text: string; lang?: string }[] | string[] }) {
  const list = (messages as (string | { text: string; lang?: string })[]).map((m) => (typeof m === "string" ? { text: m } : m));
  const [i, setI] = useState(0);
  const ids = pandaIds(useId());
  useEffect(() => {
    if (message || list.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % list.length), 2600);
    return () => clearInterval(t);
  }, [message, list.length]);
  const current = message ? { text: message } : list[i % list.length];

  return (
    <div className="panda-loader flex flex-col items-center text-center" role="status" aria-live="polite">
      <svg viewBox="0 0 260 260" width={size} height={size} aria-hidden className="overflow-visible">
        <PandaDefs prefix={ids.prefix} />
        {/* shadow shrinks while the panda is in the air */}
        <ellipse className="pl-shadow" cx="130" cy="244" rx="72" ry="8" fill="#2a1d17" opacity="0.22" filter={ids.blur} />

        <g className="pl-jump">
          <SittingPandaArt ids={ids} />
        </g>
      </svg>
      <p key={message ?? i} lang={"lang" in current ? current.lang : undefined} className="animate-rise mt-4 max-w-xs text-lg font-extrabold text-ink">
        {current.text}
      </p>
    </div>
  );
}
