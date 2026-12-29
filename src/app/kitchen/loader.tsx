"use client";

import { useSyncExternalStore } from "react";
import { Brand } from "@/components/Logo";
import Workspace from "@/components/workspace/Workspace";

/** Browser only: the drawing lives in this browser or behind this browser's sign-in. Until then the empty room is on screen. */
export function WorkspaceLoader() {
  const here = useSyncExternalStore(() => () => {}, () => true, () => false);
  return here ? <Workspace /> : <Room />;
}

/** The kitchen before the drawing is in it. The parts have the same sizes, so nothing jumps when the tools arrive. */
export function Room() {
  return (
    <div className="lights">
      <header className="bar glass"><Brand /><p className="fine" role="status">Setting out the bench</p></header>
      <main className="workspace">
        <div className="stage" aria-hidden="true">
          <div className="scroller"><span className="chip" style={{ visibility: "hidden" }}>Peanuts</span></div>
          <div className="bench">
            <div className="bench-room"><div className="bench-wall" /><div className="bench-world"><div className="bench-top" /></div></div>
            <div className="pass"><span className="plate" style={{ visibility: "hidden" }}><span className="sprite" /><b>A dish</b></span></div>
          </div>
          <p className="fine">Pick an allergen to turn the lights off.</p>
        </div>
        <div className="stack">
          <div className="tabs glass" aria-hidden="true"><span className="chip" style={{ visibility: "hidden" }}>Spread</span></div>
          <section className="panel glass stack"><h1 style={{ fontSize: "2rem" }}>Which allergen is at the table?</h1></section>
        </div>
      </main>
    </div>
  );
}
