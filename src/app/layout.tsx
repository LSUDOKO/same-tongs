import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Same Tongs", template: "%s | Same Tongs" },
  description: "See how an allergen travels through your kitchen, and the one change that stops it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
