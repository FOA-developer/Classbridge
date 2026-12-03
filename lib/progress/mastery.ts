/** Isomorphic mastery logic — used on the server and in the offline client. */

export type MasteryStatus = "new" | "learning" | "needs_practice" | "mastered";

export type Mastery = { score: number; attempts: number; status: MasteryStatus };

export const NEW_MASTERY: Mastery = { score: 0, attempts: 0, status: "new" };

/** Weight given to the latest attempt (recent performance matters most). */
const RECENT_WEIGHT = 0.6;

export function statusFor(score: number, attempts: number): MasteryStatus {
  if (attempts === 0) return "new";
  if (score >= 0.8) return "mastered";
  if (score < 0.5) return "needs_practice";
  return "learning";
}

export function updateMastery(prev: Mastery | null, correct: number, total: number): Mastery {
  if (total <= 0) return prev ?? NEW_MASTERY;
  const ratio = Math.max(0, Math.min(1, correct / total));
  const p = prev ?? NEW_MASTERY;
  const score = p.attempts === 0 ? ratio : RECENT_WEIGHT * ratio + (1 - RECENT_WEIGHT) * p.score;
  const rounded = Math.round(score * 1000) / 1000;
  const attempts = p.attempts + 1;
  return { score: rounded, attempts, status: statusFor(rounded, attempts) };
}

export const STATUS_LABEL: Record<MasteryStatus, string> = {
  new: "Not started",
  learning: "Learning",
  needs_practice: "Needs practice",
  mastered: "Mastered",
};
