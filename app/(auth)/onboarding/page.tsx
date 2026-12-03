import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { OnboardingForm } from "../AuthForms";

export default async function OnboardingPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.account) redirect(s.account.role === "teacher" ? "/teacher" : "/profiles");
  const {
    data: { user },
  } = await s.supabase.auth.getUser();
  const meta = (user?.user_metadata ?? {}) as { display_name?: string; role?: string };
  return (
    <>
      <h1 className="mb-1 text-2xl font-black">Finish setting up</h1>
      <p className="mb-5 text-sm text-muted">Tell us who you are so we can open the right dashboard.</p>
      <OnboardingForm name={meta.display_name ?? ""} role={meta.role === "teacher" ? "teacher" : "parent"} />
    </>
  );
}
