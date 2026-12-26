"use client";

import { Brand } from "@/components/Logo";

export default function Failed({ reset }: { reset: () => void }) {
  return (
    <main className="lights lost" data-lights="off">
      <Brand />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized art */}
      <img src="/art/pinch-worried.webp" alt="" />
      <h1>Something stopped working on this page</h1>
      <p>Your saved kitchens are not affected. Try again, and reload if it happens twice.</p>
      <button type="button" className="btn solid" onClick={reset}>Try again</button>
    </main>
  );
}
