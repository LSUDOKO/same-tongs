import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./landing.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://same-tongs.amplify.app"),
  title: { default: "Same Tongs", template: "%s | Same Tongs" },
  description: "See how an allergen travels through your kitchen, and the one change that stops it.",
  openGraph: { type: "website", siteName: "Same Tongs", title: "The chips have no nuts in them. The tongs do." },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#1d1230" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
