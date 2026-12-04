"use client";

import { useId } from "react";
import { PandaDefs, pandaIds } from "./shading";
import { StandingPandaArt } from "./art";

/**
 * Full-body standing panda for the speech-bubble buddy: gentle bob, a wave now and then,
 * mouth moves while it talks (Listen). Decorative.
 */
export function PandaFull({ size = 120, talking = false }: { size?: number; talking?: boolean }) {
  const ids = pandaIds(useId());
  return (
    <span className="panda-full relative inline-block shrink-0" style={{ width: size, height: (size * 300) / 260 }} aria-hidden>
      <svg viewBox="0 0 260 300" className="absolute inset-0 h-full w-full overflow-visible">
        <PandaDefs prefix={ids.prefix} />
        <ellipse cx="130" cy="288" rx="70" ry="9" fill="#2a1d17" opacity="0.22" filter={ids.blur} />
        <g className="pf-bob">
          <StandingPandaArt ids={ids} talking={talking} />
        </g>
      </svg>
    </span>
  );
}
