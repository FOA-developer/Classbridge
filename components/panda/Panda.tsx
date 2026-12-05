"use client";

import { useId, useState } from "react";
import { PandaDefs, pandaIds } from "./shading";
import { PandaFull } from "./PandaFull";
import { ListenButton } from "@/components/ListenButton";
import { t } from "@/lib/i18n/messages";


export type PandaMood = "idle" | "happy" | "thinking" | "encourage" | "offline";

/** The ClassBridge panda study buddy. Gentle animation only (respects reduced-motion). */
export function PandaFace({ mood = "idle", size = 96, talking = false, grounded = true }: { mood?: PandaMood; size?: number; talking?: boolean; grounded?: boolean }) {
  const mouth =
    mood === "happy" ? "M42 64q8 7 16 0" : mood === "thinking" ? "M44 64h12" : mood === "offline" ? "M44 65q6-4 12 0" : "M43 62q7 5 14 0";
  const ids = pandaIds(useId());
  return (
    <span className="relative inline-flex shrink-0 flex-col items-center" style={{ width: size }} aria-hidden="true">
    <svg width={size} height={size} viewBox="0 0 100 100" className="panda-bob relative z-[1]">
      <PandaDefs prefix={ids.prefix} />
      {/* ears */}
      <circle cx="22" cy="24" r="13" fill={ids.dark} />
      <circle cx="78" cy="24" r="13" fill={ids.dark} />
      {/* head */}
      <ellipse cx="50" cy="52" rx="38" ry="35" fill={ids.white} />
      {/* eye patches: pear-shaped, drooping down and outward, like a real giant panda */}
      <path d="M41 39 C 45 43, 44 54, 37 57 C 30 60, 25 55, 27 48 C 29 42, 36 36, 41 39 Z" fill={ids.dark} />
      <path d="M59 39 C 55 43, 56 54, 63 57 C 70 60, 75 55, 73 48 C 71 42, 64 36, 59 39 Z" fill={ids.dark} />
      <g className="panda-eye">
        <circle cx="36" cy="47" r="4" fill="#fff" />
        <circle cx="64" cy="47" r="4" fill="#fff" />
        <circle cx={mood === "thinking" ? 37.5 : 36.5} cy={mood === "thinking" ? 45 : 47.5} r="2" fill="#1b1b1b" />
        <circle cx={mood === "thinking" ? 65.5 : 64.5} cy={mood === "thinking" ? 45 : 47.5} r="2" fill="#1b1b1b" />
      </g>
      {/* nose */}
      <ellipse cx="50" cy="57" rx="5" ry="3.5" fill={ids.dark} />
      <ellipse cx="48.5" cy="55.8" rx="2" ry="1" fill="#ffffff" opacity="0.5" />
      {/* mouth */}
      {talking ? (
        <ellipse className="panda-mouth-talk" cx="50" cy="65" rx="5" ry="4" fill="#1b1b1b" />
      ) : (
        <path d={mouth} fill="none" stroke="#1b1b1b" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {mood === "thinking" && (
        <g fill="var(--cb-card)" stroke="#1b1b1b" strokeWidth="1.5">
          <circle cx="86" cy="12" r="7" />
          <circle cx="78" cy="24" r="2.5" />
        </g>
      )}
    </svg>
    {/* ground shadow, so the panda stands on the page */}
    {grounded && <span className="-mt-[10%] h-[14%] w-[70%] rounded-[50%] bg-ink/15 blur-[3px]" />}
    </span>
  );
}

/**
 * Panda with a speech bubble. When a language is given (ttsLang), a Listen button reads the message aloud
 * (PRD FR17): YarnGPT voices for Hausa, Yorùbá and Igbo, the device voice for English, see ListenButton.
 */
export function PandaBuddy({
  message,
  mood = "idle",
  name,
  ttsLang,
  size = 88,
  compact = false,
  full = false,
}: {
  message: string;
  mood?: PandaMood;
  name?: string | null;
  ttsLang?: string | null;
  size?: number;
  compact?: boolean;
  /** Show the full-body standing panda instead of just the head. */
  full?: boolean;
}) {
  const [talking, setTalking] = useState(false);

  return (
    <div className={`flex items-end gap-3 ${compact ? "" : "py-1"}`}>
      {full ? <PandaFull size={size} talking={talking} /> : <PandaFace mood={mood} size={size} talking={talking} />}
      <div className="animate-pop relative mb-6 max-w-md rounded-3xl rounded-bl-md border-2 border-line bg-card px-4 py-3 shadow-[var(--cb-shadow)]" aria-live="polite">
        {name && <div className="eyebrow text-green-ink">{name}</div>}
        <p className="text-base leading-snug font-semibold">{message}</p>
        {ttsLang && <ListenButton text={message} lang={ttsLang} label={t(ttsLang, "listen")} onPlayingChange={setTalking} />}
      </div>
    </div>
  );
}
