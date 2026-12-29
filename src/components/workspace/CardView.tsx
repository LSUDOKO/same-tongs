import { useEffect, useState, type FormEvent } from "react";
import type { Kitchen } from "@/engine/kitchen";
import { ALLERGENS, type Allergen } from "@/engine/names";
import { backend } from "@/lib/backend";
import { cardOf, sameCard, type CardResult, type PassCard as Card } from "@/lib/card";
import { PassCard } from "../PassCard";
import { qrImage } from "@/lib/qr";

type Props = {
  id: string | null;
  name: string;
  doc: Kitchen;
  present: Allergen[];
  allergen: Allergen | null;
  settled: boolean;
  onPick: (a: Allergen) => void;
};
type Row = { confirmed_by: string; confirmed_at: string; revision: number; result: CardResult };

export function CardView({ id, name, doc, present, allergen, settled, onPick }: Props) {
  const [row, setRow] = useState<Row | null>(null);
  const [revision, setRevision] = useState(0);
  const [token, setToken] = useState<string | null>(null);
  const [by, setBy] = useState("");
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const db = backend();
    if (!id || !db || !settled) return;
    let live = true;
    (async () => {
      const [cards, kitchen] = await Promise.all([
        db.from("cards").select("confirmed_by, confirmed_at, revision, result").eq("kitchen_id", id).order("confirmed_at", { ascending: false }).limit(1).maybeSingle(),
        db.from("kitchens").select("revision, share_token").eq("id", id).maybeSingle(),
      ]);
      if (!live) return;
      if (cards.data) setRow(cards.data as Row);
      if (kitchen.data) {
        setRevision(kitchen.data.revision);
        setToken(kitchen.data.share_token);
      }
    })();
    return () => { live = false; };
  }, [id, settled]);

  if (!allergen) return <><h1 style={{ fontSize: "2rem" }}>A card for the pass</h1><p>Tick an allergen on a dish in Draw. The card fills itself in.</p></>;

  const live = cardOf(doc);
  const card: Card | null = row && { ...row, stale: row.revision !== revision || !sameCard(row.result, live) };
  const link = token && `${location.origin}/pass#${token}`;

  const confirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) {
      setRow({ confirmed_by: by.trim(), confirmed_at: new Date().toISOString(), revision, result: live });
      return setSay("Confirmed on this screen only. To keep and share a card, copy this kitchen into an account under My kitchens.");
    }
    setBusy(true);
    const { data, error } = await backend()!.from("cards").insert({ kitchen_id: id, confirmed_by: by.trim() }).select("confirmed_by, confirmed_at, revision, result").single();
    setBusy(false);
    if (error) return setSay("That did not save. Check your connection and try again.");
    setRow(data as Row);
    setRevision((data as Row).revision);
    setSay(sameCard((data as Row).result, live)
      ? "Confirmed. The team sees this card now."
      : "The stored drawing is not the one on this screen. Reload the page, check it and confirm again.");
  };
  const share = async () => {
    setBusy(true);
    const { data, error } = await backend()!.rpc("share_kitchen", { kitchen: id, enabled: !token });
    setBusy(false);
    if (error) return setSay("That did not work. Check your connection and try again.");
    setToken((data as string | null) ?? null);
    setSay(token ? "The old link no longer works." : "Anyone with this link can see the card. They cannot see or change the drawing.");
  };

  return (
    <>
      <div className="scroller no-print" role="group" aria-label="Card for which allergen?">
        {present.map((a) => <button key={a} type="button" className="chip" aria-pressed={a === allergen} onClick={() => onPick(a)}>{ALLERGENS[a]}</button>)}
      </div>
      <PassCard kitchen={name} allergen={allergen} entry={live[allergen]!} card={card} qr={link ? qrImage(link) : undefined} />
      <form className="item no-print" onSubmit={confirm}>
        <label className="field">
          I checked this drawing against the kitchen today
          <input value={by} maxLength={40} required placeholder="Your first name" autoComplete="given-name" onChange={(e) => setBy(e.target.value)} />
        </label>
        <div className="row">
          <button className="btn solid small" disabled={busy || !by.trim() || !settled}>Confirm the card</button>
          <button type="button" className="btn quiet small" onClick={() => window.print()}>Print it</button>
          {id && <button type="button" className="btn quiet small" disabled={busy} onClick={share}>{token ? "Stop sharing" : "Share with the team"}</button>}
        </div>
        {link && (
          <label className="field">
            Team link
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
        )}
        {link && (
          <div className="row">
            <button type="button" className="btn quiet small" onClick={() => navigator.clipboard.writeText(link).then(() => setSay("Link copied."), () => setSay("Select the link above and copy it."))}>Copy the link</button>
            <a className="btn quiet small" href={link} target="_blank" rel="noreferrer">See what the team sees</a>
          </div>
        )}
        {say && <p role="status" className="fine">{say}</p>}
      </form>
    </>
  );
}
