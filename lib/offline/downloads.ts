"use client";

import { offlineDB, type OfflineProfile, type OfflineTopic } from "./db";
import type { PlayableLesson } from "@/lib/lesson";

export type OfflineBundle = {
  account: { userId: string; tier: string; periodEnd: string | null };
  profile: OfflineProfile;
  topics: { topicId: string; title: string; subjectId: string; subjectName: string; lesson: PlayableLesson }[];
};

/** Downloads lessons for a child and stores them in IndexedDB for offline use. */
export async function downloadForOffline(childId: string, topicIds?: string[]): Promise<number> {
  const params = new URLSearchParams({ child: childId });
  if (topicIds?.length) params.set("topics", topicIds.join(","));
  const res = await fetch(`/api/offline/bundle?${params}`);
  if (!res.ok) throw new Error(res.status === 403 ? "Your plan doesn't include these lessons." : "Download failed");
  const bundle = (await res.json()) as OfflineBundle;

  const db = await offlineDB();
  const tx = db.transaction(["profiles", "topics", "meta"], "readwrite");
  await tx.objectStore("meta").put({ key: "account", ...bundle.account });
  await tx.objectStore("profiles").put(bundle.profile);
  const now = new Date().toISOString();
  for (const t of bundle.topics) {
    const row: OfflineTopic = {
      key: `${childId}:${t.topicId}`,
      childId,
      topicId: t.topicId,
      title: t.title,
      subjectId: t.subjectId,
      subjectName: t.subjectName,
      lesson: t.lesson,
      savedAt: now,
      bytes: JSON.stringify(t.lesson).length,
    };
    await tx.objectStore("topics").put(row);
  }
  await tx.done;
  return bundle.topics.length;
}

export async function downloadedTopicIds(childId: string): Promise<Set<string>> {
  try {
    const db = await offlineDB();
    const rows = await db.getAllFromIndex("topics", "byChild", childId);
    return new Set(rows.map((r) => r.topicId));
  } catch {
    return new Set();
  }
}

export async function offlineStorageSummary(childId?: string) {
  const db = await offlineDB();
  const rows = childId ? await db.getAllFromIndex("topics", "byChild", childId) : await db.getAll("topics");
  return { count: rows.length, bytes: rows.reduce((n, r) => n + r.bytes, 0) };
}

export async function removeDownloads(childId: string) {
  const db = await offlineDB();
  const rows = await db.getAllFromIndex("topics", "byChild", childId);
  const tx = db.transaction("topics", "readwrite");
  await Promise.all([...rows.map((r) => tx.store.delete(r.key)), tx.done]);
}
