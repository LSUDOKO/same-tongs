import type { Metadata } from "next";
import { Pass } from "./pass";

export const metadata: Metadata = { title: "Pass card", robots: { index: false } };

export default function Page() {
  return <Pass />;
}
