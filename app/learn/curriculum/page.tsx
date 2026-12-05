import Link from "next/link";
import { Bank } from "@phosphor-icons/react/dist/ssr/Bank";
import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { GearSix } from "@phosphor-icons/react/dist/ssr/GearSix";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import { requireActiveChild } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { childTeachers, teacherDirectory } from "@/lib/data/curricula";
import { childTeacherIds } from "@/lib/data/notes";
import { translator } from "@/lib/i18n/messages";
import { subjectName as localName } from "@/lib/i18n/subjects";
import { FollowButton } from "../FollowButton";

/**
 * The child's curriculum: the official curriculum for their region + class (set by ClassBridge),
 * plus the teachers whose notes they see: their class teachers (automatic) and teachers they follow.
 */
export default async function MyCurriculaPage() {
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const [ref, classTeachers, ids, directory, { data: subjectRows }] = await Promise.all([
    getRefData(s.supabase),
    childTeachers(s.supabase, child.id),
    childTeacherIds(s.supabase, child.id),
    teacherDirectory(s.supabase),
    s.supabase.from("curriculum_topics").select("subject_id").eq("level_id", child.level_id).is("curriculum_id", null).is("class_id", null),
  ]);
  const country = ref.countries.find((c) => c.code === child.country_code);
  const level = ref.levels.find((l) => l.id === child.level_id);
  const byId = new Map(directory.map((d) => [d.id, d]));
  const followed = ids.followed.filter((id) => !ids.classTeachers.includes(id)).map((id) => byId.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const labels = { follow: t("follow"), following: t("following"), yourClass: t("yourClassTeacher") };
  const subjectIds = [...new Set((subjectRows ?? []).map((r) => r.subject_id as string))];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[2rem] leading-tight font-black">{t("myCurricula")}</h1>
          <p className="text-muted">{country?.name} · {level?.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/learn/settings" className="btn-ghost min-h-11 px-4 py-2 text-xs"><GearSix size={18} weight="bold" aria-hidden /> {t("changeRegion")}</Link>
          <Link href="/learn/teachers" className="btn-primary min-h-11 px-4 py-2 text-xs"><MagnifyingGlass size={18} weight="bold" aria-hidden /> {t("findTeacher")}</Link>
        </div>
      </div>

      <section className="card flex flex-wrap items-center justify-between gap-3 border-2 border-green">
        <div className="flex items-start gap-3">
          <Bank size={30} weight="duotone" className="mt-0.5 shrink-0 text-green-ink" aria-hidden />
          <div>
            <div className="text-lg font-black">{t("officialCurriculum")}: {country?.curriculum_name}</div>
            <div className="text-sm text-muted">
              {level?.name} · {subjectIds.map((id) => localName(id, child.language_code, ref.subjects.find((x) => x.id === id)?.name ?? id)).join(", ")}
            </div>
          </div>
        </div>
        <span className="chip bg-green-soft px-3 py-1 text-green-ink"><CheckCircle size={14} weight="fill" aria-hidden /> {t("alwaysIncluded")}</span>
      </section>

      <section className="space-y-3" aria-labelledby="teachers">
        <h2 id="teachers" className="text-xl font-black">{t("yourTeachers")}</h2>
        {classTeachers.length === 0 && followed.length === 0 && <p className="card text-muted">{t("noTeachersYet")}</p>}

        {classTeachers.map((x) => (
          <div key={x.teacher_id + x.class_name} className={`card flex flex-wrap items-center justify-between gap-3 ${x.school_plan ? "border-2 border-gold" : ""}`}>
            <div className="flex items-start gap-3">
              <Buildings size={28} weight="duotone" className="mt-0.5 shrink-0 text-brown-ink" aria-hidden />
              <div>
                <Link href={`/learn/teachers/${x.teacher_id}`} className="text-lg font-black hover:text-maroon-ink">{x.display_name}</Link>
                <div className="text-sm text-muted">{[x.class_name, x.school_name].filter(Boolean).join(" · ")}</div>
                {x.school_plan && <p className="mt-1 text-sm font-bold text-gold-ink">{t("schoolUsesClassBridge", { teacher: x.display_name })}</p>}
              </div>
            </div>
            <FollowButton teacherId={x.teacher_id} state="class" labels={labels} />
          </div>
        ))}

        {followed.map((x) => (
          <div key={x.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ChalkboardTeacher size={28} weight="duotone" className="mt-0.5 shrink-0 text-brown-ink" aria-hidden />
              <div>
                <Link href={`/learn/teachers/${x.id}`} className="text-lg font-black hover:text-maroon-ink">{x.display_name}</Link>
                <div className="text-sm text-muted">{[x.school_name, `${x.curricula_count} ${t("teacherNotes").toLowerCase()}`].filter(Boolean).join(" · ")}</div>
              </div>
            </div>
            <FollowButton teacherId={x.id} state="following" labels={labels} />
          </div>
        ))}

        <Link href="/learn/teachers" className="card-link flex items-center gap-3 border-2 border-dashed">
          <MagnifyingGlass size={24} weight="bold" className="text-maroon-ink" aria-hidden />
          <span className="font-bold">{t("findTeacher")}</span>
        </Link>
      </section>
    </div>
  );
}
