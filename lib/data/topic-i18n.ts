import "server-only";
import { after } from "next/server";
import type { SessionContext } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasAI, hasServiceRole } from "@/lib/env";
import { LANGUAGES } from "@/lib/curriculum/seed-data";
import { translateTopicTitles } from "@/lib/ai/services";

type Supa = SessionContext["supabase"];

/**
 * Shows topic titles in the learner's language. For each topic, in order:
 * 1. a saved translation (topic_translations),
 * 2. the title of a lesson already written in that language,
 * 3. English for now: the missing titles are translated by the AI in the background (after the response)
 *    and saved, so the next visit shows them translated.
 * Keeps the original as `title_en`. Never slows the page: no AI call happens before the response.
 */
export async function localizeTopicTitles<T extends { id: string; title: string }>(supabase: Supa, topics: T[], lang: string): Promise<(T & { title_en: string })[]> {
  const withEn = topics.map((t) => ({ ...t, title_en: t.title }));
  if (!lang || lang === "en" || !topics.length) return withEn;
  const ids = topics.map((t) => t.id);

  const [{ data: saved, error }, { data: lessonTitles }] = await Promise.all([
    supabase.from("topic_translations").select("topic_id, title").in("topic_id", ids).eq("language_code", lang),
    supabase.from("lessons").select("topic_id, title:content->>title").in("topic_id", ids).eq("language_code", lang),
  ]);
  const tableReady = !error; // migration 0005 not run yet → just use lesson titles
  const map = new Map<string, string>();
  for (const r of (saved ?? []) as { topic_id: string; title: string }[]) map.set(r.topic_id, r.title);
  const fromLessons: { topic_id: string; title: string }[] = [];
  for (const r of (lessonTitles ?? []) as { topic_id: string; title: string | null }[]) {
    if (r.title && !map.has(r.topic_id)) {
      map.set(r.topic_id, r.title);
      fromLessons.push({ topic_id: r.topic_id, title: r.title });
    }
  }

  const missing = topics.filter((t) => !map.has(t.id)).map((t) => ({ id: t.id, title: t.title }));
  if (tableReady && hasServiceRole() && (fromLessons.length || (missing.length && hasAI()))) {
    const languageName = LANGUAGES.find((l) => l.code === lang)?.name ?? lang;
    after(async () => {
      const db = createServiceClient();
      if (fromLessons.length) {
        await db.from("topic_translations").upsert(
          fromLessons.map((r) => ({ topic_id: r.topic_id, language_code: lang, title: r.title, source: "lesson" })),
          { onConflict: "topic_id,language_code", ignoreDuplicates: true },
        );
      }
      if (!missing.length || !hasAI()) return;
      try {
        for (let i = 0; i < missing.length; i += 60) {
          const out = await translateTopicTitles(missing.slice(i, i + 60), languageName);
          if (out.length) {
            await db.from("topic_translations").upsert(
              out.map((r) => ({ topic_id: r.id, language_code: lang, title: r.title, source: "ai" })),
              { onConflict: "topic_id,language_code", ignoreDuplicates: true },
            );
          }
        }
      } catch (e) {
        console.warn("[topic titles] translation skipped:", e instanceof Error ? e.message : e);
      }
    });
  }

  return withEn.map((t) => ({ ...t, title: map.get(t.id) ?? t.title }));
}
