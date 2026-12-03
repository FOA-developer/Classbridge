import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { hasSupabase } from "@/lib/env";
import { ConnectionStatus } from "@/components/ConnectionStatus";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "ClassBridge", template: "%s · ClassBridge" },
  description: "Connecting Every Child to Better Learning — personalised, multilingual learning for African children, with parent and teacher dashboards.",
  manifest: "/manifest.webmanifest",
  applicationName: "ClassBridge",
  appleWebApp: { capable: true, title: "ClassBridge", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#7a1f2b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${nunito.variable} min-h-dvh antialiased`}>
        {!hasSupabase && (
          <div className="bg-gold-soft px-4 py-2 text-center text-sm font-semibold text-brown">
            Setup needed: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (see README).
          </div>
        )}
        <ConnectionStatus />
        {children}
      </body>
    </html>
  );
}
