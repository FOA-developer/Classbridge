import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { Paperclip } from "@phosphor-icons/react/dist/ssr/Paperclip";
import Link from "next/link";
import type { Curriculum } from "@/lib/data/curricula";
import { followCurriculumAction, unfollowCurriculumAction } from "./actions";

/** A teacher-published curriculum with an Add / Remove button for the active child. */
export function CurriculumCard({
  c,
  files,
  levelName,
  subjectName,
  state,
  labels,
  showTeacherLink = true,
}: {
  c: Curriculum;
  files?: number;
  levelName?: string;
  subjectName?: string;
  /** following = child added it; class = comes automatically from the child's class; none = not added */
  state: "following" | "class" | "none";
  labels: { add: string; remove: string; added: string; topics: string };
  showTeacherLink?: boolean;
}) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-lg font-extrabold">{c.title}</div>
        <div className="text-sm text-muted">
          {[levelName, subjectName].filter(Boolean).join(" · ")}
          {showTeacherLink && (
            <>
              {" · "}
              <Link href={`/learn/teachers/${c.owner_id}`} className="font-bold text-maroon-ink hover:underline"><ChalkboardTeacher size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{c.author_name || "Teacher"}</Link>
              {c.school_name && <span> · {c.school_name}</span>}
            </>
          )}
        </div>
        {c.description && <p className="mt-1 text-sm">{c.description}</p>}
        <div className="mt-1 flex flex-wrap gap-1 text-xs">
          <span className="chip bg-paper ring-1 ring-line">{labels.topics}</span>
          {!!files && <span className="chip bg-gold-soft text-brown-ink"><Paperclip size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{files}</span>}
        </div>
      </div>
      {state === "class" ? (
        <span className="chip bg-green-soft px-3 py-1 text-green-ink"><Check size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{labels.added}</span>
      ) : state === "following" ? (
        <form action={unfollowCurriculumAction}>
          <input type="hidden" name="curriculum_id" value={c.id} />
          <button className="btn-ghost px-4 py-2 text-sm"><Check size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{labels.added} · {labels.remove}</button>
        </form>
      ) : (
        <form action={followCurriculumAction}>
          <input type="hidden" name="curriculum_id" value={c.id} />
          <button className="btn-green px-4 py-2 text-sm">+ {labels.add}</button>
        </form>
      )}
    </div>
  );
}
