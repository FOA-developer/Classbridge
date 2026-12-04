"use client";

import { useEffect, useRef, useState } from "react";
import { PandaLoader } from "./PandaLoader";

const SHOW_AFTER_MS = 500; // quick actions never flash the overlay
const MIN_VISIBLE_MS = 900; // once shown, stay long enough to see the panda

/**
 * Shows the panda loader whenever a button's server action (save, publish, checkout, upload, sign-in…)
 * is still running after half a second. It watches the browser's fetch calls for Next.js server-action
 * requests (they carry a "Next-Action" header), so every form in the app is covered without wiring each button.
 * Page navigations are covered separately by the loading.tsx files.
 */
export function ActionPendingOverlay() {
  const [visible, setVisible] = useState(false);
  const inFlight = useRef(0);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownAt = useRef(0);

  useEffect(() => {
    const original = window.fetch;

    const isServerAction = (init?: RequestInit) => {
      const h = init?.headers;
      if (!h) return false;
      if (h instanceof Headers) return h.has("next-action");
      if (Array.isArray(h)) return h.some(([k]) => k.toLowerCase() === "next-action");
      return Object.keys(h).some((k) => k.toLowerCase() === "next-action");
    };

    const start = () => {
      inFlight.current += 1;
      if (inFlight.current === 1 && !showTimer.current) {
        showTimer.current = setTimeout(() => {
          showTimer.current = null;
          if (inFlight.current > 0) {
            shownAt.current = Date.now();
            setVisible(true);
          }
        }, SHOW_AFTER_MS);
      }
    };
    const end = () => {
      inFlight.current = Math.max(0, inFlight.current - 1);
      if (inFlight.current > 0) return;
      if (showTimer.current) {
        clearTimeout(showTimer.current);
        showTimer.current = null;
      }
      const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAt.current));
      setTimeout(() => {
        if (inFlight.current === 0) setVisible(false);
      }, shownAt.current ? wait : 0);
    };

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      if (!isServerAction(init)) return original(input, init);
      start();
      try {
        return await original(input, init);
      } finally {
        end();
      }
    };
    return () => {
      window.fetch = original;
    };
  }, []);

  if (!visible) return null;
  return (
    <div className="animate-pop fixed inset-0 z-[70] grid place-items-center bg-card/80 px-4 backdrop-blur-sm">
      <PandaLoader size={180} />
    </div>
  );
}
