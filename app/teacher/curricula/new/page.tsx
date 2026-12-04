import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacher } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { NewCurriculumForm } from "./NewCurriculumForm";

export const metadata: Metadata = { title: "New curriculum" };

export default async function NewCurriculumPage({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  const s = await requireTeacher();
  const { class: classId } = await searchParams;
  const [ref, { data: classes }] = await Promise.all([
    getRefData(s.supabase),
    s.supabase.from("classes").select("id, name, country_code, level_id, subject_id").eq("teacher_id", s.userId).order("created_at"),
  ]);
  const linked = (classes ?? []).find((c) => c.id === classId);
  return (
    <>
      <main className="mx-auto max-w-2xl">
        <Link href="/teacher" className="btn-text -ml-3"><ArrowLeft size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Teacher dashboard</Link>
        <h1 className="mt-2 text-[2rem] leading-tight font-black">Publish a curriculum</h1>
        <p className="mb-6 text-muted">Create it, then add topics, your own written lessons and files (PDFs, images, worksheets).</p>
        <div className="card">
          <NewCurriculumForm
            countries={ref.countries}
            levels={ref.levels}
            subjects={ref.subjects}
            classes={(classes ?? []).map((c) => ({ id: c.id, name: c.name }))}
            defaults={{
              country: linked?.country_code ?? s.account.country_code ?? "NG",
              level: linked?.level_id,
              subject: linked?.subject_id,
              classId: linked?.id,
              title: linked?.name,
            }}
          />
        </div>
      </main>
    </>
  );
}
