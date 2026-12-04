"use client";

import { ArrowLeft } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { WifiHigh } from "@phosphor-icons/react/dist/csr/WifiHigh";
import { useEffect, useState } from "react";
import { offlineDB, type OfflineProfile, type OfflineTopic } from "@/lib/offline/db";
import { pendingCount } from "@/lib/offline/sync";
import { LessonPlayer } from "@/components/LessonPlayer";
import { PandaBuddy } from "@/components/panda/Panda";
import { Logo } from "@/components/Logo";
import { translator } from "@/lib/i18n/messages";
import { STATUS_LABEL, type Mastery } from "@/lib/progress/mastery";

/**
 * Offline learning: pick a profile → pick a saved lesson → learn & practise.
 * Uses only data saved in IndexedDB. Quiz results queue in the outbox and sync when back online.
 */
export function OfflineApp() {
  const [profiles, setProfiles] = useState<OfflineProfile[] | null>(null);
  const [active, setActive] = useState<OfflineProfile | null>(null);
  const [topics, setTopics] = useState<OfflineTopic[]>([]);
  const [mastery, setMastery] = useState<Record<string, Mastery>>({});
  const [lesson, setLesson] = useState<OfflineTopic | null>(null);
  const [pending, setPending] = useState(0);
  const [expired, setExpired] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    (async () => {
      try {
        const db = await offlineDB();
        const meta = await db.get("meta", "account");
        // Offline entitlement check: cached subscription must still be in date.
        if (meta?.periodEnd && new Date(meta.periodEnd) < new Date()) setExpired(true);
        setProfiles(await db.getAll("profiles"));
      } catch {
        setProfiles([]);
      }
      setPending(await pendingCount());
    })();
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  async function openProfile(p: OfflineProfile) {
    const db = await offlineDB();
    const rows = await db.getAllFromIndex("topics", "byChild", p.id);
    const ms = await db.getAll("mastery");
    setMastery(Object.fromEntries(ms.filter((m) => m.key.startsWith(p.id + ":")).map((m) => [m.key.split(":")[1], m])));
    setTopics(rows.sort((a, b) => a.subjectId.localeCompare(b.subjectId) || a.title.localeCompare(b.title)));
    setActive(p);
  }

  async function exitLesson() {
    setLesson(null);
    setPending(await pendingCount());
    if (active) await openProfile(active);
  }

  const t = translator(active?.language_code ?? "en");

  if (profiles === null) return <main className="p-8 text-center text-muted">{t("loading")}</main>;

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Logo />
          <span className={`chip ${online ? "bg-green-soft text-green-ink" : "bg-brown text-white"}`}>
            {online ? `● ${t("online")}` : `● ${t("offline")}`}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        {pending > 0 && (
          <p className="mb-4 rounded-2xl bg-gold-soft px-4 py-2 text-sm font-bold text-brown-ink">
            <WifiHigh size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{pending} saved activit{pending === 1 ? "y" : "ies"} will sync when you&apos;re back online{online ? " (sign in to sync)" : ""}.
          </p>
        )}
        {online && (
          <p className="mb-4 text-sm">
            You&apos;re online. <a className="font-bold text-maroon-ink underline" href="/profiles">Go to the full ClassBridge app →</a>
          </p>
        )}

        {expired ? (
          <PandaBuddy mood="encourage" message="Your family's subscription has ended. Ask a grown-up to renew it when you're online." />
        ) : lesson && active ? (
          <LessonPlayer
            lesson={lesson.lesson}
            childId={active.id}
            childName={active.display_name}
            pandaName={active.panda_name ?? "Panda"}
            uiLang={active.language_code}
            ttsLang={active.tts_lang}
            languageBeta={active.language_code !== "en"}
            aiEnabled={false}
            askEnabled={false}
            isDraftCurriculum={false}
            backHref="/offline"
            onExit={exitLesson}
          />
        ) : active ? (
          <div className="space-y-4">
            <button className="text-sm font-bold text-muted" onClick={() => setActive(null)}><ArrowLeft size={18} weight="bold" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}{t("switchProfile")}</button>
            <PandaBuddy
              name={active.panda_name}
              mood={online ? "happy" : "offline"}
              ttsLang={active.tts_lang}
              message={online ? t("pandaGreeting", { name: active.display_name, panda: active.panda_name ?? "Panda" }) : t("pandaOffline")}
            />
            <h1 className="text-2xl font-black">{t("downloaded")}</h1>
            {topics.length === 0 ? (
              <p className="card text-muted">No lessons saved yet. When you&apos;re online, tap &ldquo;{t("downloadWeek")}&rdquo; on your learner home.</p>
            ) : (
              <div className="grid gap-2">
                {topics.map((tp) => {
                  const m = mastery[tp.topicId];
                  return (
                    <button key={tp.key} onClick={() => setLesson(tp)} className="card flex items-center justify-between gap-3 py-4 text-left hover:border-maroon-ink">
                      <span>
                        <span className="block font-extrabold">{tp.title}</span>
                        <span className="text-sm text-muted">{tp.subjectName}</span>
                      </span>
                      <span className="chip bg-green-soft text-green-ink">{m ? STATUS_LABEL[m.status] : t("startLesson")}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h1 className="text-center text-3xl font-black">{t("whoIsLearning")}</h1>
            {profiles.length === 0 ? (
              <div className="mx-auto mt-6 max-w-md">
                <PandaBuddy mood="offline" message="No lessons are saved on this device yet. Next time you're online, open your learner home and tap “Save lessons for offline”." />
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {profiles.map((p) => (
                  <button key={p.id} onClick={() => openProfile(p)} className="card flex flex-col items-center gap-2 p-6 hover:border-maroon-ink">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-maroon-soft text-3xl font-black text-maroon-ink">{p.display_name[0]}</span>
                    <span className="text-lg font-black">{p.display_name}</span>
                    <span className="text-sm text-muted">{p.level_name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
