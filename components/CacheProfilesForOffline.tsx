"use client";

import { useEffect } from "react";
import { flushOutbox } from "@/lib/offline/sync";

/**
 * Warms the service-worker cache for the offline app and pushes any queued work.
 * (Profiles themselves are cached when lessons are downloaded — see lib/offline/downloads.ts.)
 */
export function CacheProfilesForOffline() {
  useEffect(() => {
    if (!navigator.onLine) return;
    void flushOutbox().catch(() => {});
    void fetch("/offline", { credentials: "same-origin" }).catch(() => {});
  }, []);
  return null;
}
