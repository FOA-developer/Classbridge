/**
 * Brand "tones" for coloured surfaces (unit banners, path nodes, badges). Values are token classes only.
 * Subjects get a stable tone; teacher-published curricula are brown.
 */
export type Tone = "maroon" | "green" | "gold" | "brown";

export const TONE = {
  maroon: { fill: "bg-maroon text-white", edge: "var(--cb-maroon-edge)", soft: "bg-maroon-soft text-maroon-ink", ink: "text-maroon-ink", bar: "bg-maroon" },
  green: { fill: "bg-green text-white", edge: "var(--cb-green-edge)", soft: "bg-green-soft text-green-ink", ink: "text-green-ink", bar: "bg-green" },
  gold: { fill: "bg-gold text-on-gold", edge: "var(--cb-gold-edge)", soft: "bg-gold-soft text-gold-ink", ink: "text-gold-ink", bar: "bg-gold" },
  brown: { fill: "bg-brown text-white", edge: "var(--cb-brown-edge)", soft: "bg-brown-soft text-brown-ink", ink: "text-brown-ink", bar: "bg-brown" },
} as const;

const SUBJECT_TONES: Record<string, Tone> = { math: "maroon", english: "green" };
const FALLBACK: Tone[] = ["maroon", "green", "brown", "gold"];

export function subjectTone(subjectId: string, index = 0): Tone {
  return SUBJECT_TONES[subjectId] ?? FALLBACK[index % FALLBACK.length];
}
