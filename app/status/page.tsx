import type { Metadata } from "next";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { XCircle } from "@phosphor-icons/react/dist/ssr/XCircle";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { hasAI, hasServiceRole, hasSupabase } from "@/lib/env";
import { MODEL, FAST_MODEL } from "@/lib/ai/client";

export const metadata: Metadata = { title: "Prototype status" };
export const dynamic = "force-dynamic";

type Status = "functional" | "simulated" | "development" | "needs-config";

const BADGE: Record<Status, string> = {
  functional: "bg-green-soft text-green-ink",
  simulated: "bg-gold-soft text-brown-ink",
  development: "bg-brown-soft text-brown-ink",
  "needs-config": "bg-maroon-soft text-maroon-ink",
};
const LABEL: Record<Status, string> = { functional: "Functional", simulated: "Simulated", development: "In development", "needs-config": "Needs configuration" };

export default function StatusPage() {
  const db = hasSupabase && hasServiceRole();
  const ai = hasAI();
  const dbOr = (s: Status): Status => (db ? s : "needs-config");
  const aiOr = (s: Status): Status => (db && ai ? s : "needs-config");

  const rows: { area: string; feature: string; status: Status; note: string }[] = [
    { area: "Access", feature: "Landing page and navigation (FR01)", status: "functional", note: "" },
    { area: "Access", feature: "Parent and teacher sign-up / sign-in (FR02)", status: dbOr("functional"), note: "Supabase Auth, email + password" },
    { area: "Subscriptions", feature: "Plan display and comparison: Free / Individual / Family / School (FR04, FR05)", status: "functional", note: "Prices in NGN, USD, TZS, RWF, SZL" },
    { area: "Subscriptions", feature: "Payment (FR06)", status: "simulated", note: "Simulated checkout. No money moves. A real gateway plugs into lib/payments/provider.ts" },
    { area: "Subscriptions", feature: "Free vs Premium permissions, School plan unlocks Premium for linked learners (FR09, FR10)", status: dbOr("functional"), note: "lib/entitlements.ts, enforced on the server" },
    { area: "Subscriptions", feature: "Upgrade and renew (FR16)", status: dbOr("functional"), note: "Renewal is simulated; no automatic billing" },
    { area: "Family", feature: "Family account with separate child profiles (FR03)", status: dbOr("functional"), note: "Row-level security keeps each child's data separate" },
    { area: "Family", feature: "Parent PIN for the parent area", status: dbOr("functional"), note: "" },
    { area: "Learning", feature: "Language selection: English, Hausa, Yorùbá, Igbo, siSwati (FR07)", status: dbOr("functional"), note: "Native-language content is a beta draft pending native-speaker review" },
    { area: "Learning", feature: "Curricula for Nigeria, Tanzania, Rwanda, Eswatini, Somalia + region switching", status: dbOr("functional"), note: "Topic outlines are drafts pending educator review" },
    { area: "Learning", feature: "Sample learning activity: lesson + quiz with instant feedback (FR08)", status: dbOr("functional"), note: "Pre-written Fractions lesson in all 5 languages" },
    { area: "Learning", feature: "AI lessons, explain again, hints, wrong-answer help (FR11)", status: aiOr("functional"), note: `Claude API · ${MODEL}${FAST_MODEL !== MODEL ? ` / ${FAST_MODEL}` : ""} · child-safety filters` },
    { area: "Learning", feature: "Panda study buddy, named by the child (FR15)", status: "functional", note: "" },
    { area: "Learning", feature: "Panda speaks aloud (FR17)", status: "development", note: "Uses the browser's voice where one exists for the language (usually English); otherwise text only" },
    { area: "Learning", feature: "Offline mode: save lessons, learn offline, sync later", status: dbOr("functional"), note: "Needs a production build (service worker)" },
    { area: "Parents", feature: "Progress dashboard, updates feed, reminders (FR12)", status: dbOr("functional"), note: "Reminders show in the app; email/push is not built yet" },
    { area: "Teachers", feature: "Teacher dashboard, class codes, assigned learners (FR13)", status: dbOr("functional"), note: "" },
    { area: "Teachers", feature: "Curriculum input: paste → topics (FR14)", status: dbOr("functional"), note: ai ? "AI organises pasted text" : "Line-by-line fallback (AI not configured)" },
    { area: "Teachers", feature: "Learning reports (printable)", status: dbOr("functional"), note: "" },
    { area: "Teachers", feature: "Publish curricula, written lessons and files (PDF, images, documents) to all users", status: dbOr("functional"), note: "Live immediately; the admin can hide anything" },
    { area: "Learning", feature: "Pick curricula: official + any teacher's; teacher & school directory", status: dbOr("functional"), note: "School-plan learners are pointed to their teacher's page" },
    { area: "Admin", feature: "Founder view: users, profile counts, teachers, curricula, materials, moderation", status: dbOr("functional"), note: "Admins set by ADMIN_EMAILS" },
    { area: "Safety", feature: "Human review workflow for AI lessons and translations", status: "development", note: "Lessons are labelled AI-generated; full review tooling comes next" },
  ];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-[2rem] leading-tight font-black md:text-[2.5rem]">Prototype status</h1>
        <p className="mt-1 text-muted">What&apos;s functional, simulated or still in development (PRD §12.2).</p>

        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Env ok={hasSupabase} label="Supabase" />
          <Env ok={hasServiceRole()} label="Service role key" />
          <Env ok={ai} label="Claude API key" />
        </div>

        <div className="card mt-6 overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-brown-soft">
              <tr>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Feature</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.feature} className="border-t border-line align-top">
                  <td className="px-4 py-3 font-bold text-muted">{r.area}</td>
                  <td className="px-4 py-3 font-semibold">{r.feature}</td>
                  <td className="px-4 py-3"><span className={`chip ${BADGE[r.status]}`}>{LABEL[r.status]}</span></td>
                  <td className="px-4 py-3 text-muted">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function Env({ ok, label }: { ok: boolean; label: string }) {
  return <span className={`chip px-3 py-1 ${ok ? "bg-green-soft text-green-ink" : "bg-maroon-soft text-maroon-ink"}`}>{ok ? <CheckCircle size={16} weight="fill" aria-hidden /> : <XCircle size={16} weight="fill" aria-hidden />} {label}</span>;
}
