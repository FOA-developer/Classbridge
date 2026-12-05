import { redirect } from "next/navigation";

/** Teachers no longer create curricula (the admin owns the official curriculum). They add notes instead. */
export default function NewCurriculumRedirect() {
  redirect("/teacher/notes");
}
