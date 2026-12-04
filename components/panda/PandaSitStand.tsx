"use client";

import { useId } from "react";
import { PandaDefs, pandaIds } from "./shading";
import { SittingPandaArt, StandingPandaArt } from "./art";

/**
 * Full-body panda that loops through a little routine (8s):
 * sits munching bamboo → stands up and waves → sits back down to eat again.
 * Used where children meet their panda (naming screen). Reduced motion: sits and eats, no standing.
 */
export function PandaSitStand({ size = 220 }: { size?: number }) {
  const ids = pandaIds(useId());
  return (
    <div className="panda-sitstand relative mx-auto" style={{ width: size, height: (size * 300) / 260 }} aria-hidden>
      <svg viewBox="0 0 260 300" className="absolute inset-0 h-full w-full overflow-visible">
        <PandaDefs prefix={ids.prefix} />
        <ellipse className="ps-shadow" cx="130" cy="286" rx="72" ry="9" fill="#2a1d17" opacity="0.22" filter={ids.blur} />
        <g className="ps-sit">
          <g transform="translate(0 40)">
            <SittingPandaArt ids={ids} />
          </g>
        </g>
        <g className="ps-stand">
          <StandingPandaArt ids={ids} />
        </g>
      </svg>
    </div>
  );
}
