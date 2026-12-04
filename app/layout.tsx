import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import Consent from "./components/Consent";

const font = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const ADSENSE = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
const GSC = process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? "";

const DESC =
  "Konsept is a free browser-based drafting tool for flat technical drawings: ISO, ANSI and architectural sheets, a custom title block, pencil texture, screentone and exports to PDF, PNG, JPEG and SVG.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Konsept: free 2D drafting in your browser", template: "%s | Konsept" },
  description: DESC,
  openGraph: { title: "Konsept: free 2D drafting in your browser", description: DESC, siteName: "Konsept", type: "website", url: "/" },
  // Search Console ownership check (HTML tag method) and AdSense site check
  verification: GSC ? { google: GSC } : undefined,
  other: ADSENSE ? { "google-adsense-account": ADSENSE } : {},
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={font.className}>
        {children}
        <Consent />
      </body>
    </html>
  );
}
