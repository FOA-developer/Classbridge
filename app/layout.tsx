import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { hasSupabase } from "@/lib/env";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { DevServiceWorkerReset } from "@/components/DevServiceWorkerReset";
import { ActionPendingOverlay } from "@/components/panda/ActionPendingOverlay";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "ClassBridge", template: "%s · ClassBridge" },
  description: "Making quality education accessible to every African child: free to start, in their own language, on the phone they already have, even offline.",
  manifest: "/manifest.webmanifest",
  applicationName: "ClassBridge",
  appleWebApp: { capable: true, title: "ClassBridge", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${nunito.variable} min-h-dvh antialiased`}>
        {!hasSupabase && (
          <div className="bg-gold-soft px-4 py-2 text-center text-sm font-semibold text-brown-ink">
            Setup needed: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (see README).
          </div>
        )}
        <a href="#content" className="skip-link btn-primary min-h-11 px-4 py-2 text-xs">Skip to content</a>
        <DevServiceWorkerReset />
        <Suspense fallback={null}>
          <ActionPendingOverlay />
        </Suspense>
        <ConnectionStatus />
        <div id="content" tabIndex={-1} className="outline-none">{children}</div>
      </body>
    </html>
  );
}
