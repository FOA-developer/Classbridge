import { UsersThree } from "@phosphor-icons/react/dist/ssr/UsersThree";
import { requireActiveChild } from "@/lib/session";
import { translator } from "@/lib/i18n/messages";
import { switchProfileAction } from "@/app/profiles/actions";
import { AppShell } from "@/components/shell/AppShell";
import { PandaFace } from "@/components/panda/Panda";
import { LanguageQuickSwitch } from "./LanguageQuickSwitch";

export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const [{ data: langs }, { data: level }, { data: country }] = await Promise.all([
    s.supabase.from("languages").select("code, native_name, status").neq("status", "planned").order("sort"),
    s.supabase.from("levels").select("name").eq("id", child.level_id).maybeSingle(),
    s.supabase.from("countries").select("name").eq("code", child.country_code).maybeSingle(),
  ]);
  const nav = [
    { href: "/learn", label: t("navLearn"), icon: "learn", exact: true },
    { href: "/learn/curriculum", label: t("curricula"), icon: "curricula" },
    { href: "/learn/teachers", label: t("navTeachers"), icon: "teachers" },
    { href: "/learn/settings", label: t("settings"), icon: "settings" },
  ];
  return (
    <div lang={child.language_code}>
      <AppShell
        nav={nav}
        home="/learn"
        label="Learner"
        actions={
          <>
            <LanguageQuickSwitch current={child.language_code} languages={langs ?? []} label={t("language")} />
            <form action={switchProfileAction}>
              <button className="btn-ghost min-h-11 px-3 py-2 text-xs" aria-label={t("switchProfile")}>
                <UsersThree size={20} weight="bold" aria-hidden />
                <span className="hidden sm:inline">{t("switchProfile")}</span>
              </button>
            </form>
          </>
        }
        sidebarFooter={
          <div className="flex items-center gap-3 rounded-2xl bg-raised p-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-maroon-soft">
              <PandaFace size={34} mood="happy" grounded={false} />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-black">{child.display_name}</span>
              <span className="block truncate text-xs font-bold text-muted">{level?.name} · {country?.name}</span>
            </span>
          </div>
        }
      >
        {children}
      </AppShell>
    </div>
  );
}
