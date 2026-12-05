import "server-only";
import { randomUUID } from "node:crypto";
import { extractText, getDocumentProxy } from "unpdf";
import { createServiceClient } from "@/lib/supabase/server";
import { extractCurriculum, type ExtractedTopic } from "@/lib/ai/services";

/**
 * Admin curriculum import: PDF → text → AI extraction (in parts) → review → publish as the official curriculum.
 * Publishing replaces the official topics for each (class, subject) it covers: the old ones are archived
 * (kept for children's progress history), the new ones become the base curriculum for that country.
 */

export const CURRICULA_BUCKET = "curricula";
const CHUNK_CHARS = 12_000; // smaller parts: each AI call is quicker and less likely to time out

export type ImportItem = ExtractedTopic & { id: string };
export type CurriculumImport = {
  id: string;
  country_code: string;
  file_name: string;
  file_path: string;
  status: "processing" | "ready" | "failed" | "published";
  error: string | null;
  pages: number | null;
  extracted: ImportItem[];
  created_by: string | null;
  created_at: string;
  published_at: string | null;
};

/** Splits long text at paragraph breaks into parts the model can read in one go. */
function chunk(text: string): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > CHUNK_CHARS) {
    let cut = rest.lastIndexOf("\n\n", CHUNK_CHARS);
    if (cut < CHUNK_CHARS * 0.5) cut = rest.lastIndexOf("\n", CHUNK_CHARS);
    if (cut < CHUNK_CHARS * 0.5) cut = CHUNK_CHARS;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Runs in the background after upload: reads the PDF and fills `extracted`, then status → ready (or failed). */
export async function processImport(importId: string) {
  const db = createServiceClient();
  const fail = async (error: string) => {
    await db.from("curriculum_imports").update({ status: "failed", error }).eq("id", importId);
  };
  try {
    const { data: imp } = await db.from("curriculum_imports").select("*").eq("id", importId).single<CurriculumImport>();
    if (!imp) return;
    const [{ data: file, error: dlErr }, { data: country }, { data: levels }, { data: subjects }] = await Promise.all([
      db.storage.from(CURRICULA_BUCKET).download(imp.file_path),
      db.from("countries").select("name, curriculum_name").eq("code", imp.country_code).single(),
      db.from("levels").select("id, name").eq("country_code", imp.country_code).order("sort"),
      db.from("subjects").select("name"),
    ]);
    if (dlErr || !file) return fail("Couldn't read the uploaded file.");

    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { totalPages, text } = await extractText(pdf, { mergePages: true });
    const plain = (Array.isArray(text) ? text.join("\n\n") : text).replace(/[ \t]+/g, " ");
    await db.from("curriculum_imports").update({ pages: totalPages }).eq("id", importId);
    if (plain.replace(/\s/g, "").length < 200) {
      return fail("This PDF has no readable text. It's probably a scanned image. Upload a text-based PDF (one where you can select the words).");
    }

    const parts = chunk(plain);
    console.log(`[curriculum import] ${imp.file_name}: ${totalPages} pages, reading in ${parts.length} part(s)…`);
    const seen = new Set<string>();
    const items: ImportItem[] = [];
    for (let i = 0; i < parts.length; i++) {
      const found = await extractCurriculum({
        text: parts[i],
        countryName: country?.name ?? imp.country_code,
        curriculumName: country?.curriculum_name ?? "",
        levels: levels ?? [],
        subjects: (subjects ?? []).map((s) => s.name as string),
        part: i + 1,
        parts: parts.length,
      });
      for (const t of found) {
        const levelOk = (levels ?? []).some((l) => l.id === t.level_id);
        const item = { ...t, level_id: levelOk ? t.level_id : "", id: randomUUID() };
        const key = `${norm(item.subject)}|${item.level_id}|${norm(item.title)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(item);
      }
      console.log(`[curriculum import] part ${i + 1} of ${parts.length}: ${found.length} topics (${items.length} so far)`);
      // Save progress as we go, so the review page can show it filling up.
      await db.from("curriculum_imports").update({ extracted: items }).eq("id", importId);
    }
    if (!items.length) return fail("No topics were found in this document.");
    await db.from("curriculum_imports").update({ status: "ready", extracted: items, error: null }).eq("id", importId);
    console.log(`[curriculum import] done: ${items.length} topics ready to review`);
  } catch (e) {
    console.warn("[curriculum import] failed:", e instanceof Error ? e.message : e);
    await fail(e instanceof Error && /OpenRouter|AI is not configured/i.test(e.message) ? "The AI couldn't read the document right now. Try again in a few minutes." : "Something went wrong reading this document.");
  }
}

export type GroupDecision = { include: boolean; subject: string; level_id: string };

/** Subject id for a name: reuse an existing subject when the name matches, otherwise create one. */
async function subjectIdFor(db: ReturnType<typeof createServiceClient>, name: string): Promise<string> {
  const { data: all } = await db.from("subjects").select("id, name");
  const n = norm(name);
  const alias: Record<string, string> = { maths: "math", mathematics: "math", math: "math", "english language": "english", english: "english" };
  const match = (all ?? []).find((s) => norm(s.name) === n) ?? (all ?? []).find((s) => s.id === alias[n]);
  if (match) return match.id as string;
  const id = n.replace(/ /g, "-").slice(0, 40) || `subject-${Date.now()}`;
  await db.from("subjects").upsert({ id, name: name.trim(), icon: "📘" }, { onConflict: "id", ignoreDuplicates: true });
  return id;
}

/**
 * Publishes the reviewed topics as the official curriculum for the country.
 * `groups` is keyed by the original "subject|level_id"; `excluded` lists item ids the admin unticked.
 */
export async function publishImport(importId: string, groups: Record<string, GroupDecision>, excluded: Set<string>, titles: Record<string, string> = {}) {
  const db = createServiceClient();
  const { data: imp } = await db.from("curriculum_imports").select("*").eq("id", importId).single<CurriculumImport>();
  if (!imp || imp.status !== "ready") throw new Error("This upload isn't ready to publish.");
  const { data: levels } = await db.from("levels").select("id").eq("country_code", imp.country_code);
  const validLevels = new Set((levels ?? []).map((l) => l.id as string));

  // Final (level, subject) → topics
  const buckets = new Map<string, { level_id: string; subject: string; items: ImportItem[] }>();
  for (const item of imp.extracted) {
    if (excluded.has(item.id)) continue;
    const g = groups[`${item.subject}|${item.level_id}`];
    if (!g?.include) continue;
    const level_id = g.level_id || item.level_id;
    if (!validLevels.has(level_id)) continue; // never publish into another country's classes
    const subject = (g.subject || item.subject).trim();
    const key = `${level_id}|${norm(subject)}`;
    const b = buckets.get(key) ?? { level_id, subject, items: [] };
    b.items.push(item);
    buckets.set(key, b);
  }
  if (!buckets.size) throw new Error("Nothing selected to publish.");

  let topics = 0;
  for (const b of buckets.values()) {
    const subject_id = await subjectIdFor(db, b.subject);
    // Replace: archive the current official topics for this class + subject (kept for progress history).
    await db
      .from("curriculum_topics")
      .update({ archived: true })
      .eq("level_id", b.level_id)
      .eq("subject_id", subject_id)
      .is("curriculum_id", null)
      .is("class_id", null)
      .eq("archived", false);
    const rows = b.items
      .sort((x, y) => x.term - y.term)
      .map((t, i) => ({
        country_code: imp.country_code,
        subject_id,
        level_id: b.level_id,
        term: t.term,
        title: (titles[t.id] ?? t.title).trim().slice(0, 160) || t.title,
        objectives: t.objectives,
        sort: i,
        source: "seed",
        review_status: "approved",
        import_id: imp.id,
      }));
    const { error } = await db.from("curriculum_topics").insert(rows);
    if (error) throw new Error(error.message);
    topics += rows.length;
  }
  await db.from("curriculum_imports").update({ status: "published", published_at: new Date().toISOString() }).eq("id", importId);
  return { groups: buckets.size, topics };
}
