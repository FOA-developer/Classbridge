"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";

/** Admin moderation: hide or show a teacher's curriculum or file for every user. */
export async function setHiddenAction(form: FormData) {
  await requireAdmin();
  const kind = String(form.get("kind"));
  const id = String(form.get("id"));
  const hidden = form.get("hidden") === "true";
  const table = kind === "curriculum" ? "curricula" : kind === "material" ? "materials" : kind === "note" ? "topic_notes" : null;
  if (!table) return;
  await createServiceClient().from(table).update({ hidden }).eq("id", id);
  revalidatePath("/admin");
}
