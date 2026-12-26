import { useMemo } from "react";
import { apply, rank } from "@/engine/changes";
import { ALLERGENS, type Allergen, type Kitchen } from "@/engine/kitchen";
import { contains, reachedDishes, spread } from "@/engine/spread";
import { listed, names, tellChange } from "@/lib/words";
import { PickAllergen } from "./SpreadView";

type Props = {
  doc: Kitchen;
  allergen: Allergen | null;
  present: Allergen[];
  onPick: (a: Allergen) => void;
  onKeep: (next: (k: Kitchen) => Kitchen) => void;
};

export function Fix({ doc, allergen, present, onPick, onKeep }: Props) {
  const ranked = useMemo(() => (allergen ? rank(doc, allergen) : []), [doc, allergen]);
  if (!allergen) return <PickAllergen present={present} onPick={onPick}>Which allergen do you want to stop?</PickAllergen>;

  const reached = reachedDishes(doc, spread(doc, contains(doc, allergen)));
  const { job } = names(doc);

  if (!reached.length)
    return (
      <>
        <h1 style={{ fontSize: "2rem" }}>No routes left for {ALLERGENS[allergen].toLowerCase()}</h1>
        <p>Nothing you drew carries it to another dish. Now test the drawing: dust a dish with UV powder and look under a blacklight.</p>
      </>
    );

  return (
    <>
      <h1 style={{ fontSize: "1.7rem" }}>
        {ranked.length ? `${reached.length} ${reached.length === 1 ? "dish" : "dishes"} to free. Start here.` : "None of the changes we tried frees a dish"}
      </h1>
      {ranked.length ? (
        <p className="fine">We tried second tools, full washes after a job and swapped morning jobs, one at a time. A change that opens a new route is left out.</p>
      ) : (
        <p>Every route here has another one behind it. Remove one route in Draw, or add a full wash, then look again.</p>
      )}
      <ol className="list">
        {ranked.slice(0, 6).map((o, i) => {
          const say = tellChange(doc, o.change, allergen);
          return (
            <li key={say.title} className="item" data-on={i === 0}>
              <div className="row spread-apart" style={{ flexWrap: "nowrap", alignItems: "start" }}>
                <h3>{say.title}</h3>
                <span className="ticket" style={{ whiteSpace: "nowrap" }}>{say.cost}</span>
              </div>
              <p className="fine">{say.how}</p>
              <p><b>Frees {o.freed.length} of {reached.length}:</b> {listed(o.freed.map(job))}.</p>
              <button type="button" className={`btn small ${i === 0 ? "solid" : "quiet"}`} style={{ justifySelf: "start" }} onClick={() => onKeep((k) => apply(k, o.change, allergen))}>
                Make this change
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
