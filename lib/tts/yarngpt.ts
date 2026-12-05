import "server-only";

/**
 * YarnGPT text-to-speech (https://yarngpt.ai) for Hausa, Yorùbá, Igbo and English.
 * Server-only: the API key never reaches the browser. Uses the fast path from their docs:
 * POST /api/v1/tts/prepare → ticket, then GET /api/v1/tts/stream/{ticket} (follow the 303 to stored audio).
 * Voices are not hard-coded (their catalogue changes): a voice is picked per language from GET /api/v1/voices,
 * unless YARNGPT_VOICE_<LANG> pins one.
 */

/** Learning languages YarnGPT can speak. siSwati is not supported (falls back to the device's own voice). */
export { SERVER_TTS_LANGS as YARN_LANGS } from "./langs";

const BASE = (process.env.YARNGPT_BASE_URL || "https://api.yarngpt.ai").replace(/\/$/, "");

export function hasYarnGPT() {
  return Boolean(process.env.YARNGPT_API_KEY);
}

export class TtsError extends Error {
  constructor(public code: string, message: string, public status = 503) {
    super(message);
  }
}

function auth() {
  return { Authorization: `Bearer ${process.env.YARNGPT_API_KEY}` };
}

async function apiError(res: Response): Promise<TtsError> {
  const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; trace_id?: string } } | null;
  const code = body?.error?.code ?? `HTTP_${res.status}`;
  console.warn(`[yarngpt] ${res.status} ${code} ${body?.error?.message ?? ""} trace=${body?.error?.trace_id ?? res.headers.get("x-request-id") ?? "?"}`);
  return new TtsError(code, body?.error?.message ?? `YarnGPT answered ${res.status}`, res.status === 429 ? 429 : 503);
}

// ───────── Voices (cached for an hour) ─────────
type Voice = { id: string; languages: string[]; isDefault: boolean };
let voiceCache: { at: number; voices: Voice[] } | null = null;

function normaliseVoices(raw: unknown): Voice[] {
  const list = Array.isArray(raw) ? raw : ((raw as { voices?: unknown[]; data?: unknown[] })?.voices ?? (raw as { data?: unknown[] })?.data ?? []);
  return (list as Record<string, unknown>[])
    .map((v) => {
      const id = String(v.id ?? v.name ?? v.voice ?? "");
      const langs = ([] as unknown[])
        .concat(v.languages ?? [], v.language ?? [], v.lang ?? [], v.locale ?? [])
        .flat()
        .map((l) => String(typeof l === "object" && l ? ((l as { code?: string }).code ?? "") : l).toLowerCase().slice(0, 2));
      return { id, languages: langs.filter(Boolean), isDefault: Boolean(v.default) };
    })
    .filter((v) => v.id);
}

async function voices(): Promise<Voice[]> {
  if (voiceCache && Date.now() - voiceCache.at < 60 * 60 * 1000) return voiceCache.voices;
  const res = await fetch(`${BASE}/api/v1/voices`, { headers: auth(), cache: "no-store" });
  if (!res.ok) throw await apiError(res);
  const list = normaliseVoices(await res.json());
  voiceCache = { at: Date.now(), voices: list };
  return list;
}

/** A voice for the language: pinned in env, else one listing the language, else the provider default (undefined). */
export async function voiceFor(lang: string): Promise<string | undefined> {
  const pinned = process.env[`YARNGPT_VOICE_${lang.toUpperCase()}`];
  if (pinned) return pinned;
  try {
    const list = await voices();
    return list.find((v) => v.languages.includes(lang))?.id ?? list.find((v) => v.isDefault)?.id;
  } catch {
    return undefined; // let YarnGPT use its own default
  }
}

// ───────── Synthesis ─────────
/** Returns MP3 bytes for the text, spoken by a voice for `lang`. Retries a transient 500/503 once. */
export async function synthesize(text: string, lang: string): Promise<{ audio: ArrayBuffer; voice: string | undefined }> {
  if (!hasYarnGPT()) throw new TtsError("NOT_CONFIGURED", "YARNGPT_API_KEY is not set", 501);
  const voice = await voiceFor(lang);
  const body = JSON.stringify({ text, ...(voice ? { voice } : {}), output_format: "mp3" });

  let prep = await fetch(`${BASE}/api/v1/tts/prepare`, { method: "POST", headers: { ...auth(), "Content-Type": "application/json" }, body, cache: "no-store" });
  if (prep.status === 500 || prep.status === 503) {
    await new Promise((r) => setTimeout(r, 800));
    prep = await fetch(`${BASE}/api/v1/tts/prepare`, { method: "POST", headers: { ...auth(), "Content-Type": "application/json" }, body, cache: "no-store" });
  }
  if (!prep.ok) throw await apiError(prep);
  const { stream_url } = (await prep.json()) as { stream_url?: string };
  if (!stream_url) throw new TtsError("NO_TICKET", "YarnGPT returned no stream URL");

  // The ticket is the credential on this leg; follow the 303 to stored audio.
  const url = stream_url.startsWith("http") ? stream_url : `${BASE}${stream_url}`;
  let res = await fetch(url, { redirect: "follow", cache: "no-store" });
  if (res.status === 503) {
    const wait = Number(res.headers.get("retry-after") ?? "1");
    await new Promise((r) => setTimeout(r, Math.min(5, wait) * 1000));
    res = await fetch(url, { redirect: "follow", cache: "no-store" });
  }
  if (!res.ok) throw await apiError(res);
  const audio = await res.arrayBuffer();
  // A truncated or empty result can still come back 200 (their docs): check the size.
  if (audio.byteLength < 1500) throw new TtsError("EMPTY_AUDIO", "YarnGPT returned too little audio");
  return { audio, voice };
}
