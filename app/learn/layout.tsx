import Link from "next/link";
import { requireActiveChild } from "@/lib/session";
import { LogoMark } from "@/components/Logo";
import { translator } from "@/lib/i18n/messages";
import { switchProfileAction } from "@/app/profiles/actions";
import { LanguageQuickSwitch } from "./LanguageQuickSwitch";

export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const [{ data: langs }, { data: level }, { data: country }] = await Promise.all([
    s.supabase.from("languages").select("code, native_name, status").neq("status", "planned").order("sort"),
    s.supabase.from("levels").select("name").eq("id", child.level_id).maybeSingle(),
    s.supabase.from("countries").select("name").eq("code", child.country_code).maybeSingle(),
  ]);
  return (
    <div lang={child.language_code} className="min-h-dvh bg-paper">
      <header className="no-print border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <Link href="/learn" className="flex items-center gap-2" aria-label="Learner home">
            <LogoMark size={34} />
            <span className="leading-tight">
              <span className="block text-lg font-black">{child.display_name}</span>
              <span className="block text-xs font-bold text-muted">{level?.name} · {country?.name}</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageQuickSwitch current={child.language_code} languages={langs ?? []} label={t("language")} />
            <Link href="/learn/settings" className="btn-ghost px-3 py-2 text-sm" aria-label={t("settings")}>⚙️<span className="hidden sm:inline">{t("settings")}</span></Link>
            <form action={switchProfileAction}>
              <button className="btn-ghost px-3 py-2 text-sm" aria-label={t("switchProfile")}>👥<span className="hidden sm:inline">{t("switchProfile")}</span></button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
