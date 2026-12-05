"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasAI, hasServiceRole } from "@/lib/env";
import { CURRICULA_BUCKET, processImport, publishImport, type GroupDecision } from "@/lib/data/curriculum-import";

export type UploadState = { error?: string } | undefined;

const COUNTRIES = ["NG", "TZ", "RW", "SZ", "SO"];
const MAX_BYTES = 50 * 1024 * 1024;

/** Admin uploads an official curriculum PDF for ONE country. Extraction runs in the background. */
export async function uploadCurriculumAction(_: UploadState, form: FormData): Promise<UploadState> {
  const s = await requireAdmin();
  const country = String(form.get("country_code") ?? "");
  const file = form.get("file");
  if (!COUNTRIES.includes(country)) return { error: "Choose the country this curriculum belongs to." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF to upload." };
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return { error: "Upload a PDF file." };
  if (file.size > MAX_BYTES) return { error: "PDFs can be up to 50 MB." };
  if (!hasServiceRole()) return { error: "Server is missing SUPABASE_SERVICE_ROLE_KEY." };
  if (!hasAI()) return { error: "Add OPENROUTER_API_KEY to .env.local so the AI can read the curriculum." };

  const db = createServiceClient();
  const { data: imp, error } = await db
    .from("curriculum_imports")
    .insert({ country_code: country, file_name: file.name.slice(0, 200), file_path: "pending", created_by: s.email })
    .select("id")
    .single();
  if (error || !imp) return { error: error?.message ?? "Couldn't start the upload." };

  const path = `${country}/${imp.id}-${file.name.replace(/[^\w.\-]+/g, "_").slice(-80)}`;
  const up = await db.storage.from(CURRICULA_BUCKET).upload(path, file, { contentType: "application/pdf", upsert: true });
  if (up.error) {
    await db.from("curriculum_imports").delete().eq("id", imp.id);
    return { error: `Upload failed: ${up.error.message}. Did you run migration 0007?` };
  }
  await db.from("curriculum_imports").update({ file_path: path }).eq("id", imp.id);

  // Reading a long curriculum takes minutes: do it after responding.
  after(() => processImport(imp.id));
  revalidatePath("/admin/curriculum");
  redirect(`/admin/curriculum/${imp.id}`);
}

/** Publish the reviewed topics as the official curriculum (replaces drafts for the classes/subjects covered). */
export async function publishImportAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("import_id"));
  const groups: Record<string, GroupDecision> = {};
  const titles: Record<string, string> = {};
  const excluded = new Set<string>();
  for (const [k, v] of form.entries()) {
    if (k.startsWith("title:")) titles[k.slice(6)] = String(v);
    const m = k.match(/^g:(.+):(include|subject|level)$/);
    if (!m) continue;
    const g = (groups[m[1]] ??= { include: false, subject: "", level_id: "" });
    if (m[2] === "include") g.include = v === "on";
    if (m[2] === "subject") g.subject = String(v);
    if (m[2] === "level") g.level_id = String(v);
  }
  // Checkboxes: present = ticked. Topic boxes are sent as "keep:<id>"; anything not kept is excluded.
  const kept = new Set([...form.keys()].filter((k) => k.startsWith("keep:")).map((k) => k.slice(5)));
  for (const id2 of String(form.get("all_ids") ?? "").split(",").filter(Boolean)) if (!kept.has(id2)) excluded.add(id2);

  let result: { groups: number; topics: number } | null = null;
  let error = "";
  try {
    result = await publishImport(id, groups, excluded, titles);
  } catch (e) {
    error = e instanceof Error ? e.message : "Publishing failed.";
  }
  revalidatePath(`/admin/curriculum/${id}`);
  redirect(`/admin/curriculum/${id}?${error ? `error=${encodeURIComponent(error)}` : `published=${result?.topics ?? 0}`}`);
}

export async function retryImportAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("import_id"));
  await createServiceClient().from("curriculum_imports").update({ status: "processing", error: null, extracted: [] }).eq("id", id);
  after(() => processImport(id));
  redirect(`/admin/curriculum/${id}`);
}

export async function deleteImportAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("import_id"));
  const db = createServiceClient();
  const { data } = await db.from("curriculum_imports").select("file_path, status").eq("id", id).maybeSingle();
  if (data && data.status !== "published") {
    if (data.file_path) await db.storage.from(CURRICULA_BUCKET).remove([data.file_path]);
    await db.from("curriculum_imports").delete().eq("id", id);
  }
  redirect("/admin/curriculum");
}
