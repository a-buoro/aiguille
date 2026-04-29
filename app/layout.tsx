import "./globals.css";

import { Cormorant_Garamond, DM_Sans, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";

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

export const metadata = {
  title: "L'Aiguille",
  description: "The greatest victories, forever — sporting memories.",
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
