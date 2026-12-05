import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

// Bump when the offline app shell changes so clients refresh the precached /offline page.
const OFFLINE_REVISION = "2026-12-03";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  // Service workers are only enabled in production builds (`npm run build && npm start`).
  disable: process.env.NODE_ENV === "development",
  reloadOnOnline: false, // ConnectionStatus syncs queued work instead of reloading mid-lesson
  additionalPrecacheEntries: [{ url: "/offline", revision: OFFLINE_REVISION }],
});

const nextConfig: NextConfig = {
  // Lets a production build run in a separate folder while `npm run dev` uses .next (local checks only).
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  poweredByHeader: false,
  // Teachers upload learning materials (up to 10 MB) through server actions.
  experimental: {
    serverActions: { bodySizeLimit: "50mb" }, // admin curriculum PDFs (teacher files stay capped at 10 MB in code)
  },
};

export default withSerwist(nextConfig);
