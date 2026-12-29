import type { Metadata } from "next";
import { Suspense } from "react";
import { Room, WorkspaceLoader } from "./loader";

export const metadata: Metadata = {
  title: "The kitchen",
  description: "Pick an allergen, turn the lights off, and see every dish it can reach.",
};

export default function Page() {
  return (
    <Suspense fallback={<Room />}>
      <WorkspaceLoader />
    </Suspense>
  );
}
