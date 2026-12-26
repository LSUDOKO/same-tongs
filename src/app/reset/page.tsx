import type { Metadata } from "next";
import { Reset } from "./reset";

export const metadata: Metadata = { title: "New password", referrer: "no-referrer", robots: { index: false } };

export default function Page() {
  return <Reset />;
}
