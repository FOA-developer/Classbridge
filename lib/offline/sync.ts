"use client";

import { offlineDB, type OutboxItem } from "./db";
import { updateMastery } from "@/lib/progress/mastery";

export function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // RFC4122 v4 fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export type AttemptBody = {
  client_uuid: string;
  child_id: string;
  topic_id: string;
  lesson_id: string | null;
  score: number;
  total: number;
  answers: number[];
  offline: boolean;
  created_at: string;
};

export type EventBody = {
  client_uuid: string;
  child_id: string;
  type: "lesson_opened" | "lesson_completed" | "explain_again" | "hint" | "ask" | "downloaded";
  topic_id: string | null;
  payload?: Record<string, unknown>;
  created_at: string;
};

async function post(attempts: AttemptBody[], events: EventBody[]) {
  const res = await fetch("/api/sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ attempts, events }),
  });
  if (!res.ok) throw new Error(`sync failed: ${res.status}`);
  return (await res.json()) as { inserted: number; duplicates: number; mastery: Record<string, unknown> };
}

/**
 * Records a finished quiz. Online → sent straight to the server. Offline (or if the request fails) →
 * queued in the IndexedDB outbox and synced later. Local mastery is updated either way.
 */
export async function recordAttempt(a: Omit<AttemptBody, "client_uuid" | "created_at" | "offline">) {
  const body: AttemptBody = { ...a, client_uuid: uuid(), created_at: new Date().toISOString(), offline: !navigator.onLine };
  await updateLocalMastery(a.child_id, a.topic_id, a.score, a.total);
  if (navigator.onLine) {
    try {
      const r = await post([body], []);
      return { queued: false, result: r };
    } catch {
      /* fall through to queue */
    }
  }
  await enqueue({ client_uuid: body.client_uuid, kind: "attempt", body: { ...body, offline: true }, created_at: body.created_at });
  return { queued: true, result: null };
}

export async function recordEvent(e: Omit<EventBody, "client_uuid" | "created_at">) {
  const body: EventBody = { ...e, client_uuid: uuid(), created_at: new Date().toISOString() };
  if (navigator.onLine) {
    try {
      await post([], [body]);
      return;
    } catch {
      /* queue */
    }
  }
  try {
    await enqueue({ client_uuid: body.client_uuid, kind: "event", body, created_at: body.created_at });
  } catch {
    /* non-critical */
  }
}

async function enqueue(item: OutboxItem) {
  const db = await offlineDB();
  await db.put("outbox", item);
}

async function updateLocalMastery(childId: string, topicId: string, score: number, total: number) {
  try {
    const db = await offlineDB();
    const key = `${childId}:${topicId}`;
    const prev = await db.get("mastery", key);
    const next = updateMastery(prev ?? null, score, total);
    await db.put("mastery", { ...next, key });
  } catch {
    /* IndexedDB unavailable (private mode) — server is the source of truth */
  }
}

export async function pendingCount(): Promise<number> {
  try {
    return (await offlineDB()).count("outbox");
  } catch {
    return 0;
  }
}

let flushing: Promise<number> | null = null;

/** Sends queued work to the server. Safe to call repeatedly: the server ignores duplicates by client_uuid. */
export function flushOutbox(): Promise<number> {
  flushing ??= (async () => {
    try {
      let db;
      try {
        db = await offlineDB();
      } catch {
        return 0;
      }
      const items = await db.getAll("outbox");
      if (!items.length) return 0;
      const attempts = items.filter((i) => i.kind === "attempt").map((i) => i.body as AttemptBody);
      const events = items.filter((i) => i.kind === "event").map((i) => i.body as EventBody);
      await post(attempts, events);
      const tx = db.transaction("outbox", "readwrite");
      await Promise.all([...items.map((i) => tx.store.delete(i.client_uuid)), tx.done]);
      return attempts.length;
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}
