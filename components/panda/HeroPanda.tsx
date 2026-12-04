"use client";

import { useEffect, useId, useState } from "react";
import { PandaDefs, pandaIds } from "./shading";
import { StandingPandaArt } from "./art";

/**
 * Landing-page hero panda. Drawn to a real giant panda's markings (black ears, eye patches, legs and shoulder band;
 * white face, body and rump), holding bamboo. Pose inspired by inspo/pannda.png.
 * Sequence: walks in â†’ stops and waves â†’ says hello in each MVP language, then idles (bob, blink, the odd wave).
 * Purely decorative: the greeting cycle is aria-hidden; a visually hidden caption describes it.
 * Reduced motion: no walk or wave, the greeting stays on "Hello!".
 */
const GREETINGS = [
  { text: "Hello!", lang: "en", name: "English" },
  { text: "Sannu!", lang: "ha", name: "Hausa" },
  { text: "Báwo ni!", lang: "yo", name: "Yorùbá" },
  { text: "Ndewo!", lang: "ig", name: "Igbo" },
  { text: "Sawubona!", lang: "ss", name: "siSwati" },
];


const ENTRANCE_MS = 1900; // walk-in duration before the first greeting

export function HeroPanda() {
  const [i, setI] = useState(0);
  const [talking, setTalking] = useState(false);
  const ids = pandaIds(useId());

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setTalking(true);
      return;
    }
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      setTalking(true);
      interval = setInterval(() => setI((n) => (n + 1) % GREETINGS.length), 1900);
    }, ENTRANCE_MS);
    return () => {
      clearTimeout(start);
      if (interval) clearInterval(interval);
    };
  }, []);

  const g = GREETINGS[i];

  return (
    <figure className="hero-panda relative mx-auto w-full max-w-[26rem] overflow-hidden">
      <figcaption className="sr-only">The ClassBridge panda walks in, waves and says hello in English, Hausa, Yorùbá, Igbo and siSwati.</figcaption>

      {/* Speech bubble */}
      <div className="relative z-10 flex h-24 items-end justify-center" aria-hidden>
        {talking && (
          <div key={i} className="animate-pop relative rounded-3xl border-2 border-line bg-card px-6 py-3 text-center shadow-[var(--cb-shadow)]">
            <span lang={g.lang} className="block text-2xl leading-tight font-black text-maroon-ink md:text-3xl">{g.text}</span>
            <span className="block text-xs font-extrabold tracking-[0.12em] text-muted uppercase">{g.name}</span>
            <span className="absolute -bottom-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-line bg-card" />
          </div>
        )}
      </div>

      <svg viewBox="0 0 260 300" className="relative -mt-1 w-full" role="presentation" aria-hidden>
        <PandaDefs prefix={ids.prefix} />
        {/* ground shadow (travels with the panda, stays on the ground) */}
        <ellipse className="hp-walker" cx="130" cy="288" rx="70" ry="9" fill="#2a1d17" opacity="0.22" filter={ids.blur} />

        <g className="hp-walker">
          <g className="hp-bob">
            <StandingPandaArt ids={ids} talking={talking} />
          </g>
        </g>
      </svg>
    </figure>
  );
}
