import { Bank } from "@phosphor-icons/react/dist/ssr/Bank";
import { Books } from "@phosphor-icons/react/dist/ssr/Books";
import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { GearSix } from "@phosphor-icons/react/dist/ssr/GearSix";
import { GlobeHemisphereEast } from "@phosphor-icons/react/dist/ssr/GlobeHemisphereEast";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import Link from "next/link";
import { requireActiveChild } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { childCurriculumIds, childTeachers, listCurricula, topicCounts, type Curriculum } from "@/lib/data/curricula";
import { translator } from "@/lib/i18n/messages";
import { CurriculumCard } from "../CurriculumCard";

/**
 * The child's curriculum picker: region + class (from settings), the official curriculum (always on),
 * "From your school" pointers to their teachers' pages, curricula they've added, and teacher curricula
 * published for their region and class.
 */
export default async function MyCurriculaPage() {
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const [ref, ids, teachers, available] = await Promise.all([
    getRefData(s.supabase),
    childCurriculumIds(s.supabase, child.id),
    childTeachers(s.supabase, child.id),
    listCurricula(s.supabase, { country: child.country_code, level: child.level_id }),
  ]);
  const { data: mineRows } = ids.all.length
    ? await s.supabase.from("curricula").select("*").in("id", ids.all).eq("hidden", false)
    : { data: [] as Curriculum[] };
  const mine = (mineRows ?? []) as Curriculum[];
  const others = available.filter((c) => !ids.all.includes(c.id));
  const counts = await topicCounts(s.supabase, [...mine, ...others].map((c) => c.id));

  const country = ref.countries.find((c) => c.code === child.country_code);
  const level = ref.levels.find((l) => l.id === child.level_id);
  const levelName = new Map(ref.levels.map((l) => [l.id, l.name]));
  const subjectName = new Map(ref.subjects.map((x) => [x.id, x.name]));
  const labels = (c: Curriculum) => ({ add: t("addCurriculum"), remove: t("removeCurriculum"), added: t("added"), topics: t("topicsCount", { n: counts.get(c.id) ?? 0 }) });
  const stateOf = (c: Curriculum) => (ids.followedIds.includes(c.id) ? "following" : ids.classCurriculumIds.includes(c.id) ? "class" : "none") as "following" | "class" | "none";
  const schoolTeachers = teachers.filter((x) => x.school_plan);
  const otherTeachers = teachers.filter((x) => !x.school_plan);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black"><Books size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("myCurricula")}</h1>
          <p className="text-muted"><GlobeHemisphereEast size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{country?.name} · {level?.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/learn/settings" className="btn-ghost px-4 py-2 text-sm"><GearSix size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("changeRegion")}</Link>
          <Link href="/learn/teachers" className="btn-primary px-4 py-2 text-sm"><MagnifyingGlass size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("findTeacher")}</Link>
        </div>
      </div>

      {(schoolTeachers.length > 0 || otherTeachers.length > 0) && (
        <section className="space-y-2">
          <h2 className="text-xl font-black"><Buildings size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("fromYourSchool")}</h2>
          {[...schoolTeachers, ...otherTeachers].map((x) => (
            <div key={x.teacher_id + x.class_name} className={`card flex flex-wrap items-center justify-between gap-3 ${x.school_plan ? "border-2 border-gold" : ""}`}>
              <div>
                {x.school_name && <div className="text-sm font-bold text-brown-ink">{x.school_name}</div>}
                <p className="font-bold">
                  {x.school_plan ? t("schoolUsesClassBridge", { teacher: x.display_name }) : t("yourTeacher", { teacher: x.display_name, className: x.class_name })}
                </p>
              </div>
              <Link href={`/learn/teachers/${x.teacher_id}`} className="btn-gold px-4 py-2 text-sm">{t("openTeacherPage")} →</Link>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-xl font-black">{t("myCurricula")}</h2>
        <div className="card flex flex-wrap items-center justify-between gap-3 border-2 border-green">
          <div>
            <div className="text-lg font-extrabold"><Bank size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("officialCurriculum")}: {country?.curriculum_name}</div>
            <div className="text-sm text-muted">{level?.name} · {ref.subjects.map((x) => x.name).join(", ")}</div>
          </div>
          <span className="chip bg-green-soft px-3 py-1 text-green-ink"><Check size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("alwaysIncluded")}</span>
        </div>
        {mine.map((c) => (
          <CurriculumCard key={c.id} c={c} levelName={levelName.get(c.level_id)} subjectName={subjectName.get(c.subject_id)} state={stateOf(c)} labels={labels(c)} />
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-black">{t("curriculaForYou", { level: level?.name ?? "", country: country?.name ?? "" })}</h2>
        {others.length === 0 ? (
          <p className="card text-muted">
            {t("noCurriculaYet")} <Link href="/learn/teachers" className="font-bold text-maroon-ink">{t("findTeacher")} →</Link>
          </p>
        ) : (
          others.map((c) => (
            <CurriculumCard key={c.id} c={c} levelName={levelName.get(c.level_id)} subjectName={subjectName.get(c.subject_id)} state="none" labels={labels(c)} />
          ))
        )}
      </section>
    </div>
  );
}
