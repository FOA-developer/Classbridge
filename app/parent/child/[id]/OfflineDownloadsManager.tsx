"use client";

import { useEffect, useState } from "react";
import { offlineStorageSummary, removeDownloads } from "@/lib/offline/downloads";
import { pendingCount } from "@/lib/offline/sync";

/** Lets parents see and clear lessons saved on this device for a child. */
export function OfflineDownloadsManager({ childId, childName }: { childId: string; childName: string }) {
  const [summary, setSummary] = useState<{ count: number; bytes: number } | null>(null);
  const [pending, setPending] = useState(0);

  const refresh = () => {
    offlineStorageSummary(childId).then(setSummary).catch(() => setSummary({ count: 0, bytes: 0 }));
    pendingCount().then(setPending);
  };
  useEffect(refresh, [childId]);

  return (
    <section className="card">
      <h2 className="text-lg font-extrabold">📶 Offline on this device</h2>
      {summary === null ? (
        <p className="text-sm text-muted">Checking…</p>
      ) : (
        <>
          <p className="mt-1 text-sm">
            {summary.count} lesson{summary.count === 1 ? "" : "s"} saved for {childName} ({Math.max(1, Math.round(summary.bytes / 1024))} KB).
          </p>
          {pending > 0 && <p className="text-sm font-bold text-brown">{pending} activit{pending === 1 ? "y" : "ies"} waiting to sync.</p>}
          {summary.count > 0 && (
            <button
              className="mt-2 text-sm font-bold text-maroon"
              onClick={async () => {
                await removeDownloads(childId);
                refresh();
              }}
            >
              Remove saved lessons
            </button>
          )}
        </>
      )}
      <p className="mt-2 text-xs text-muted">Children save lessons from their learner home. Offline work syncs automatically when you&apos;re back online.</p>
    </section>
  );
}
