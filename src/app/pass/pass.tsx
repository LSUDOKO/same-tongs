"use client";

import { useEffect, useState } from "react";
import { Brand } from "@/components/Logo";
import { PassCard } from "@/components/PassCard";
import { ALLERGENS, ALLERGEN_IDS, type Allergen } from "@/engine/kitchen";
import { backend } from "@/lib/backend";
import type { PassCard as Card } from "@/lib/card";

type Shared = { kitchen: string; card: Card | null };
type State = { at: "loading" } | { at: "gone" } | { at: "unreachable" } | { at: "ready"; shared: Shared; unsure?: boolean };

/**
 * What a server sees on a phone. The key is after the # in the link, so it is never sent to
 * the web host or written to its logs; it goes only to the database call below.
 */
export function Pass() {
  const [state, setState] = useState<State>({ at: "loading" });
  const [allergen, setAllergen] = useState<Allergen | null>(null);

  useEffect(() => {
    let live = true;
    const load = async () => {
      const token = location.hash.slice(1);
      const answer = token && (await backend()?.rpc("shared_card", { token }));
      if (!live) return;
      if (!token) setState({ at: "gone" });
      else if (!answer || answer.error) setState((s) => (s.at === "ready" ? { ...s, unsure: true } : { at: "unreachable" }));
      else setState(answer.data ? { at: "ready", shared: answer.data as Shared } : { at: "gone" });
    };
    void load();
    // A tablet can stay open on the pass all day, so it looks again every minute.
    const timer = setInterval(() => again(), 60_000);
    const again = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", again);
    window.addEventListener("hashchange", load);
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", again);
      window.removeEventListener("hashchange", load);
    };
  }, []);

  const shared = state.at === "ready" ? state.shared : null;
  const present = ALLERGEN_IDS.filter((a) => shared?.card?.result[a]);
  const absent = ALLERGEN_IDS.filter((a) => !shared?.card?.result[a]);

  return (
    <div className="lights">
      <header className="bar glass no-print"><Brand /></header>
      <main className="stack" style={{ width: "min(100% - 24px, 560px)", margin: "20px auto 60px", gap: 18 }}>
        {state.at === "loading" && <p role="status">Fetching the card. The first look of the day can take a few seconds.</p>}
        {state.at === "gone" && <><h1 style={{ fontSize: "2rem" }}>This card is not shared any more</h1><p>Ask the kitchen for a new link. Until then, ask them about every allergy.</p></>}
        {state.at === "unreachable" && <><h1 style={{ fontSize: "2rem" }}>We cannot reach the card</h1><p>Ask the kitchen directly. Do not guess.</p></>}
        {shared && !shared.card && <><h1 style={{ fontSize: "2rem" }}>{shared.kitchen}</h1><p>Nobody has confirmed a card yet. Ask the kitchen directly.</p></>}
        {state.at === "ready" && state.unsure && <p className="stale" role="alert">We could not check for changes. Ask the kitchen before you rely on this card.</p>}
        {shared?.card && (
          <>
            <h1 className="no-print" style={{ fontSize: "clamp(1.8rem, 7vw, 2.6rem)" }}>What is the guest allergic to?</h1>
            <div className="row no-print" role="group" aria-label="Allergens" style={{ gap: 8 }}>
              {present.map((a) => <button key={a} type="button" className="chip" style={{ minHeight: 48 }} aria-pressed={a === allergen} onClick={() => setAllergen(a)}>{ALLERGENS[a]}</button>)}
            </div>
            {allergen && shared.card.result[allergen]
              ? <PassCard kitchen={shared.kitchen} allergen={allergen} entry={shared.card.result[allergen]} card={shared.card} />
              : shared.card.stale && <p className="stale" role="alert">Out of date. The kitchen changed after this card was confirmed.</p>}
            {absent.length > 0 && <p className="fine">Not in any recipe this kitchen drew: {absent.map((a) => ALLERGENS[a].toLowerCase()).join(", ")}. Ask the kitchen.</p>}
          </>
        )}
      </main>
    </div>
  );
}
