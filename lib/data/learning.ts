import "server-only";
import { isTopicLocked, type Entitlements } from "@/lib/entitlements";
import type { MasteryStatus } from "@/lib/progress/mastery";
import type { Child, SessionContext } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import { generateLesson, type LearnerContext } from "@/lib/ai/services";
import { validateLesson, type LessonContent, type PlayableLesson } from "@/lib/lesson";
import { SAMPLE_LESSONS } from "@/lib/curriculum/sample-lessons";
import { childTeacherIds, noteCounts } from "@/lib/data/notes";
import { localizeTopicTitles } from "@/lib/data/topic-i18n";

export type TopicRow = {
  id: string;
  country_code: string;
  subject_id: string;
  level_id: string;
  term: number;
  title: string;
  objectives: string[];
  sort: number;
  source: "seed" | "teacher";
  class_id: string | null;
  curriculum_id: string | null;
  lesson_text: string | null;
  review_status: "draft" | "approved";
  sample_key: string | null;
};

export type TopicView = TopicRow & { locked: boolean; status: MasteryStatus; score: number; className?: string; title_en?: string; notesCount?: number };

type Supa = SessionContext["supabase"];

export async function getRefData(supabase: Supa) {
  const [countries, languages, levels, subjects, countryLanguages] = await Promise.all([
    supabase.from("countries").select("*").order("sort"),
    supabase.from("languages").select("*").order("sort"),
    supabase.from("levels").select("*").order("sort"),
    supabase.from("subjects").select("*"),
    supabase.from("country_languages").select("*"),
  ]);
  return {
    countries: (countries.data ?? []) as { code: string; name: string; currency: string; curriculum_name: string; status: string }[],
    languages: (languages.data ?? []) as { code: string; name: string; native_name: string; status: string; tts_lang: string | null }[],
    levels: (levels.data ?? []) as { id: string; country_code: string; name: string; stage: string; sort: number }[],
    subjects: (subjects.data ?? []) as { id: string; name: string; icon: string }[],
    countryLanguages: (countryLanguages.data ?? []) as { country_code: string; language_code: string }[],
  };
}

export async function learnerContext(supabase: Supa, child: Child): Promise<LearnerContext & { ttsLang: string | null; languageStatus: string }> {
  const [{ data: lang }, { data: level }, { data: country }] = await Promise.all([
    supabase.from("languages").select("name, tts_lang, status").eq("code", child.language_code).maybeSingle(),
    supabase.from("levels").select("name").eq("id", child.level_id).maybeSingle(),
    supabase.from("countries").select("name, curriculum_name").eq("code", child.country_code).maybeSingle(),
  ]);
  return {
    languageName: lang?.name ?? "English",
    ttsLang: lang?.tts_lang ?? null,
    languageStatus: lang?.status ?? "active",
    levelName: level?.name ?? "",
    countryName: country?.name ?? "",
    curriculumName: country?.curriculum_name ?? "",
  };
}

/**
 * Topics the child sees: the official curriculum for their country + class (published by the admin; drafts where
 * nothing is published yet), with how many notes their class/followed teachers have written for each topic.
 * Locked flags follow the plan.
 */
export async function getTopicsForChild(supabase: Supa, child: Child, ent: Entitlements): Promise<TopicView[]> {
  // Official curriculum for the child's class (the admin's published curriculum, or the drafts where none is published yet).
  const officialQuery = () =>
    supabase.from("curriculum_topics").select("*").eq("level_id", child.level_id).is("curriculum_id", null).is("class_id", null);
  const [first, teachers, { data: mastery }] = await Promise.all([
    officialQuery().eq("archived", false).order("subject_id").order("sort"),
    childTeacherIds(supabase, child.id),
    supabase.from("topic_mastery").select("topic_id, status, score").eq("child_id", child.id),
  ]);
  // Before migration 0007 there is no "archived" column: fall back to all official topics.
  const official = first.error ? (await officialQuery().order("subject_id").order("sort")).data : first.data;
  const rows = (official ?? []) as TopicRow[];
  const m = new Map((mastery ?? []).map((r) => [r.topic_id as string, r as { status: MasteryStatus; score: number }]));
  const notes = await noteCounts(supabase, rows.map((r) => r.id), teachers.all);

  const counters = new Map<string, number>();
  const list = rows.map((tp) => {
    const idx = counters.get(tp.subject_id) ?? 0;
    counters.set(tp.subject_id, idx + 1);
    const ms = m.get(tp.id);
    return {
      ...tp,
      locked: isTopicLocked(ent, idx, tp.source),
      status: ms?.status ?? ("new" as MasteryStatus),
      score: Number(ms?.score ?? 0),
      notesCount: notes.get(tp.id) ?? 0,
    };
  });
  // Titles in the learner's language (English kept as title_en).
  return localizeTopicTitles(supabase, list, child.language_code);
}

/**
 * Lesson resolution order:
 * 1. cached lesson in the child's language
 * 2. pre-written sample lesson in that language (inserted into the cache)
 * 3. AI-generated lesson (inserted into the cache)
 * 4. English version (cached/sample) with a "shown in English" notice
 */
export async function resolveLesson(
  supabase: Supa,
  topic: TopicRow & { subjectName: string },
  child: Child,
  ctx: LearnerContext,
): Promise<PlayableLesson | null> {
  const asPlayable = (row: { id: string | null; language_code: string; content: LessonContent; ai_generated: boolean }, fallback = false): PlayableLesson => ({
    lessonId: row.id,
    topicId: topic.id,
    topicTitle: topic.title,
    subjectId: topic.subject_id,
    languageCode: row.language_code,
    aiGenerated: row.ai_generated,
    fallbackLanguage: fallback,
    content: row.content,
  });

  const lang = child.language_code;
  const { data: cached } = await supabase
    .from("lessons")
    .select("id, language_code, content, ai_generated, review_status")
    .eq("topic_id", topic.id)
    .in("language_code", Array.from(new Set([lang, "en"])))
    .neq("review_status", "flagged");
  const inLang = cached?.find((l) => l.language_code === lang);
  if (inLang) return asPlayable(inLang as never);

  const writer = hasServiceRole() ? createServiceClient() : null;
  const save = async (language_code: string, content: LessonContent, ai_generated: boolean) => {
    if (!writer) return null;
    const { data } = await writer
      .from("lessons")
      .upsert({ topic_id: topic.id, language_code, content, ai_generated }, { onConflict: "topic_id,language_code" })
      .select("id")
      .single();
    return (data?.id as string) ?? null;
  };

  const sample = topic.sample_key ? SAMPLE_LESSONS[topic.sample_key]?.[lang] : undefined;
  if (sample) {
    const id = await save(lang, sample, false);
    return asPlayable({ id, language_code: lang, content: sample, ai_generated: false });
  }

  try {
    const content = await generateLesson(
      { title: (topic as { title_en?: string }).title_en ?? topic.title, objectives: topic.objectives, subjectName: topic.subjectName, teacherText: topic.lesson_text },
      ctx,
    );
    const id = await save(lang, content, true);
    return asPlayable({ id, language_code: lang, content, ai_generated: true });
  } catch (err) {
    console.warn("[lesson] AI generation unavailable:", err instanceof Error ? err.message : err);
  }

  const english = cached?.find((l) => l.language_code === "en");
  if (english) return asPlayable(english as never, lang !== "en");
  const enSample = topic.sample_key ? SAMPLE_LESSONS[topic.sample_key]?.en : undefined;
  if (enSample) return asPlayable({ id: null, language_code: "en", content: validateLesson(enSample), ai_generated: false }, lang !== "en");
  return null;
}
