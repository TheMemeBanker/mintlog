import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://thememebanker.github.io/mintlog";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const DESC = "Every token launch on Solana, logged as it happens. Launch rates, migrations, creators, holders, liquidity and volume for every mint, free.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "MINTLOG — every launch, logged", template: "%s — MINTLOG" },
  description: DESC,
  icons: { icon: [{ url: `${BASE}/icon.svg?v=1`, type: "image/svg+xml" }] },
  openGraph: { title: "MINTLOG — every launch, logged", description: DESC, siteName: "MINTLOG", type: "website", url: SITE, images: [{ url: `${BASE}/og.png?v=1`, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "MINTLOG — every launch, logged", description: DESC, images: [`${BASE}/og.png?v=1`] },
};
export const viewport: Viewport = { themeColor: "#0a0b0f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
