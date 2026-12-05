import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { Books } from "@phosphor-icons/react/dist/ssr/Books";
import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import Link from "next/link";
import { requireActiveChild } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { teacherDirectory } from "@/lib/data/curricula";
import { translator } from "@/lib/i18n/messages";

/** Teacher & school directory, so learners can find their own teacher's (or any teacher's) curriculum. */
export default async function TeacherDirectoryPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 60);
  const [teachers, ref] = await Promise.all([teacherDirectory(s.supabase, query || undefined), getRefData(s.supabase)]);
  const countryName = new Map(ref.countries.map((c) => [c.code, c.name]));

  return (
    <div className="space-y-6">
      <Link href="/learn/curriculum" className="btn-text -ml-3"><ArrowLeft size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("myCurricula")}</Link>
      <h1 className="text-3xl font-black"><MagnifyingGlass size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("findTeacher")}</h1>
      <form className="flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">{t("searchTeachers")}</label>
        <input id="q" name="q" defaultValue={query} className="input" placeholder={t("searchTeachers")} maxLength={60} />
        <button className="btn-primary">{t("search")}</button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2">
        {teachers.length === 0 && <p className="card text-muted sm:col-span-2">No teachers found{query ? ` for “${query}”` : ""}.</p>}
        {teachers.map((tc) => (
          <Link key={tc.id} href={`/learn/teachers/${tc.id}`} className={`card-link ${tc.school_plan ? "border-2 border-gold" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-lg font-extrabold"><ChalkboardTeacher size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{tc.display_name}</div>
                <div className="text-sm text-muted">{[tc.school_name, tc.country_code ? countryName.get(tc.country_code) : null].filter(Boolean).join(" · ")}</div>
              </div>
              {tc.school_plan && <span className="chip bg-gold-soft text-brown-ink"><Buildings size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}School</span>}
            </div>
            <div className="mt-2 text-sm font-bold text-maroon-ink"><Books size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{tc.curricula_count} {t("teacherNotes").toLowerCase()} →</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
