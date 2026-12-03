import Link from "next/link";
import { requireActiveChild } from "@/lib/session";
import { getRefData } from "@/lib/data/learning";
import { translator } from "@/lib/i18n/messages";
import { SettingsForm } from "./SettingsForm";

export default async function LearnerSettings({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const ref = await getRefData(s.supabase);
  return (
    <div className="mx-auto max-w-xl">
      <Link href="/learn" className="text-sm font-bold text-muted hover:text-maroon">← {t("back")}</Link>
      <h1 className="mt-2 text-3xl font-black">{t("settings")}</h1>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-maroon-soft px-4 py-3 font-bold text-maroon">Please check your choices and try again.</p>}
      <SettingsForm
        child={{ language_code: child.language_code, country_code: child.country_code, level_id: child.level_id }}
        countries={ref.countries}
        levels={ref.levels}
        languages={ref.languages}
        labels={{ chooseLanguage: t("chooseLanguage"), chooseRegion: t("chooseRegion"), level: t("level"), save: t("save"), beta: t("betaTranslation") }}
      />
    </div>
  );
}
