import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { Books } from "@phosphor-icons/react/dist/ssr/Books";
import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveChild } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { childCurriculumIds, listCurricula, teacherDirectory, topicCounts, type Curriculum } from "@/lib/data/curricula";
import { translator } from "@/lib/i18n/messages";
import { CurriculumCard } from "../../CurriculumCard";

/** A teacher's public page: their school and every curriculum they've published. */
export default async function TeacherPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const [[teacher], curricula, ids, ref] = await Promise.all([
    teacherDirectory(s.supabase, undefined, id),
    listCurricula(s.supabase, { owner: id }),
    childCurriculumIds(s.supabase, child.id),
    getRefData(s.supabase),
  ]);
  if (!teacher) notFound();
  const counts = await topicCounts(s.supabase, curricula.map((c) => c.id));
  const { data: files } = curricula.length
    ? await s.supabase.from("materials").select("curriculum_id").in("curriculum_id", curricula.map((c) => c.id)).eq("hidden", false)
    : { data: [] as { curriculum_id: string }[] };
  const fileCount = new Map<string, number>();
  for (const f of files ?? []) fileCount.set(f.curriculum_id, (fileCount.get(f.curriculum_id) ?? 0) + 1);
  const levelName = new Map(ref.levels.map((l) => [l.id, l.name]));
  const subjectName = new Map(ref.subjects.map((x) => [x.id, x.name]));
  const countryName = new Map(ref.countries.map((c) => [c.code, c.name]));
  // The child's own level first.
  const sorted = [...curricula].sort((a, b) => Number(b.level_id === child.level_id) - Number(a.level_id === child.level_id));
  const stateOf = (c: Curriculum) => (ids.followedIds.includes(c.id) ? "following" : ids.classCurriculumIds.includes(c.id) ? "class" : "none") as "following" | "class" | "none";

  return (
    <div className="space-y-6">
      <Link href="/learn/teachers" className="btn-text -ml-3"><ArrowLeft size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("findTeacher")}</Link>
      <div className={`card ${teacher.school_plan ? "border-2 border-gold" : ""}`}>
        <h1 className="text-3xl font-black"><ChalkboardTeacher size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{teacher.display_name}</h1>
        <p className="text-muted">{[teacher.school_name, teacher.country_code ? countryName.get(teacher.country_code) : null].filter(Boolean).join(" · ")}</p>
        {teacher.school_plan && <p className="mt-2 chip bg-gold-soft px-3 py-1 text-brown-ink"><Buildings size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}School plan: learners in this teacher&apos;s classes get full access</p>}
      </div>
      <section className="space-y-2">
        <h2 className="text-xl font-black"><Books size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("curricula")} ({curricula.length})</h2>
        {curricula.length === 0 && <p className="card text-muted">{t("noCurriculaYet")}</p>}
        {sorted.map((c) => (
          <CurriculumCard
            key={c.id}
            c={c}
            files={fileCount.get(c.id)}
            levelName={`${levelName.get(c.level_id)} · ${countryName.get(c.country_code)}`}
            subjectName={subjectName.get(c.subject_id)}
            state={stateOf(c)}
            labels={{ add: t("addCurriculum"), remove: t("removeCurriculum"), added: t("added"), topics: t("topicsCount", { n: counts.get(c.id) ?? 0 }) }}
            showTeacherLink={false}
          />
        ))}
      </section>
    </div>
  );
}
