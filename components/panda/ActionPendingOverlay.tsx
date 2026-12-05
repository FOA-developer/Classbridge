"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { PandaLoader } from "./PandaLoader";

const SHOW_AFTER_MS = 500; // quick actions never flash the overlay
const MIN_VISIBLE_MS = 900; // once shown, stay long enough to see the panda
const NAV_SHOW_AFTER_MS = 250; // fast page changes never flash it
const NAV_GIVE_UP_MS = 45_000; // safety: hide if a click never produced a new page

/**
 * Shows the panda loader whenever a button's server action (save, publish, checkout, upload, sign-in…)
 * is still running after half a second. It watches the browser's fetch calls for Next.js server-action
 * requests (they carry a "Next-Action" header), so every form in the app is covered without wiring each button.
 * It also shows right after an in-app link click until the new page renders (loading.tsx only appears once
 * the server starts answering).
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

  // ───────── Page navigations: show the panda as soon as an in-app link is clicked ─────────
  // (loading.tsx only appears once the server starts answering; in development the server first has to build
  // the page, so without this the screen just sits still after a click.)
  const pathname = usePathname();
  const search = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const navTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navGuard = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A new URL has rendered: the navigation is done.
  useEffect(() => {
    if (navTimer.current) clearTimeout(navTimer.current);
    if (navGuard.current) clearTimeout(navGuard.current);
    navTimer.current = navGuard.current = null;
    setNavigating(false);
  }, [pathname, search]);

  useEffect(() => {
    const begin = () => {
      if (navTimer.current) return;
      navTimer.current = setTimeout(() => setNavigating(true), NAV_SHOW_AFTER_MS);
      // Never get stuck (e.g. a link that turns out not to navigate).
      navGuard.current = setTimeout(() => {
        if (navTimer.current) clearTimeout(navTimer.current);
        navTimer.current = null;
        setNavigating(false);
      }, NAV_GIVE_UP_MS);
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return; // files, external sites
      if (url.pathname === location.pathname && url.search === location.search) return; // same page / hash link
      begin();
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      // GET forms (e.g. teacher search) navigate; server-action forms are covered by the fetch watcher above.
      if (!e.defaultPrevented && form.method?.toLowerCase() === "get" && !form.getAttribute("action")?.startsWith("javascript")) begin();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  if (!visible && !navigating) return null;
  return (
    <div className="animate-pop fixed inset-0 z-[70] grid place-items-center bg-card/80 px-4 backdrop-blur-sm">
      <PandaLoader size={180} />
    </div>
  );
}
