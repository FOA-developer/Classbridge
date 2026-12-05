import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * AI provider and model choice.
 * - OPENROUTER_API_KEY set → all AI goes through OpenRouter (any model id from openrouter.ai/models).
 * - otherwise ANTHROPIC_API_KEY → Anthropic directly.
 * Models (override in .env.local):
 *   CLASSBRIDGE_AI_MODEL       lessons, curriculum parsing
 *   CLASSBRIDGE_AI_FAST_MODEL  hints, explain again, panda lines, topic-title translation
 */
export function usingOpenRouter(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

// OpenRouter defaults are FREE models (the developer can't use paid credits). Google Gemma 4: broad multilingual training.
const DEFAULTS = usingOpenRouter()
  ? { model: "google/gemma-4-31b-it:free", fast: "google/gemma-4-26b-a4b-it:free" }
  : { model: "claude-opus-5-5", fast: "claude-opus-5-5" };

export const MODEL = process.env.CLASSBRIDGE_AI_MODEL || DEFAULTS.model;
export const FAST_MODEL = process.env.CLASSBRIDGE_AI_FAST_MODEL || DEFAULTS.fast;

/** OpenRouter only: models tried in order when the main one is busy or rate-limited (free models often are). */
export const FALLBACK_MODELS_OR = (process.env.CLASSBRIDGE_AI_FALLBACK_MODELS ?? "nvidia/nemotron-3.5-super-vl:free,openrouter/free")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

/** Anthropic server-side refusal fallback (Anthropic provider only; ignored for OpenRouter). */
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5", "claude-fable-5-2", "claude-fable-5-1"]);
export function fallbackParams(model: string) {
  return FALLBACK_MODELS.has(model)
    ? { betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[], fallbacks: "default" as const }
    : {};
}

let client: Anthropic | null = null;

/** Anthropic SDK client (only when not using OpenRouter). */
export function getAnthropic(): Anthropic | null {
  if (usingOpenRouter() || !process.env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic({ timeout: 90_000, maxRetries: 2 });
  return client;
}

export class AIUnavailableError extends Error {
  constructor(message = "AI is not configured") {
    super(message);
  }
}

/** Turns provider errors into a short, child-safe message category for the UI. */
export function describeAIError(err: unknown): "unavailable" | "busy" | "refused" | "error" {
  if (err instanceof AIUnavailableError) return "unavailable";
  const status = (err as { status?: number })?.status;
  if (status === 429) return "busy";
  if (status === 401 || status === 402 || status === 403) return "unavailable";
  if (err instanceof Anthropic.APIConnectionError) return "unavailable";
  if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) return "busy";
  if (err instanceof Error && err.message === "refused") return "refused";
  return "error";
}
