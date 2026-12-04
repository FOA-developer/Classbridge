/**
 * Full-body panda drawings, shared by every animated panda (HeroPanda, PandaLoader, PandaSitStand).
 * Real giant-panda markings with 3D clay shading (see ./shading). Class names (hp-*, pl-*) are animation hooks;
 * each wrapper decides which of them actually animate (globals.css).
 */
import { PANDA_ART, type pandaIds } from "./shading";

type Ids = ReturnType<typeof pandaIds>;
const FUR_LIGHT = PANDA_ART.furLightHi;
const PAD = PANDA_ART.pad;
const EYE_RING = PANDA_ART.eyeRing;
const PUPIL = PANDA_ART.pupil;

/** Standing on hind legs, holding bamboo, right paw raised to wave. viewBox 0 0 260 300. */
export function StandingPandaArt({ ids, talking = false }: { ids: Ids; talking?: boolean }) {
  return (
    <>
            {/* hind legs: black, with dark foot pads */}
            <g className="hp-leg-l">
              <rect x="90" y="226" width="34" height="60" rx="17" fill={ids.dark} />
              <ellipse cx="107" cy="280" rx="11" ry="5" fill={PAD} />
            </g>
            <g className="hp-leg-r">
              <rect x="136" y="226" width="34" height="60" rx="17" fill={ids.dark} />
              <ellipse cx="153" cy="280" rx="11" ry="5" fill={PAD} />
            </g>

            {/* white body and belly */}
            <ellipse cx="130" cy="204" rx="64" ry="62" fill={ids.white} />

            {/* black shoulder band: runs over the shoulders and joins the front legs (the panda's defining marking) */}
            <path d="M66 196 C 66 150, 194 150, 194 196 C 180 182, 160 176, 130 176 C 100 176, 80 182, 66 196 Z" fill={ids.dark} />

            {/* bamboo stalk held in the left paw */}
            <g>
              <rect x="70" y="150" width="11" height="116" rx="5" fill={ids.bamboo} transform="rotate(-8 75 208)" />
              <path d="M66 182l14-2M69 214l14-2M72 246l14-2" stroke="var(--cb-green-edge)" strokeWidth="3" strokeLinecap="round" transform="rotate(-8 75 208)" />
              <path d="M70 156 C 52 146, 44 128, 48 116 C 60 124, 68 138, 70 156 Z" fill="var(--cb-green)" />
              <path d="M74 152 C 82 136, 96 128, 108 128 C 100 140, 88 150, 74 152 Z" fill="var(--cb-green)" />
            </g>
            {/* left front leg, paw wrapped round the bamboo */}
            <path d="M80 188 C 70 200, 70 214, 78 226" stroke={ids.dark} strokeWidth="26" strokeLinecap="round" fill="none" />
            <ellipse cx="80" cy="226" rx="14" ry="12" fill={ids.dark} />

            {/* right front leg, waving */}
            <g className="hp-wave">
              <path d="M180 188 C 200 176, 210 150, 207 124" stroke={ids.dark} strokeWidth="26" strokeLinecap="round" fill="none" />
              <ellipse cx="207" cy="114" rx="17" ry="16" fill={ids.dark} />
              <ellipse cx="207" cy="118" rx="8" ry="6" fill={PAD} />
              <circle cx="198" cy="105" r="3" fill={PAD} />
              <circle cx="207" cy="101" r="3" fill={PAD} />
              <circle cx="216" cy="105" r="3" fill={PAD} />
            </g>

            {/* head casts a soft shadow onto the body */}
            <ellipse cx="130" cy="164" rx="54" ry="13" fill="#2a1d17" opacity="0.22" filter={ids.blur} />
            {/* head */}
            <g className="hp-head">
              {/* round black ears */}
              <circle cx="80" cy="58" r="23" fill={ids.dark} />
              <circle cx="180" cy="58" r="23" fill={ids.dark} />
              {/* broad white face */}
              <ellipse cx="130" cy="104" rx="70" ry="60" fill={ids.white} />
              {/* eye patches: pear-shaped, drooping down and outward */}
              <path d="M112 84 C 122 92, 120 118, 106 126 C 92 134, 80 122, 84 106 C 88 92, 102 77, 112 84 Z" fill={ids.dark} />
              <path d="M148 84 C 138 92, 140 118, 154 126 C 168 134, 180 122, 176 106 C 172 92, 158 77, 148 84 Z" fill={ids.dark} />
              {/* small dark eyes with a bright catch-light */}
              <g className="hp-blink">
                <circle cx="106" cy="102" r="6" fill={EYE_RING} />
                <circle cx="154" cy="102" r="6" fill={EYE_RING} />
                <circle cx="106" cy="102" r="4" fill={PUPIL} />
                <circle cx="154" cy="102" r="4" fill={PUPIL} />
                <circle cx="107.5" cy="100.5" r="1.6" fill={FUR_LIGHT} />
                <circle cx="155.5" cy="100.5" r="1.6" fill={FUR_LIGHT} />
              </g>
              {/* white muzzle, black nose, mouth */}
              <ellipse cx="130" cy="130" rx="22" ry="16" fill={ids.white} />
              <path d="M121 120 C 121 114, 139 114, 139 120 C 139 126, 133 129, 130 129 C 127 129, 121 126, 121 120 Z" fill={ids.dark} />
              <ellipse cx="74" cy="48" rx="8" ry="5" fill="#ffffff" opacity="0.22" filter={ids.softBlur} />
              <ellipse cx="174" cy="48" rx="8" ry="5" fill="#ffffff" opacity="0.18" filter={ids.softBlur} />
              <ellipse cx="126" cy="117" rx="4.5" ry="2.2" fill="#ffffff" opacity="0.5" />
              <path d="M130 129 L130 135" stroke={ids.dark} strokeWidth="2.5" strokeLinecap="round" />
              {talking ? (
                <ellipse className="hp-mouth-talk" cx="130" cy="139" rx="6" ry="4.5" fill={ids.dark} />
              ) : (
                <path d="M121 135 Q125.5 141 130 135 Q134.5 141 139 135" stroke={ids.dark} strokeWidth="2.5" strokeLinecap="round" fill="none" />
              )}
            </g>
          </>
  );
}

/** Sitting, holding bamboo up to the mouth and chewing. viewBox 0 0 260 260. */
export function SittingPandaArt({ ids }: { ids: Ids }) {
  return (
    <>
          {/* sitting back legs, soles forward */}
          <ellipse cx="80" cy="220" rx="30" ry="22" fill={ids.dark} />
          <ellipse cx="180" cy="220" rx="30" ry="22" fill={ids.dark} />
          <ellipse cx="70" cy="226" rx="12" ry="9" fill={PAD} />
          <ellipse cx="190" cy="226" rx="12" ry="9" fill={PAD} />

          {/* white body */}
          <ellipse cx="130" cy="180" rx="64" ry="54" fill={ids.white} />
          {/* black shoulder band joining the front legs */}
          <path d="M66 172 C 66 128, 194 128, 194 172 C 182 182, 160 188, 130 188 C 100 188, 78 182, 66 172 Z" fill={ids.dark} />

          {/* front legs reaching in to hold the bamboo */}
          <path d="M74 170 C 76 186, 90 194, 108 190" stroke={ids.dark} strokeWidth="24" strokeLinecap="round" fill="none" />
          <path d="M186 170 C 176 186, 146 186, 122 172" stroke={ids.dark} strokeWidth="24" strokeLinecap="round" fill="none" />

          {/* head casts a soft shadow onto the body */}
            <ellipse cx="130" cy="146" rx="54" ry="13" fill="#2a1d17" opacity="0.22" filter={ids.blur} />
            {/* head */}
          <circle cx="80" cy="44" r="22" fill={ids.dark} />
          <circle cx="180" cy="44" r="22" fill={ids.dark} />
          <ellipse cx="130" cy="88" rx="68" ry="56" fill={ids.white} />
          <path d="M112 68 C 122 76, 120 102, 106 110 C 92 118, 80 106, 84 90 C 88 76, 102 61, 112 68 Z" fill={ids.dark} />
          <path d="M148 68 C 138 76, 140 102, 154 110 C 168 118, 180 106, 176 90 C 172 76, 158 61, 148 68 Z" fill={ids.dark} />
          <g className="pl-blink">
            <circle cx="106" cy="86" r="6" fill={EYE_RING} />
            <circle cx="154" cy="86" r="6" fill={EYE_RING} />
            <circle cx="106" cy="86" r="4" fill={PUPIL} />
            <circle cx="154" cy="86" r="4" fill={PUPIL} />
            <circle cx="107.5" cy="84.5" r="1.6" fill={FUR_LIGHT} />
            <circle cx="155.5" cy="84.5" r="1.6" fill={FUR_LIGHT} />
          </g>
          <ellipse cx="130" cy="114" rx="22" ry="16" fill={ids.white} />
          <path d="M121 104 C 121 98, 139 98, 139 104 C 139 110, 133 113, 130 113 C 127 113, 121 110, 121 104 Z" fill={ids.dark} />
              <ellipse cx="74" cy="34" rx="8" ry="5" fill="#ffffff" opacity="0.22" filter={ids.softBlur} />
              <ellipse cx="174" cy="34" rx="8" ry="5" fill="#ffffff" opacity="0.18" filter={ids.softBlur} />
              <ellipse cx="126" cy="101" rx="4.5" ry="2.2" fill="#ffffff" opacity="0.5" />
          {/* chewing mouth */}
          <ellipse className="pl-chew" cx="131" cy="122" rx="6" ry="4.5" fill={ids.dark} />

          {/* bamboo: from the paws up to the corner of the mouth (nibbles) */}
          <g className="pl-nibble">
            <g transform="rotate(28 122 165)">
              <rect x="117" y="109" width="10" height="112" rx="5" fill={ids.bamboo} />
              <path d="M115 140h14M115 175h14M115 205h14" stroke="var(--cb-green-edge)" strokeWidth="3" strokeLinecap="round" />
            </g>
            <path d="M150 114 C 166 98, 184 94, 196 98 C 184 108, 168 114, 150 114 Z" fill="var(--cb-green)" />
            <path d="M98 206 C 80 212, 70 226, 72 236 C 84 228, 94 218, 98 206 Z" fill="var(--cb-green)" />
          </g>
          {/* paws gripping the stalk */}
          <ellipse cx="119" cy="171" rx="14" ry="12" fill={ids.dark} />
          <ellipse cx="108" cy="190" rx="14" ry="12" fill={ids.dark} />
        </>
  );
}
