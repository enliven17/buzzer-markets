import "@solana/wallet-adapter-react-ui/styles.css";
import "./globals.css";
import "./motion.css";

import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import type { ReactNode } from "react";

import { AppProviders } from "@/components/app/app-providers";
import { Cursor } from "@/components/motion/cursor";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { THEME_SCRIPT } from "@/components/ui/theme-toggle";
import { PreconnectConvex } from "@/lib/preconnect";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-inter", display: "swap" });
// Mono is for tickers, timestamps and addresses only: never above the fold, so no preload.
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--font-plex", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "buzzer: trade the game while it is still being played", template: "%s on buzzer" },
  description: "A live sports prediction market on Solana devnet. Prices move with every play, trades settle in milliseconds with no wallet popups.",
  applicationName: "buzzer",
  // Absolute URLs for the social cards; the production domain unless Vercel says otherwise.
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://buzzer-markets.vercel.app"),
  openGraph: { type: "website", siteName: "buzzer", images: [{ url: "/og.png", width: 1200, height: 675, alt: "[buzzer] live sports prediction markets" }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#191919" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${plex.variable}`} suppressHydrationWarning>
      <head>
        {/* Sets data-theme before first paint: stored choice, else the system theme. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <PreconnectConvex />
      </head>
      <body>
        <a href="#main" className="subhead-semibold sr-only z-[10] rounded-12 bg-button-primary px-16 py-10 text-button-label-primary focus:not-sr-only focus:fixed focus:left-16 focus:top-16">
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
        <SmoothScroll />
        <Cursor />
        <div aria-hidden className="grain" />
      </body>
    </html>
  );
}
