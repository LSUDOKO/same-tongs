import type { Kitchen } from "@/engine/kitchen";
import { ALLERGENS, type Allergen } from "@/engine/names";
import { reachedDishes, type Spread } from "@/engine/spread";
import { HOLDS, LIMITS, NO_ROUTE, ROUTE, tellRoute } from "@/lib/words";
import type { Answer } from "../Bench";

type Props = {
  doc: Kitchen;
  allergen: Allergen | null;
  present: Allergen[];
  dish: string | null;
  s: Spread | null;
  answers?: Map<string, Answer>;
  onPick: (a: Allergen) => void;
  onDish: (id: string) => void;
  onFix: () => void;
};

export function PickAllergen({ present, onPick, children }: { present: Allergen[]; onPick: (a: Allergen) => void; children: React.ReactNode }) {
  return (
    <>
      <h1 style={{ fontSize: "2rem" }}>{children}</h1>
      {present.length ? (
        <div className="row">
          {present.map((a) => <button key={a} type="button" className="chip" onClick={() => onPick(a)}>{ALLERGENS[a]}</button>)}
        </div>
      ) : (
        <p>Open Draw and tick the allergens each dish has in it. They will show up here.</p>
      )}
    </>
  );
}

export function SpreadView({ doc, allergen, present, dish, s, answers, onPick, onDish, onFix }: Props) {
  if (!allergen || !s) return <PickAllergen present={present} onPick={onPick}>Which allergen is at the table?</PickAllergen>;

  const reached = reachedDishes(doc, s);
  const picked = doc.jobs.find((j) => j.id === dish);
  const end = dish ? s.food.get(dish) : undefined;
  const dishes = doc.jobs.filter((j) => j.phase === "dish");
  const group = (a: Answer) => dishes.filter((d) => answers?.get(d.id) === a);

  if (picked)
    return (
      <>
        <button type="button" className="btn quiet small" style={{ justifySelf: "start" }} onClick={() => onDish("")}>All dishes</button>
        <h1 style={{ fontSize: "2rem" }}>{picked.name}</h1>
        {!end && <><p className="notice">{NO_ROUTE}.</p><p className="fine">{LIMITS}</p></>}
        {end && s.sources.has(picked.id) && <p className="notice">{ALLERGENS[allergen]}: it is in the recipe.</p>}
        {end && !s.sources.has(picked.id) && (
          <>
            <p>{ALLERGENS[allergen]} can get here. This is the shortest route:</p>
            <ol className="steps">{tellRoute(doc, end, allergen).map((line) => <li key={line}>{line}</li>)}</ol>
            <button type="button" className="btn solid" onClick={onFix}>Find the change that stops it</button>
          </>
        )}
      </>
    );

  return (
    <>
      <div className="row" style={{ alignItems: "end", flexWrap: "nowrap", gap: 16 }}>
        <span className="big">{reached.length}</span>
        <h1 style={{ fontSize: "1.35rem", letterSpacing: "-0.02em" }}>
          {reached.length === 1 ? "dish can pick up" : "dishes can pick up"} {ALLERGENS[allergen].toLowerCase()} without having {allergen === "sulphite" || allergen === "peanut" || allergen === "nuts" ? "them" : "it"} in the recipe
        </h1>
      </div>
      {(["route", "holds", "none"] as const).map((a) => {
        const list = group(a);
        if (!list.length) return null;
        return (
          <div key={a} className="stack" style={{ gap: 8 }}>
            <h2 style={{ fontSize: "1rem", letterSpacing: 0 }}>{a === "route" ? ROUTE : a === "holds" ? HOLDS : NO_ROUTE}</h2>
            <div className="row" style={{ gap: 8 }}>
              {list.map((d) => <button key={d.id} type="button" className="chip" onClick={() => onDish(d.id)}>{d.name}</button>)}
            </div>
          </div>
        );
      })}
      {reached.length > 0 && <button type="button" className="btn solid" onClick={onFix}>Find the one change that frees the most</button>}
      <p className="fine">{LIMITS}</p>
    </>
  );
}
