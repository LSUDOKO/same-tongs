import { ALLERGENS, type Allergen } from "@/engine/kitchen";
import type { Entry, PassCard as Card } from "@/lib/card";
import { HOLDS, LIMITS, NO_ROUTE, ROUTE } from "@/lib/words";

export const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

export function PassCard({ kitchen, allergen, entry, card, qr }: { kitchen: string; allergen: Allergen; entry: Entry; card: Card | null; qr?: string }) {
  const block = (title: string, list: string[], empty: string, note?: string) => (
    <section>
      <h3>{title}</h3>
      <p className="names">{list.length ? list.join(", ") : empty}</p>
      {note && <p className="fine">{note}</p>}
    </section>
  );
  return (
    <article className="card stack" style={{ gap: 0 }}>
      <div className="row spread-apart" style={{ flexWrap: "nowrap", alignItems: "start", marginBottom: 14 }}>
        <div>
          <p className="ticket">{kitchen}</p>
          <h2>{ALLERGENS[allergen]}</h2>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URI drawn in the browser */}
        {qr && <img src={qr} alt="QR code for the live card" width={84} height={84} />}
      </div>
      {card?.stale && <p className="stale" role="alert">Out of date. The kitchen changed after this card was confirmed.</p>}
      {block(HOLDS, entry.holds, "None of the dishes drawn")}
      {block(ROUTE, entry.route, "None found", entry.route.length ? "It can reach these through shared tools. Ask the kitchen first." : undefined)}
      {block(NO_ROUTE, entry.none, "None", "Still tell the kitchen about the allergy.")}
      {block("Fully wash first", entry.wash, "Nothing drawn", entry.never.length ? `Never fully washed in a shift: ${entry.never.join(", ")}.` : undefined)}
      <section className="ticket">
        <p>{card ? `Drawing confirmed by ${card.confirmed_by}, ${when(card.confirmed_at)}` : "Not confirmed by anyone yet"}</p>
        <p className="fine" style={{ marginTop: 6 }}>{LIMITS}</p>
      </section>
    </article>
  );
}
