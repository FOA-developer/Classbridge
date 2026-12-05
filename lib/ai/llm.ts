import "server-only";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type Anthropic from "@anthropic-ai/sdk";
import { AIUnavailableError, FALLBACK_MODELS_OR, fallbackParams, getAnthropic, usingOpenRouter } from "./client";

/**
 * Provider-neutral calls used by lib/ai/services.ts.
 * - OpenRouter (when OPENROUTER_API_KEY is set): chat completions. Works with free models:
 *     · picks the best JSON mode each model supports (json_schema → json_object → prompt-only), from OpenRouter's model list
 *     · falls back to other models when the first is busy (OpenRouter `models` routing)
 *     · retries once if the JSON doesn't match the schema
 * - Anthropic (when ANTHROPIC_API_KEY is set): Messages API with structured outputs.
 * Callers always get zod-validated data (structured) or plain text (text). Refusals throw Error("refused").
 */

type Call = { model: string; system: string; prompt: string; maxTokens: number; effort?: "low" | "medium"; /** default 120s */ timeoutMs?: number };

const OPENROUTER = "https://openrouter.ai/api/v1";

export class LLMHttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// ───────── What each OpenRouter model supports (cached 6h) ─────────
let capsCache: { at: number; caps: Map<string, string[]> } | null = null;
async function capabilities(): Promise<Map<string, string[]>> {
  if (capsCache && Date.now() - capsCache.at < 6 * 3600 * 1000) return capsCache.caps;
  try {
    const res = await fetch(`${OPENROUTER}/models`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    const data = (await res.json()) as { data?: { id: string; supported_parameters?: string[] }[] };
    const caps = new Map((data.data ?? []).map((m) => [m.id, m.supported_parameters ?? []]));
    capsCache = { at: Date.now(), caps };
    return caps;
  } catch {
    return capsCache?.caps ?? new Map();
  }
}

type JsonMode = "json_schema" | "json_object" | "prompt";
async function jsonModeFor(models: string[]): Promise<JsonMode> {
  const caps = await capabilities();
  const each = models.map((m) => caps.get(m) ?? []);
  // With fallbacks, use what every model in the chain supports.
  if (each.every((p) => p.includes("structured_outputs"))) return "json_schema";
  if (each.every((p) => p.includes("response_format"))) return "json_object";
  return "prompt";
}

async function openRouter(call: Call, extra: Record<string, unknown> = {}): Promise<string> {
  const fallbacks = FALLBACK_MODELS_OR.filter((m) => m !== call.model);
  const res = await fetch(`${OPENROUTER}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      // Optional attribution headers (OpenRouter): app name only, no personal data.
      "X-Title": "ClassBridge",
      ...(process.env.NEXT_PUBLIC_APP_URL ? { "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL } : {}),
    },
    body: JSON.stringify({
      ...(fallbacks.length ? { models: [call.model, ...fallbacks] } : { model: call.model }),
      max_tokens: call.maxTokens,
      messages: [
        { role: "system", content: call.system },
        { role: "user", content: call.prompt },
      ],
      ...extra,
    }),
    signal: AbortSignal.timeout(call.timeoutMs ?? 120_000),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => null)) as {
    model?: string;
    choices?: { message?: { content?: string | null; refusal?: string | null }; finish_reason?: string }[];
    error?: { code?: number | string; message?: string };
  } | null;
  if (!res.ok || data?.error) {
    const status = res.ok ? Number(data?.error?.code) || 500 : res.status;
    throw new LLMHttpError(status, `OpenRouter ${status}: ${data?.error?.message ?? res.statusText}`);
  }
  const choice = data?.choices?.[0];
  if (choice?.message?.refusal || choice?.finish_reason === "content_filter") throw new Error("refused");
  const content = choice?.message?.content?.trim();
  if (!content) throw new Error("empty");
  return content;
}

function parseJson(text: string): unknown {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("The model did not return valid JSON");
  }
}

/** A structured answer validated against `schema`. */
export async function structured<T extends z.ZodType>(schema: T, name: string, call: Call): Promise<z.infer<T>> {
  if (usingOpenRouter()) {
    const jsonSchema = z.toJSONSchema(schema, { target: "draft-7" });
    const mode = await jsonModeFor([call.model, ...FALLBACK_MODELS_OR.filter((m) => m !== call.model)]);
    const extra =
      mode === "json_schema"
        ? { response_format: { type: "json_schema", json_schema: { name, strict: false, schema: jsonSchema } }, provider: { require_parameters: true } }
        : mode === "json_object"
          ? { response_format: { type: "json_object" } }
          : {};
    const instructions = `\n\nReply with ONE JSON object only (no markdown, no commentary) that matches this JSON Schema:\n${JSON.stringify(jsonSchema)}`;
    let lastError: unknown;
    let badJson = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const content = await openRouter(
          { ...call, prompt: call.prompt + instructions + (badJson ? "\n\nYour previous reply did not match the schema. Follow it exactly." : "") },
          extra,
        );
        return schema.parse(parseJson(content));
      } catch (e) {
        lastError = e;
        if (e instanceof Error && e.message === "refused") throw e;
        const status = e instanceof LLMHttpError ? e.status : 0;
        if (status === 401 || status === 402 || status === 403) throw e; // key/credit problems won't fix themselves
        const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
        const transient = timedOut || status === 429 || status >= 500;
        badJson = !transient;
        if (badJson && attempt >= 1) break; // malformed output: one retry is enough
        console.warn(`[ai] ${name}: attempt ${attempt + 1} failed (${timedOut ? "timed out" : status ? `HTTP ${status}` : "invalid JSON"}), retrying…`);
        if (transient) await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
      }
    }
    throw lastError;
  }
  const ai = getAnthropic();
  if (!ai) throw new AIUnavailableError();
  const res = await ai.beta.messages.parse({
    model: call.model,
    max_tokens: call.maxTokens,
    system: call.system,
    output_config: { effort: call.effort ?? "low", format: betaZodOutputFormat(schema) },
    messages: [{ role: "user", content: call.prompt }],
    ...fallbackParams(call.model),
  });
  if (res.stop_reason === "refusal") throw new Error("refused");
  if (!res.parsed_output) throw new Error("empty");
  return res.parsed_output as z.infer<T>;
}

/** A plain-text answer. */
export async function text(call: Call): Promise<string> {
  if (usingOpenRouter()) return openRouter(call);
  const ai = getAnthropic();
  if (!ai) throw new AIUnavailableError();
  const res = await ai.beta.messages.create({
    model: call.model,
    max_tokens: call.maxTokens,
    system: call.system,
    output_config: { effort: call.effort ?? "low" },
    messages: [{ role: "user", content: call.prompt }],
    ...fallbackParams(call.model),
  });
  if (res.stop_reason === "refusal") throw new Error("refused");
  return res.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}
