/**
 * Child-safety layer for every AI interaction (PRD §9).
 * - one shared system prompt for child-facing output
 * - input checks on any child free text
 * - output checks before anything is shown
 */

export const CHILD_SAFE_SYSTEM = `You are the learning helper inside ClassBridge, an educational app for primary and secondary school children in Africa.

Rules you always follow:
- Your audience is a child. Use warm, simple, age-appropriate language for the stated class level.
- Stay on the current school topic. If asked about anything else, gently steer back to the lesson.
- Never ask for, repeat or store personal information (full names, addresses, phone numbers, school names, photos, passwords).
- Never include links, URLs, social media handles or contact details.
- No violence, scary content, romance, religion or politics debates, medical, legal or financial advice.
- Use culturally familiar, everyday African examples (markets, food, family, football, farming) where helpful.
- You support teachers and parents — you never replace them. If a child seems upset or unsafe, kindly suggest they talk to a parent, guardian or teacher.
- Be accurate. If you are not sure, say so simply rather than guessing.`;

const MAX_CHILD_INPUT = 300;

const BLOCKED_INPUT_PATTERNS: RegExp[] = [
  /\b\d{7,}\b/, // phone-like numbers
  /[\w.+-]+@[\w-]+\.[\w.]+/, // emails
  /https?:\/\//i,
  /\b(password|passcode|pin code)\b/i,
];

const BLOCKED_OUTPUT_PATTERNS: RegExp[] = [
  /https?:\/\//i,
  /www\./i,
  /[\w.+-]+@[\w-]+\.[\w.]+/,
  /\b(kill yourself|suicide|sex|porn|drugs?|alcohol|gun|weapon)\b/i,
];

export type SafetyResult = { ok: true; text: string } | { ok: false; reason: "too_long" | "personal_info" | "empty" };

export function checkChildInput(raw: string): SafetyResult {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return { ok: false, reason: "empty" };
  if (text.length > MAX_CHILD_INPUT) return { ok: false, reason: "too_long" };
  if (BLOCKED_INPUT_PATTERNS.some((re) => re.test(text))) return { ok: false, reason: "personal_info" };
  return { ok: true, text };
}

/** Returns true when AI output is safe to show to a child. */
export function isSafeOutput(text: string): boolean {
  return !BLOCKED_OUTPUT_PATTERNS.some((re) => re.test(text));
}

/** Collects all strings in a nested value (for checking structured lesson output). */
export function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === "object") return Object.values(value).flatMap(allStrings);
  return [];
}
