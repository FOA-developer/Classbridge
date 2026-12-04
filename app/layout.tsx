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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#15110f" },
  ],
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
        <ConnectionStatus />
        <div id="content" tabIndex={-1} className="outline-none">{children}</div>
      </body>
    </html>
  );
}
