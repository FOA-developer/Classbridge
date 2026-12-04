/**
 * Shared "3D clay" shading for the panda illustrations. Light comes from the top-left: each shape gets a
 * radial gradient across its own bounding box (so it looks rounded), plus soft blur filters for cast shadows
 * and glossy highlights. IDs are prefixed per instance (React useId) so several pandas can share a page.
 */
export const PANDA_ART = {
  furDarkHi: "#5a4f4a",
  furDark: "#231c1a",
  furDarkLo: "#0d0908",
  furLightHi: "#ffffff",
  furLight: "#f5f1ed",
  furLightLo: "#cfc5bc",
  pad: "#4a3f3a",
  eyeRing: "#3a302c",
  pupil: "#120d0c",
};

export function pandaIds(raw: string) {
  const p = `pd${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  return {
    white: `url(#${p}-w)`,
    dark: `url(#${p}-d)`,
    bamboo: `url(#${p}-b)`,
    blur: `url(#${p}-blur)`,
    softBlur: `url(#${p}-soft)`,
    prefix: p,
  };
}

export function PandaDefs({ prefix }: { prefix: string }) {
  const a = PANDA_ART;
  return (
    <defs>
      {/* white fur: bright where the light hits, warm grey where it turns away */}
      <radialGradient id={`${prefix}-w`} cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor={a.furLightHi} />
        <stop offset="0.55" stopColor={a.furLight} />
        <stop offset="1" stopColor={a.furLightLo} />
      </radialGradient>
      {/* black fur: a soft sheen on the lit side */}
      <radialGradient id={`${prefix}-d`} cx="0.34" cy="0.28" r="0.85">
        <stop offset="0" stopColor={a.furDarkHi} />
        <stop offset="0.5" stopColor={a.furDark} />
        <stop offset="1" stopColor={a.furDarkLo} />
      </radialGradient>
      {/* bamboo: rounded stalk in the brand green */}
      <linearGradient id={`${prefix}-b`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" style={{ stopColor: "var(--cb-green)" }} stopOpacity="0.75" />
        <stop offset="0.35" style={{ stopColor: "var(--cb-green)" }} />
        <stop offset="1" style={{ stopColor: "var(--cb-green-edge)" }} />
      </linearGradient>
      <filter id={`${prefix}-blur`} x="-30%" y="-80%" width="160%" height="260%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
      <filter id={`${prefix}-soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="2.5" />
      </filter>
    </defs>
  );
}
