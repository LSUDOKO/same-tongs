import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "./globals.css";
import "./landing.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://same-tongs.amplify.app"),
  title: { default: "Same Tongs", template: "%s | Same Tongs" },
  description: "See how an allergen travels through your kitchen, and the one change that stops it.",
  openGraph: { type: "website", siteName: "Same Tongs", title: "The chips have no nuts in them. The tongs do." },
  twitter: { card: "summary_large_image" },
};

// Asked for early, so the headline does not change shape after it is on screen.
const outfit = new URL("@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2", import.meta.url).toString();

export const viewport: Viewport = { themeColor: "#1d1230" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  preload(outfit, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
