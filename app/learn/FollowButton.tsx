import { Check } from "@phosphor-icons/react/dist/ssr/Check";
import { Plus } from "@phosphor-icons/react/dist/ssr/Plus";
import { followTeacherAction, unfollowTeacherAction } from "./actions";

/** Follow / unfollow a teacher. Class teachers are followed automatically (shown as a badge). */
export function FollowButton({ teacherId, state, labels }: { teacherId: string; state: "class" | "following" | "none"; labels: { follow: string; following: string; yourClass: string } }) {
  if (state === "class") return <span className="chip bg-green-soft px-3 py-1 text-green-ink"><Check size={14} weight="bold" aria-hidden /> {labels.yourClass}</span>;
  return (
    <form action={state === "following" ? unfollowTeacherAction : followTeacherAction}>
      <input type="hidden" name="teacher_id" value={teacherId} />
      {state === "following" ? (
        <button className="btn-ghost min-h-10 px-4 py-2 text-xs" aria-label={`${labels.following}: tap to unfollow`}>
          <Check size={16} weight="bold" aria-hidden /> {labels.following}
        </button>
      ) : (
        <button className="btn-green min-h-10 px-4 py-2 text-xs">
          <Plus size={16} weight="bold" aria-hidden /> {labels.follow}
        </button>
      )}
    </form>
  );
}
