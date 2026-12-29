import { useState } from "react";
import type { Item, Job, Kitchen } from "@/engine/kitchen";
import { ALLERGENS, ALLERGEN_IDS, KINDS, type Kind } from "@/engine/names";
import { toolArt } from "@/lib/art";
import { download, fromFile } from "@/lib/file";
import { menuLines } from "@/lib/menu";
import { tellStep } from "@/lib/words";

export type Mode = "food" | "pair" | "wash";

const MODES: Record<Mode, string> = { food: "Food touches it", pair: "Two tools touch", wash: "Full wash" };
const KIND_NAMES: Record<Kind, string> = {
  tongs: "Tongs", knife: "Knife", spatula: "Spatula", spoon: "Spoon", board: "Board", pan: "Press", grill: "Grill", fryer: "Fryer oil",
  tray: "Tray", bowl: "Bowl", tub: "Tub", cloth: "Towel", hands: "Gloves", blender: "Blender", counter: "Worktop",
};
const NEVER_WASHED: Kind[] = ["fryer", "grill", "pan"];

const fresh = (taken: { id: string }[], base: string) => {
  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 18) || "x";
  for (let n = 1; ; n++) {
    const id = n === 1 && slug !== "food" ? slug : `${slug}-${n + 1}`;
    if (!taken.some((t) => t.id === id)) return id;
  }
};

type Props = {
  name: string;
  doc: Kitchen;
  job: Job | undefined;
  mode: Mode;
  first: string | null;
  /** The drawing this one started from, for kitchens kept in the browser. */
  reset: { to: Kitchen; say: string } | null;
  onDone: () => void;
  setMode: (m: Mode) => void;
  onJob: (id: string) => void;
  change: (next: (k: Kitchen) => Kitchen, remember?: boolean) => boolean;
};

export function Draw({ name, doc, job, mode, first, reset, setMode, onJob, onDone, change }: Props) {
  const [menu, setMenu] = useState("");
  const [fileSay, setFileSay] = useState("");
  const [toolId, setToolId] = useState<string | null>(null);
  const tool = doc.items.find((i) => i.id === toolId);
  const prep = doc.jobs.filter((j) => j.phase === "prep");
  const dishes = doc.jobs.filter((j) => j.phase === "dish");
  const bare = dishes.filter((d) => !d.steps.length);
  // The next dish in menu order after this one, and then round to the top.
  const at = job ? dishes.indexOf(job) : -1;
  const next = [...dishes.slice(at + 1), ...dishes.slice(0, Math.max(at, 0))].find((d) => bare.includes(d));

  const setJob = (patch: Partial<Job>, remember = true) =>
    change((k) => ({ ...k, jobs: k.jobs.map((j) => (j.id === job?.id ? { ...j, ...patch } : j)) }), remember);
  const setTool = (patch: Partial<Item>, remember = true) =>
    change((k) => ({
      items: k.items.map((i) => (i.id === toolId ? { ...i, ...patch } : i)),
      jobs: patch.washable === false ? k.jobs.map((j) => ({ ...j, steps: j.steps.filter((s) => s.do !== "wash" || s.a !== toolId) })) : k.jobs,
    }), remember);

  const addJobs = (lines: string[], phase: Job["phase"]) => {
    const jobs = [...doc.jobs];
    for (const line of lines) jobs.push({ id: fresh(jobs, line), name: line.slice(0, 40), phase, allergens: [], steps: [] });
    if (!lines.length || !change((k) => ({ ...k, jobs }))) return false;
    onJob(jobs[doc.jobs.length].id);
    return true;
  };
  const addTool = (kind: Kind) => {
    const id = fresh(doc.items, KIND_NAMES[kind]);
    const n = doc.items.length;
    const added = change((k) => ({
      ...k,
      items: [...k.items, { id, name: KIND_NAMES[kind], kind, washable: !NEVER_WASHED.includes(kind), x: 0.1 + ((n * 0.21) % 0.8), y: 0.2 + ((n * 0.37) % 0.7) }],
    }));
    if (added) setToolId(id);
  };
  const movePrep = (by: -1 | 1) => {
    const at = prep.indexOf(job!);
    const other = prep[at + by];
    if (!other) return;
    change((k) => ({ ...k, jobs: k.jobs.map((j) => (j.id === job!.id ? other : j.id === other.id ? job! : j)) }));
  };

  const jobs = (list: Job[]) => (
    <div className="row" style={{ gap: 8 }}>
      {list.map((j) => <button key={j.id} type="button" className="chip" aria-pressed={j.id === job?.id} onClick={() => onJob(j.id)}>{j.name}</button>)}
    </div>
  );

  return (
    <>
      {doc.jobs.length === 0 && <h1 style={{ fontSize: "2rem" }}>What is on your menu?</h1>}
      {doc.jobs.length > 0 && <div className="stack" style={{ gap: 8 }}>
        <h2 style={{ fontSize: "1.1rem" }}>Morning prep, in order</h2>
        <p className="fine">The day starts clean: everything washable got a full wash after closing. If one does not, untick its full wash under Edit a tool.</p>
        {jobs(prep)}
        <h2 style={{ fontSize: "1.1rem" }}>Dishes, called in any order</h2>
        {jobs(dishes)}
        {dishes.length > 0 && <p className="fine" role="status">{dishes.length - bare.length} of {dishes.length} dishes drawn</p>}
      </div>}

      {job && (
        <div className="item">
          <label className="field">
            {job.phase === "prep" ? "Prep job" : "Dish"}
            <input value={job.name} maxLength={40} onChange={(e) => e.target.value.trim() && setJob({ name: e.target.value }, false)} />
          </label>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="fine" style={{ marginBottom: 6 }}>In the recipe</legend>
            <div className="row" style={{ gap: 6 }}>
              {ALLERGEN_IDS.map((a) => {
                const on = job.allergens.includes(a);
                return (
                  <button key={a} type="button" className="chip" style={{ minHeight: 36, fontSize: "0.86rem" }} aria-pressed={on} onClick={() => setJob({ allergens: on ? job.allergens.filter((e) => e !== a) : [...job.allergens, a] })}>
                    {ALLERGENS[a]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <p className="fine">What happens, in order. Pick what to add, then tap tools on the bench.</p>
          <div className="row" style={{ gap: 6 }} role="group" aria-label="What to add">
            {(Object.keys(MODES) as Mode[]).map((m) => (
              <button key={m} type="button" className="chip" aria-pressed={mode === m} onClick={() => setMode(m)}>{MODES[m]}</button>
            ))}
          </div>
          {mode === "pair" && <p className="fine" role="status">{first ? `Now tap what the ${doc.items.find((i) => i.id === first)?.name.toLowerCase()} touches.` : "Tap the first tool."}</p>}
          <ol className="row" style={{ gap: 6 }} aria-label={`Steps of ${job.name}`}>
            {job.steps.length === 0 && <li className="fine">Nothing drawn yet.</li>}
            {job.steps.map((s, i) => (
              <li key={i} className="touch" data-wash={s.do === "wash"}>
                {tellStep(doc, s)}
                <button type="button" className="icon" aria-label={`Remove step ${i + 1}, ${tellStep(doc, s)}`} onClick={() => setJob({ steps: job.steps.filter((_, n) => n !== i) })}>×</button>
              </li>
            ))}
          </ol>
          <div className="row">
            {job.phase === "prep" && (
              <>
                <button type="button" className="btn quiet small" disabled={prep[0] === job} onClick={() => movePrep(-1)}>Earlier</button>
                <button type="button" className="btn quiet small" disabled={prep.at(-1) === job} onClick={() => movePrep(1)}>Later</button>
              </>
            )}
            {next && <button type="button" className="btn solid small" onClick={() => onJob(next.id)}>Next: {next.name}</button>}
            {!bare.length && doc.jobs.some((j) => j.allergens.length) && <button type="button" className="btn solid small" onClick={onDone}>See what can spread</button>}
            <button type="button" className="btn quiet small" onClick={() => change((k) => ({ ...k, jobs: k.jobs.filter((j) => j.id !== job.id) }))}>Delete {job.phase === "prep" ? "job" : "dish"}</button>
          </div>
        </div>
      )}

      <details className="item" open={!doc.jobs.length}>
        <summary><h3 style={{ display: "inline" }}>Add dishes or prep jobs</h3></summary>
        <label className="field">
          Paste your menu, one per line
          <textarea value={menu} onChange={(e) => setMenu(e.target.value)} placeholder={"Chips\nGrilled halloumi\nChicken satay"} />
        </label>
        <div className="row">
          {(["dish", "prep"] as const).map((phase) => (
            <button key={phase} type="button" className="btn small ink" disabled={!menu.trim()} onClick={() => {
              if (addJobs(menuLines(menu), phase)) setMenu("");
            }}>
              Add as {phase === "dish" ? "dishes" : "prep jobs"}
            </button>
          ))}
        </div>
      </details>

      <details className="item" open={!doc.items.length}>
        <summary><h3 style={{ display: "inline" }}>Add a tool</h3></summary>
        <div className="palette">
          {KINDS.map((k) => (
            <button key={k} type="button" onClick={() => addTool(k)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized */}
              <img src={toolArt(k)} alt="" loading="lazy" />
              {KIND_NAMES[k]}
            </button>
          ))}
        </div>
      </details>

      <details className="item" open={!!tool}>
        <summary><h3 style={{ display: "inline" }}>Edit a tool</h3></summary>
        <label className="field">
          Which tool
          <select value={toolId ?? ""} onChange={(e) => setToolId(e.target.value || null)}>
            <option value="">Pick a tool</option>
            {doc.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </label>
        {tool && (
          <>
            <label className="field">Name<input value={tool.name} maxLength={40} onChange={(e) => e.target.value.trim() && setTool({ name: e.target.value }, false)} /></label>
            <label className="toggle"><input type="checkbox" checked={tool.washable} onChange={(e) => setTool({ washable: e.target.checked })} />It can get a full wash during a shift</label>
            <label className="field">What a second one costs you, in dollars<input type="number" inputMode="numeric" min={0} max={99999} value={tool.price ?? ""} onChange={(e) => setTool({ price: e.target.value === "" ? undefined : Math.min(99999, Math.max(0, Math.round(Number(e.target.value)))) }, false)} /></label>
            <button type="button" className="btn quiet small" onClick={() => {
              setToolId(null);
              change((k) => ({
                items: k.items.filter((i) => i.id !== tool.id),
                jobs: k.jobs.map((j) => ({ ...j, steps: j.steps.filter((s) => s.a !== tool.id && !(s.do === "touch" && s.b === tool.id)) })),
              }));
            }}>Delete this tool and its steps</button>
          </>
        )}
      </details>

      <details className="item">
        <summary><h3 style={{ display: "inline" }}>Keep a copy</h3></summary>
        <p className="fine">Save the drawing as a file, or open one here. Undo brings the old drawing back.</p>
        <button type="button" className="btn quiet small" onClick={() => download(name, doc)}>Save as a file</button>
        <label className="field">
          Open a file
          <input type="file" accept="application/json,.json" onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            const next = file && file.size < 1_000_000 ? fromFile(await file.text()) : null;
            if (!file) return;
            setFileSay(next && change(() => next) ? "Opened." : "That file is not a Same Tongs drawing.");
          }} />
        </label>
        {fileSay && <p role="status" className="fine">{fileSay}</p>}
      </details>

      {reset && doc !== reset.to && <button type="button" className="btn quiet small" onClick={() => change(() => reset.to)}>{reset.say}</button>}
    </>
  );
}
