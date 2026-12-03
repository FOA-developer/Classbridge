"use client";

import { useEffect, useState } from "react";
import { flushOutbox } from "@/lib/offline/sync";

/** Shows a banner when offline, and syncs queued offline work as soon as the connection returns. */
export function ConnectionStatus() {
  const [online, setOnline] = useState(true);
  const [synced, setSynced] = useState<number | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const sync = async () => {
      try {
        const n = await flushOutbox();
        if (n > 0) {
          setSynced(n);
          setTimeout(() => setSynced(null), 5000);
        }
      } catch {
        /* will retry next time */
      }
    };
    const up = () => {
      setOnline(true);
      void sync();
    };
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    if (navigator.onLine) void sync();
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  if (!online) {
    return (
      <div role="status" className="no-print sticky top-0 z-50 flex items-center justify-center gap-2 bg-brown px-4 py-2 text-sm font-bold text-white">
        <span className="inline-block h-2 w-2 rounded-full bg-gold" /> You&apos;re offline — saved lessons still work.{" "}
        <a href="/offline" className="underline">Open offline learning</a>
      </div>
    );
  }
  if (synced) {
    return (
      <div role="status" className="no-print sticky top-0 z-50 bg-green px-4 py-2 text-center text-sm font-bold text-white">
        Back online — synced {synced} saved {synced === 1 ? "activity" : "activities"}.
      </div>
    );
  }
  return null;
}
