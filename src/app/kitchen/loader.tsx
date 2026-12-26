"use client";

import dynamic from "next/dynamic";

/** Browser only: the drawing lives in this browser or behind this browser's sign-in. */
export const WorkspaceLoader = dynamic(() => import("@/components/workspace/Workspace"), {
  ssr: false,
  loading: () => <main className="lights" style={{ display: "grid", placeItems: "center" }}><p role="status">Setting out the bench</p></main>,
});
