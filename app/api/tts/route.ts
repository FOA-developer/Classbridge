import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import { TtsError, YARN_LANGS, hasYarnGPT, synthesize, voiceFor } from "@/lib/tts/yarngpt";

export const maxDuration = 60;

const BUCKET = "tts";
const Body = z.object({ text: z.string().trim().min(1).max(1200), lang: z.string().min(2).max(5) });

/**
 * Spoken audio for a piece of ClassBridge text (panda messages, lesson sections, quiz questions).
 * Each (voice, language, text) is generated once with YarnGPT, saved in the private "tts" storage bucket,
 * and replayed from there, so credits are only spent the first time. Signed-in users only.
 * Answers { url } (a signed link, ~1 hour) or { error }: "not_configured" | "unsupported_language" | "unavailable".
 */
/** Lets the Listen button know whether the server voice is set up, without spending anything. */
export async function GET() {
  return NextResponse.json({ configured: hasYarnGPT() && hasServiceRole(), languages: YARN_LANGS });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { text, lang } = parsed.data;

  if (!YARN_LANGS.includes(lang)) return NextResponse.json({ error: "unsupported_language" }, { status: 422 });
  if (!hasYarnGPT() || !hasServiceRole()) return NextResponse.json({ error: "not_configured" }, { status: 501 });

  const db = createServiceClient().storage.from(BUCKET);
  const voice = (await voiceFor(lang)) ?? "default";
  const hash = createHash("sha256").update(`${voice}\n${lang}\n${text}`).digest("hex");
  const dir = lang;
  const name = `${hash}.mp3`;
  const path = `${dir}/${name}`;

  // Already generated? Replay it.
  const { data: found } = await db.list(dir, { search: name, limit: 1 });
  if (found?.some((f) => f.name === name)) {
    const { data } = await db.createSignedUrl(path, 3600);
    if (data?.signedUrl) return NextResponse.json({ url: data.signedUrl, cached: true });
  }

  try {
    const { audio } = await synthesize(text, lang);
    const up = await db.upload(path, audio, { contentType: "audio/mpeg", upsert: true, cacheControl: "31536000" });
    if (up.error) {
      console.warn("[tts] could not save audio:", up.error.message);
      // Still play it this time, straight from memory.
      return new NextResponse(audio, { headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=3600" } });
    }
    const { data } = await db.createSignedUrl(path, 3600);
    return NextResponse.json({ url: data?.signedUrl, cached: false });
  } catch (e) {
    const err = e instanceof TtsError ? e : new TtsError("INTERNAL", String(e));
    if (err.code === "NOT_CONFIGURED") return NextResponse.json({ error: "not_configured" }, { status: 501 });
    console.warn("[tts] synthesis failed:", err.code, err.message);
    return NextResponse.json({ error: "unavailable", code: err.code }, { status: err.status === 429 ? 429 : 503 });
  }
}
