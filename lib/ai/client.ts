import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { hasAI } from "@/lib/env";

/**
 * Model choice. Defaults to Claude Opus 5.5 for everything; override with env vars, e.g.
 *   CLASSBRIDGE_AI_MODEL=claude-opus-5-5          (lessons, curriculum parsing)
 *   CLASSBRIDGE_AI_FAST_MODEL=claude-haiku-5-5    (panda lines, hints — short replies)
 */
export const MODEL = process.env.CLASSBRIDGE_AI_MODEL || "claude-opus-5-5";
export const FAST_MODEL = process.env.CLASSBRIDGE_AI_FAST_MODEL || MODEL;

/** Server-side refusal fallback is only available on some models (see Anthropic docs). */
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5", "claude-fable-5-2", "claude-fable-5-1"]);
export function fallbackParams(model: string) {
  return FALLBACK_MODELS.has(model)
    ? { betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[], fallbacks: "default" as const }
    : {};
}

let client: Anthropic | null = null;

export function getAI(): Anthropic | null {
  if (!hasAI()) return null;
  client ??= new Anthropic({ timeout: 90_000, maxRetries: 2 });
  return client;
}

export class AIUnavailableError extends Error {
  constructor(message = "AI is not configured") {
    super(message);
  }
}

/** Turns SDK errors into a short, child-safe message category for the UI. */
export function describeAIError(err: unknown): "unavailable" | "busy" | "refused" | "error" {
  if (err instanceof AIUnavailableError) return "unavailable";
  if (err instanceof Anthropic.RateLimitError) return "busy";
  if (err instanceof Anthropic.APIConnectionError) return "unavailable";
  if (err instanceof Anthropic.AuthenticationError) return "unavailable";
  if (err instanceof Error && err.message === "refused") return "refused";
  return "error";
}
