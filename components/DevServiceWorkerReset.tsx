"use client";

import { useEffect } from "react";

/**
 * Development only: removes any service worker and caches left on localhost by a production run
 * (`npm run build && npm start`). A leftover worker serves old cached code to the dev server and causes
 * "Cannot read properties of undefined (reading 'call')" crashes. In production this does nothing.
 */
export function DevServiceWorkerReset() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.getRegistrations().then(async (regs) => {
      if (!regs.length) return;
      await Promise.all(regs.map((r) => r.unregister()));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      window.location.reload();
    });
  }, []);
  return null;
}
