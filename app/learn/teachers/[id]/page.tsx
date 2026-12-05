import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { Buildings } from "@phosphor-icons/react/dist/ssr/Buildings";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { requireActiveChild } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { teacherDirectory } from "@/lib/data/curricula";
import { childTeacherIds } from "@/lib/data/notes";
import { translator } from "@/lib/i18n/messages";
import { subjectName as localName } from "@/lib/i18n/subjects";
import { FollowButton } from "../../FollowButton";

/** A teacher's public page: school, follow button, and the topics they've written notes for (child's class first). */
export default async function TeacherPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const [[teacher], ids, ref, { data: noteRows }] = await Promise.all([
    teacherDirectory(s.supabase, undefined, id),
    childTeacherIds(s.supabase, child.id),
    getRefData(s.supabase),
    s.supabase.from("topic_notes").select("topic_id, curriculum_topics(id, title, level_id, subject_id, term)").eq("teacher_id", id).eq("hidden", false),
  ]);
  if (!teacher) notFound();
  const topics = ((noteRows ?? []) as unknown as { curriculum_topics: { id: string; title: string; level_id: string; subject_id: string; term: number } | null }[])
    .map((n) => n.curriculum_topics)
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => Number(b.level_id === child.level_id) - Number(a.level_id === child.level_id) || a.term - b.term);
  const levelName = new Map(ref.levels.map((l) => [l.id, l.name]));
  const countryName = new Map(ref.countries.map((c) => [c.code, c.name]));
  const subjectLabel = (sid: string) => localName(sid, child.language_code, ref.subjects.find((x) => x.id === sid)?.name ?? sid);
  const state = ids.classTeachers.includes(id) ? "class" : ids.followed.includes(id) ? "following" : "none";

  return (
    <div className="space-y-6">
      <Link href="/learn/teachers" className="btn-text -ml-3"><ArrowLeft size={18} weight="bold" aria-hidden /> {t("findTeacher")}</Link>
      <div className={`card flex flex-wrap items-start justify-between gap-4 ${teacher.school_plan ? "border-2 border-gold" : ""}`}>
        <div>
          <h1 className="flex items-center gap-2 text-[2rem] leading-tight font-black">
            <ChalkboardTeacher size={30} weight="duotone" className="text-brown-ink" aria-hidden /> {teacher.display_name}
          </h1>
          <p className="text-muted">{[teacher.school_name, teacher.country_code ? countryName.get(teacher.country_code) : null].filter(Boolean).join(" · ")}</p>
          {teacher.school_plan && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-sm font-bold text-gold-ink">
              <Buildings size={16} weight="fill" aria-hidden /> School plan
            </p>
          )}
        </div>
        <FollowButton teacherId={id} state={state} labels={{ follow: t("follow"), following: t("following"), yourClass: t("yourClassTeacher") }} />
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-black">{t("teacherNotes")} ({topics.length})</h2>
        {topics.length === 0 && <p className="card text-muted">{t("noCurriculaYet")}</p>}
        <ul className="grid gap-2">
          {topics.map((tp) =>
            tp.level_id === child.level_id ? (
              <li key={tp.id}>
                <Link href={`/learn/topic/${tp.id}`} className="card-link group flex items-center justify-between gap-3 py-4">
                  <span>
                    <span className="block font-bold">{tp.title}</span>
                    <span className="block text-xs text-muted">{levelName.get(tp.level_id)} · {subjectLabel(tp.subject_id)}</span>
                  </span>
                  <ArrowRight size={16} weight="bold" className="text-maroon-ink transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden />
                </Link>
              </li>
            ) : (
              <li key={tp.id} className="card py-4 opacity-80">
                <span className="block font-bold">{tp.title}</span>
                <span className="block text-xs text-muted">{levelName.get(tp.level_id)} · {subjectLabel(tp.subject_id)}</span>
              </li>
            ),
          )}
        </ul>
      </section>
    </div>
  );
}
