"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { PlayableLesson } from "@/lib/lesson";
import type { Mastery } from "@/lib/progress/mastery";

/** Only what a child needs to pick their profile offline — no other personal data is cached. */
export type OfflineProfile = {
  id: string;
  display_name: string;
  panda_name: string | null;
  language_code: string;
  level_name: string;
  tts_lang: string | null;
};

export type OfflineTopic = {
  key: string; // `${childId}:${topicId}`
  childId: string;
  topicId: string;
  title: string;
  subjectId: string;
  subjectName: string;
  lesson: PlayableLesson;
  savedAt: string;
  bytes: number;
};

export type OutboxItem = {
  client_uuid: string;
  kind: "attempt" | "event";
  body: Record<string, unknown>;
  created_at: string;
};

export type OfflineMeta = { key: "account"; userId: string; tier: string; periodEnd: string | null };

interface CBSchema extends DBSchema {
  profiles: { key: string; value: OfflineProfile };
  topics: { key: string; value: OfflineTopic; indexes: { byChild: string } };
  outbox: { key: string; value: OutboxItem };
  mastery: { key: string; value: Mastery & { key: string } };
  meta: { key: string; value: OfflineMeta };
}

let dbPromise: Promise<IDBPDatabase<CBSchema>> | null = null;

export function offlineDB() {
  if (typeof indexedDB === "undefined") throw new Error("IndexedDB unavailable");
  dbPromise ??= openDB<CBSchema>("classbridge", 1, {
    upgrade(db) {
      db.createObjectStore("profiles", { keyPath: "id" });
      const topics = db.createObjectStore("topics", { keyPath: "key" });
      topics.createIndex("byChild", "childId");
      db.createObjectStore("outbox", { keyPath: "client_uuid" });
      db.createObjectStore("mastery", { keyPath: "key" });
      db.createObjectStore("meta", { keyPath: "key" });
    },
  });
  return dbPromise;
}

export async function clearOfflineData() {
  const db = await offlineDB();
  await Promise.all([db.clear("profiles"), db.clear("topics"), db.clear("mastery"), db.clear("meta")]);
  // The outbox is kept so unsynced work is never lost.
}
