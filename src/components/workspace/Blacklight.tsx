import { useEffect, useMemo, useState } from "react";
import { missingContacts, readCheck, type Marks } from "@/engine/blacklight";
import type { Kitchen } from "@/engine/kitchen";
import { FOOD } from "@/engine/names";
import { backend } from "@/lib/backend";
import { listed, names } from "@/lib/words";

type Props = {
  id: string | null;
  doc: Kitchen;
  dusted: string;
  marks: Marks;
  read: ReturnType<typeof readCheck>;
  setDusted: (id: string) => void;
  setMarks: (m: Marks) => void;
  onAdd: (next: (k: Kitchen) => Kitchen) => void;
};
type Check = { id: string; dusted: string; marks: Marks; created_at: string };

export function Blacklight({ id, doc, dusted, marks, read, setDusted, setMarks, onAdd }: Props) {
  const { item, job } = names(doc);
  const missing = useMemo(() => missingContacts(doc, dusted, marks, 4), [doc, dusted, marks]);
  const [checks, setChecks] = useState<Check[]>([]);
  const [say, setSay] = useState("");
  const looked = Object.keys(marks).length;

  useEffect(() => {
    if (!id) return;
    let live = true;
    backend()?.from("checks").select("id, dusted, marks, created_at").eq("kitchen_id", id).order("created_at", { ascending: false }).limit(10)
      .then(({ data }) => { if (live && data) setChecks(data as Check[]); });
    return () => { live = false; };
  }, [id]);

  const keep = async () => {
    const { data, error } = await backend()!.from("checks").insert({ kitchen_id: id, dusted, marks }).select("id, dusted, marks, created_at").single();
    if (error) return setSay("That did not save. Check your connection and try again.");
    setChecks([data as Check, ...checks]);
    setSay("Check saved.");
  };

  if (!doc.jobs.length || !doc.items.length) return <><h1 style={{ fontSize: "2rem" }}>Draw a dish first</h1><p>A blacklight check compares your drawing with your real kitchen.</p></>;

  return (
    <>
      <h1 style={{ fontSize: "1.8rem" }}>Check the drawing with a blacklight</h1>
      <ol className="steps">
        <li>
          <label className="field">
            Dust this dish with washable UV powder
            <select value={dusted} onChange={(e) => { setDusted(e.target.value); setMarks({}); }}>
              {doc.jobs.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
            </select>
          </label>
          <p className="fine">Use a practice plate that nobody will eat.</p>
        </li>
        <li>Cook a normal round. Then turn the lights off.</li>
        <li>Mark every tool on the bench: tap once if it glows, twice if it stays dark.</li>
      </ol>

      {looked > 0 && (
        <div className="list" aria-live="polite">
          {read.surprises.length > 0 && (
            <div className="notice">
              <b>{listed(read.surprises.map(item))} glowed, and nothing you drew explains it.</b> A touch is missing from the drawing.
            </div>
          )}
          {missing.map((m) => {
            const what = m.a === FOOD ? "the food" : item(m.a).toLowerCase();
            const other = m.b === FOOD ? "the food" : item(m.b).toLowerCase();
            return (
              <div key={`${m.job}/${m.a}/${m.b}`} className="item">
                <p>Does the {what} touch {m.b === FOOD ? other : `the ${other}`} during <b>{job(m.job).toLowerCase()}</b>?</p>
                <button type="button" className="btn small solid" style={{ justifySelf: "start" }} onClick={() => onAdd((k) => ({ ...k, jobs: k.jobs.map((j) => (j.id === m.job ? { ...j, steps: [{ do: "touch", a: m.a, b: m.b }, ...j.steps, { do: "touch", a: m.a, b: m.b }] } : j)) }))}>Yes, add it</button>
              </div>
            );
          })}
          {missing.length > 0 && <p className="fine">A touch is added at the start and at the end of the job, because its place is not known yet. Remove the wrong one in Draw.</p>}
          {read.confirmed.length > 0 && <p><b>Glowed, as drawn:</b> {listed(read.confirmed.map(item))}.</p>}
          {read.darkButRouted.length > 0 && <p><b>Stayed dark:</b> {listed(read.darkButRouted.map(item))}. The route stays. Powder can miss a spot, so dark proves nothing.</p>}
          {read.unchecked.length > 0 && <p className="fine">Not looked at yet: {listed(read.unchecked.map(item))}.</p>}
          <div className="row">
            {id && <button type="button" className="btn small ink" onClick={keep}>Save this check</button>}
            <button type="button" className="btn small quiet" onClick={() => setMarks({})}>Clear marks</button>
          </div>
          {say && <p role="status" className="fine">{say}</p>}
        </div>
      )}

      {checks.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <h2 style={{ fontSize: "1.1rem" }}>Earlier checks</h2>
          {checks.map((c) => (
            <button key={c.id} type="button" className="item" style={{ border: 0, textAlign: "left" }} onClick={() => { setDusted(c.dusted); setMarks(c.marks); }}>
              <span>{new Date(c.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>
              <span className="fine">{job(c.dusted)}: {Object.values(c.marks).filter((m) => m === "glow").length} glowed, {Object.values(c.marks).filter((m) => m === "dark").length} dark</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
