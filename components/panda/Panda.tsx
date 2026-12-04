"use client";

import { useEffect, useState } from "react";
import { SpeakerHigh } from "@phosphor-icons/react";

export type PandaMood = "idle" | "happy" | "thinking" | "encourage" | "offline";

/** The ClassBridge panda study buddy. Gentle animation only (respects reduced-motion). */
export function PandaFace({ mood = "idle", size = 96, talking = false, grounded = true }: { mood?: PandaMood; size?: number; talking?: boolean; grounded?: boolean }) {
  const mouth =
    mood === "happy" ? "M42 62q8 8 16 0" : mood === "thinking" ? "M44 64h12" : mood === "offline" ? "M44 65q6-4 12 0" : "M43 62q7 5 14 0";
  return (
    <span className="relative inline-flex shrink-0 flex-col items-center" style={{ width: size }} aria-hidden="true">
    <svg width={size} height={size} viewBox="0 0 100 100" className="panda-bob relative z-[1]">
      {/* ears */}
      <circle cx="22" cy="24" r="13" fill="#1b1b1b" />
      <circle cx="78" cy="24" r="13" fill="#1b1b1b" />
      <circle cx="22" cy="24" r="6" fill="var(--cb-maroon)" opacity="0.55" />
      <circle cx="78" cy="24" r="6" fill="var(--cb-maroon)" opacity="0.55" />
      {/* head */}
      <ellipse cx="50" cy="52" rx="38" ry="35" fill="#fff" stroke="#1b1b1b" strokeWidth="2.5" />
      {/* eye patches */}
      <ellipse cx="35" cy="47" rx="10" ry="12" fill="#1b1b1b" transform="rotate(-18 35 47)" />
      <ellipse cx="65" cy="47" rx="10" ry="12" fill="#1b1b1b" transform="rotate(18 65 47)" />
      <g className="panda-eye">
        <circle cx="36" cy="47" r="4" fill="#fff" />
        <circle cx="64" cy="47" r="4" fill="#fff" />
        <circle cx={mood === "thinking" ? 37.5 : 36.5} cy={mood === "thinking" ? 45 : 47.5} r="2" fill="#1b1b1b" />
        <circle cx={mood === "thinking" ? 65.5 : 64.5} cy={mood === "thinking" ? 45 : 47.5} r="2" fill="#1b1b1b" />
      </g>
      {/* nose */}
      <ellipse cx="50" cy="57" rx="5" ry="3.5" fill="#1b1b1b" />
      {/* cheeks */}
      <circle cx="28" cy="62" r="4.5" fill="var(--cb-maroon)" opacity="0.18" />
      <circle cx="72" cy="62" r="4.5" fill="var(--cb-maroon)" opacity="0.18" />
      {/* mouth */}
      {talking ? (
        <ellipse className="panda-mouth-talk" cx="50" cy="65" rx="5" ry="4" fill="var(--cb-maroon)" />
      ) : (
        <path d={mouth} fill="none" stroke="#1b1b1b" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {/* little gold scarf — brand accent */}
      <path d="M26 82q24 10 48 0" fill="none" stroke="var(--cb-gold)" strokeWidth="5" strokeLinecap="round" />
      {mood === "thinking" && (
        <g fill="var(--cb-card)" stroke="#1b1b1b" strokeWidth="1.5">
          <circle cx="86" cy="12" r="7" />
          <circle cx="78" cy="24" r="2.5" />
        </g>
      )}
    </svg>
    {/* ground shadow, so the panda stands on the page */}
    {grounded && <span className="-mt-[10%] h-[14%] w-[70%] rounded-[50%] bg-ink/10" />}
    </span>
  );
}

function findVoice(lang: string | null | undefined): SpeechSynthesisVoice | null {
  if (!lang || typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase())) ?? null;
}

/**
 * Panda with a speech bubble. If the browser has a voice for the learner's language, a speaker button
 * reads the message aloud (PRD FR17). Otherwise the panda shows text only, as the PRD allows.
 */
export function PandaBuddy({
  message,
  mood = "idle",
  name,
  ttsLang,
  size = 88,
  compact = false,
}: {
  message: string;
  mood?: PandaMood;
  name?: string | null;
  ttsLang?: string | null;
  size?: number;
  compact?: boolean;
}) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [talking, setTalking] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const update = () => setVoice(findVoice(ttsLang));
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, [ttsLang]);

  useEffect(() => () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);

  const speak = () => {
    if (!voice) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(message);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.92;
    u.pitch = 1.15;
    u.onstart = () => setTalking(true);
    u.onend = () => setTalking(false);
    u.onerror = () => setTalking(false);
    window.speechSynthesis.speak(u);
  };

  return (
    <div className={`flex items-end gap-3 ${compact ? "" : "py-1"}`}>
      <PandaFace mood={mood} size={size} talking={talking} />
      <div className="animate-pop relative mb-6 max-w-md rounded-3xl rounded-bl-md border-2 border-line bg-card px-4 py-3 shadow-[var(--cb-shadow)]" aria-live="polite">
        {name && <div className="eyebrow text-green-ink">{name}</div>}
        <p className="text-base leading-snug font-semibold">{message}</p>
        {voice && (
          <button
            type="button"
            onClick={speak}
            className="btn-text -ml-3 mt-1 min-h-9"
            aria-label="Listen"
          >
            <SpeakerHigh size={18} weight="fill" aria-hidden /> Listen
          </button>
        )}
      </div>
    </div>
  );
}
