import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import { relativeTime } from "@/lib/data/progress";
import type { CurriculumImport } from "@/lib/data/curriculum-import";
import { UploadCurriculumForm } from "./UploadCurriculumForm";

export const metadata: Metadata = { title: "Curriculum uploads" };
export const dynamic = "force-dynamic";

const STATUS: Record<CurriculumImport["status"], { label: string; cls: string }> = {
  processing: { label: "Reading…", cls: "bg-gold-soft text-gold-ink" },
  ready: { label: "Ready to review", cls: "bg-maroon-soft text-maroon-ink" },
  failed: { label: "Failed", cls: "bg-maroon-soft text-maroon-ink" },
  published: { label: "Published", cls: "bg-green-soft text-green-ink" },
};

export default async function CurriculumUploads() {
  await requireAdmin();
  if (!hasServiceRole()) return <p className="card">The admin view needs SUPABASE_SERVICE_ROLE_KEY in .env.local.</p>;
  const db = createServiceClient();
  const [{ data: countries }, { data: imports, error }] = await Promise.all([
    db.from("countries").select("code, name, curriculum_name").order("sort"),
    db.from("curriculum_imports").select("id, country_code, file_name, status, extracted, created_at, published_at").order("created_at", { ascending: false }).limit(50),
  ]);
  const countryName = new Map((countries ?? []).map((c) => [c.code, c.name as string]));

  return (
    <main className="space-y-8">
      <div>
        <h1 className="text-[2rem] leading-tight font-black">Official curriculum</h1>
        <p className="max-w-2xl text-muted">
          Upload a country&apos;s curriculum PDF. The AI reads it, splits it into classes, subjects, terms and topics, and you review it before it goes live.
          Publishing replaces the draft topics for the classes and subjects it covers. Teachers then add their notes to these topics.
        </p>
      </div>
      {error && <p className="card text-maroon-ink">Run migration <strong>0007_official_curriculum_and_notes.sql</strong> in Supabase first.</p>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="space-y-3" aria-label="Uploads">
          <h2 className="text-xl font-black">Uploads</h2>
          {(imports ?? []).length === 0 && <p className="card text-muted">No curriculum uploaded yet.</p>}
          {((imports ?? []) as Pick<CurriculumImport, "id" | "country_code" | "file_name" | "status" | "extracted" | "created_at" | "published_at">[]).map((imp) => (
            <Link key={imp.id} href={`/admin/curriculum/${imp.id}`} className="card-link flex flex-wrap items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block truncate font-black">{imp.file_name}</span>
                <span className="block text-sm text-muted">
                  {countryName.get(imp.country_code)} · {imp.extracted?.length ?? 0} topics · {relativeTime(imp.created_at)}
                </span>
              </span>
              <span className={`chip px-3 py-1 ${STATUS[imp.status].cls}`}>{STATUS[imp.status].label}</span>
            </Link>
          ))}
        </section>
        <section className="card h-fit p-6">
          <h2 className="mb-4 text-xl font-black">Upload a curriculum</h2>
          <UploadCurriculumForm countries={(countries ?? []) as { code: string; name: string; curriculum_name: string }[]} />
        </section>
      </div>
    </main>
  );
}
