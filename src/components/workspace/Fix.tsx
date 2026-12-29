import { useMemo } from "react";
import { apply, rank, rankPairs, type Change } from "@/engine/changes";
import type { Kitchen } from "@/engine/kitchen";
import { ALLERGENS, type Allergen } from "@/engine/names";
import { contains, reachedDishes, spread } from "@/engine/spread";
import { listed, names, tellPlan } from "@/lib/words";
import { PickAllergen } from "./SpreadView";

type Props = {
  doc: Kitchen;
  allergen: Allergen | null;
  present: Allergen[];
  onPick: (a: Allergen) => void;
  onKeep: (next: (k: Kitchen) => Kitchen) => void;
};

type Plan = { changes: Change[]; freed: string[] };

export function Fix({ doc, allergen, present, onPick, onKeep }: Props) {
  const plans = useMemo((): Plan[] => {
    if (!allergen) return [];
    const one = rank(doc, allergen).map((o) => ({ changes: [o.change], freed: o.freed }));
    return one.length ? one : rankPairs(doc, allergen);
  }, [doc, allergen]);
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

  const pairs = plans[0]?.changes.length === 2;
  return (
    <>
      <h1 style={{ fontSize: "1.7rem" }}>
        {plans.length ? `${reached.length} ${reached.length === 1 ? "dish" : "dishes"} to free. ${pairs ? "This takes two changes." : "Start here."}` : "None of the changes we tried frees a dish"}
      </h1>
      {!plans.length ? (
        <p>We tried them one at a time and in pairs. Every route here has another one behind it. Remove one route in Draw, or add a full wash, then look again.</p>
      ) : pairs ? (
        <p className="fine">No single change frees another dish without opening a new route. So we looked for two changes that work together. A pair that opens a new route is left out too.</p>
      ) : (
        <p className="fine">We tried second tools, full washes after a job and swapped morning jobs, one at a time. A change that opens a new route is left out.</p>
      )}
      <ol className="list">
        {plans.slice(0, 6).map((p, i) => {
          const say = tellPlan(doc, p.changes, allergen);
          return (
            <li key={say.parts.map((e) => e.title).join()} className="item" data-on={i === 0}>
              {say.parts.map((part, n) => (
                <div key={part.title} className="stack" style={{ gap: 6 }}>
                  <div className="row spread-apart" style={{ flexWrap: "nowrap", alignItems: "start" }}>
                    <h3>{part.title}</h3>
                    <span className="ticket" style={{ whiteSpace: "nowrap" }}>{part.cost}</span>
                  </div>
                  <p className="fine">{part.how}</p>
                  {n === 0 && pairs && <b>and</b>}
                </div>
              ))}
              <p><b>{pairs ? "Together they free" : "Frees"} {p.freed.length} of {reached.length}:</b> {listed(p.freed.map(job))}.{say.total && ` ${say.total}.`}</p>
              <button type="button" className={`btn small ${i === 0 ? "solid" : "quiet"}`} style={{ justifySelf: "start" }} onClick={() => onKeep((k) => p.changes.reduce((now, c) => apply(now, c, allergen), k))}>
                {pairs ? "Make both changes" : "Make this change"}
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
