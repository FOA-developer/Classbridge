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
      <h1 className="text-center text-[1.75rem] leading-tight font-black">Finish setting up</h1>
      <p className="mt-1 mb-7 text-center text-muted">Tell us who you are so we can open the right dashboard.</p>
      <OnboardingForm name={meta.display_name ?? ""} role={meta.role === "teacher" ? "teacher" : "parent"} />
    </>
  );
}
