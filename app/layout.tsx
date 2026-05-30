import "./globals.css";

import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { SITE_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/site";

import { Providers } from "./providers";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-aiguille-display",
  weight: ["400", "500", "600", "700"],
});

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-aiguille-sans",
  weight: ["400", "500", "600", "700"],
});

const ticker = Inter({
  subsets: ["latin"],
  variable: "--font-aiguille-ticker",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SITE_NAME} — Sporting memories`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["sport", "memories", "souvenirs", "football", "matchs", "L'Aiguille"],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Sporting memories`,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Sporting memories`,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport = {
  themeColor: "#1b3022",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${ticker.variable} antialiased`}
      suppressHydrationWarning={true}
    >
      <body className="min-h-screen bg-[var(--aiguille-green)] font-sans text-white">
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
