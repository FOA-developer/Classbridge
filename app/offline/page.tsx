import type { Metadata } from "next";
import { OfflineApp } from "./OfflineApp";

export const metadata: Metadata = { title: "Offline learning" };

// Fully static so the service worker can precache it and serve it with no connection.
export const dynamic = "force-static";

export default function OfflinePage() {
  return <OfflineApp />;
}
