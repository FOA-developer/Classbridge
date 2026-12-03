import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveChild } from "@/lib/session";
import { getTopicsForChild } from "@/lib/data/learning";
import { translator } from "@/lib/i18n/messages";
import { StatusChip } from "@/components/StatusChip";
import { DownloadButton } from "@/components/DownloadButton";

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { s, child } = await requireActiveChild();
  const t = translator(child.language_code);
  const { data: subject } = await s.supabase.from("subjects").select("*").eq("id", id).maybeSingle();
  if (!subject) notFound();
  const topics = (await getTopicsForChild(s.supabase, child, s.ent)).filter((tp) => tp.subject_id === id);
  const terms = [...new Set(topics.map((tp) => tp.term))].sort();
  const isDraft = topics.some((tp) => tp.source === "seed" && tp.review_status === "draft");

  return (
    <div>
      <Link href="/learn" className="text-sm font-bold text-muted hover:text-maroon">← {t("back")}</Link>
      <h1 className="mt-2 flex items-center gap-3 text-3xl font-black"><span aria-hidden>{subject.icon}</span> {subject.name}</h1>
      {isDraft && <p className="mt-1 text-xs font-bold text-brown">ⓘ {t("pendingReview")}</p>}

      {terms.map((term) => (
        <section key={term} className="mt-6">
          <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-muted">Term {term}</h2>
          <div className="grid gap-2">
            {topics
              .filter((tp) => tp.term === term)
              .map((tp) =>
                tp.locked ? (
                  <div key={tp.id} className="card flex items-center justify-between gap-3 py-4 opacity-80">
                    <span className="font-bold text-muted">🔒 {tp.title}</span>
                    <Link href="/parent/subscription" className="chip bg-gold-soft text-brown">{t("locked")}</Link>
                  </div>
                ) : (
                  <div key={tp.id} className="card flex flex-wrap items-center justify-between gap-3 py-4">
                    <Link href={`/learn/topic/${tp.id}`} className="flex-1 font-bold hover:text-maroon">
                      {tp.title}
                      {tp.source === "teacher" && <span className="ml-2 chip bg-maroon-soft text-maroon">🧑🏾‍🏫 {tp.className}</span>}
                    </Link>
                    <span className="flex items-center gap-2">
                      {s.ent.offlineDownloads && <DownloadButton small childId={child.id} topicIds={[tp.id]} label="" doneLabel="" />}
                      <StatusChip status={tp.status} t={t} />
                    </span>
                  </div>
                ),
              )}
          </div>
        </section>
      ))}
    </div>
  );
}
