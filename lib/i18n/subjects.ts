/**
 * Subject names per learning language. English comes from the database; the rest are first drafts that need
 * native-speaker review (like the rest of lib/i18n). Missing entries fall back to the database name.
 * To add a subject or language: add a row here; no other code changes.
 */
const SUBJECT_NAMES: Record<string, Record<string, string>> = {
  ha: { math: "Lissafi", english: "Turanci" },
  yo: { math: "Ìṣirò", english: "Èdè Gẹ̀ẹ́sì" },
  ig: { math: "Mgbakọ na Mwepụ", english: "Asụsụ Bekee" },
  ss: { math: "Tibalo", english: "SiNgisi" },
};

export function subjectName(subjectId: string, lang: string | null | undefined, fallback: string): string {
  return (lang && SUBJECT_NAMES[lang]?.[subjectId]) || fallback;
}

/** Returns subjects with their names in the learner's language (keeps the original as name_en). */
export function localizeSubjects<T extends { id: string; name: string }>(subjects: T[] | null | undefined, lang: string): (T & { name_en: string })[] {
  return (subjects ?? []).map((s) => ({ ...s, name_en: s.name, name: subjectName(s.id, lang, s.name) }));
}
