"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { readCheck, type Marks } from "@/engine/blacklight";
import type { Item, Kitchen, Step } from "@/engine/kitchen";
import { ALLERGENS, ALLERGEN_IDS, FOOD, type Allergen } from "@/engine/names";
import { isStart } from "@/engine/starts";
import { contains, reachedDishes, route, spread } from "@/engine/spread";
import { baseOf, useKitchen, type Local, type Save } from "@/lib/use-kitchen";
import { Bench, type Answer } from "../Bench";
import { Brand } from "../Logo";
import { Blacklight } from "./Blacklight";
import { CardView } from "./CardView";
import { Draw, type Mode } from "./Draw";
import { Fix } from "./Fix";
import { SpreadView } from "./SpreadView";

const TABS = { spread: "Spread", fix: "Fix", draw: "Draw", check: "Blacklight", card: "Card" } as const;
type Tab = keyof typeof TABS;

const SAVED: Record<Save, string> = {
  browser: "Kept in this browser",
  saving: "Saving",
  saved: "Saved",
  conflict: "Changed in another tab. Save yours as a file in Draw, then reload.",
  offline: "Not saved yet. Trying again.",
};

export default function Workspace() {
  const params = useSearchParams();
  const id = params.get("id");
  const start = params.get("start");
  const which = isStart(start) ? start : "sample";
  return <Open key={id ?? which} id={id} which={which} />;
}

function Open({ id, which }: { id: string | null; which: Local }) {
  const { loaded, save, refused, change, undo, rename } = useKitchen(id, which);
  if (loaded.state !== "ready") return <Waiting state={loaded.state} />;
  return <Room {...{ which, save, refused, change, undo, rename }} id={loaded.id} name={loaded.name} doc={loaded.doc} canUndo={loaded.past.length > 0} />;
}

function Waiting({ state }: { state: "loading" | "missing" | "unreachable" }) {
  const say = {
    loading: ["Fetching your kitchen", "This can take a few seconds."],
    missing: ["No kitchen here", "It may belong to another account, or it was deleted."],
    unreachable: ["We cannot reach your kitchen right now", "Your drawing is stored. The sample cafe still works."],
  }[state];
  return (
    <main className="lights" style={{ display: "grid", placeItems: "center", padding: 24 }}>
      <div className="stack" style={{ maxWidth: 460 }} role="status">
        <h1 style={{ fontSize: "2.4rem" }}>{say[0]}</h1>
        <p>{say[1]}</p>
        {state !== "loading" && (
          <div className="row">
            <Link className="btn ink" href="/mine">My kitchens</Link>
            <a className="btn quiet" href="/kitchen">Open the sample cafe</a>
          </div>
        )}
      </div>
    </main>
  );
}

type Room = {
  id: string | null;
  which: Local;
  name: string;
  doc: Kitchen;
  save: Save;
  refused: boolean;
  canUndo: boolean;
  change: (next: (k: Kitchen) => Kitchen, remember?: boolean) => boolean;
  undo: () => void;
  rename: (name: string) => void;
};

function Room({ id, which, name, doc, save, refused, canUndo, change, undo, rename }: Room) {
  const base = baseOf(which).doc;
  const own = id !== null || which !== "sample";
  const present = ALLERGEN_IDS.filter((a) => contains(doc, a).length > 0);
  const [tab, setTab] = useState<Tab>(doc.jobs.length ? "spread" : "draw");
  const [wanted, setAllergen] = useState<Allergen | null>(null);
  const [dish, setDish] = useState<string | null>(null);
  const [job, setJob] = useState<string | null>(doc.jobs[0]?.id ?? null);
  const [mode, setMode] = useState<Mode>("food");
  const [firstTool, setFirst] = useState<string | null>(null);
  const [wantedDust, setDusted] = useState<string | null>(null);
  const [allMarks, setMarks] = useState<Marks>({});

  // Something can be deleted while it is selected, so every selection is checked against the drawing.
  const allergen = wanted && present.includes(wanted) ? wanted : null;
  const first = doc.items.some((i) => i.id === firstTool) ? firstTool : null;
  const jobOn = doc.jobs.find((j) => j.id === job) ?? doc.jobs[0];
  const dusted = doc.jobs.find((j) => j.id === wantedDust)?.id ?? doc.jobs.find((j) => j.phase === "dish")?.id ?? "";
  // Marks belong to the dish that was dusted. Without that dish they mean nothing.
  const marks = useMemo(() => (wantedDust && wantedDust !== dusted ? {} : allMarks), [allMarks, wantedDust, dusted]);

  const s = useMemo(() => (allergen ? spread(doc, contains(doc, allergen)) : null), [doc, allergen]);
  const answers = useMemo(() => {
    if (!s) return undefined;
    return new Map(doc.jobs.map((j): [string, Answer] => [j.id, s.sources.has(j.id) ? "holds" : s.food.has(j.id) ? "route" : "none"]));
  }, [doc, s]);

  const count = s ? reachedDishes(doc, s).length : 0;
  const end = s && dish ? s.food.get(dish) : undefined;
  const line = useMemo(() => {
    if (!end || (tab !== "spread" && tab !== "fix")) return [];
    const dishes = new Set(doc.jobs.filter((j) => j.phase === "dish").map((j) => j.id));
    const stops = route(end).flatMap((h) => (h.on === FOOD ? (dishes.has(h.job) ? [h.job] : []) : [h.on]));
    return stops.filter((e, i) => e !== stops[i - 1]);
  }, [end, doc, tab]);

  const dark = tab === "check" || (allergen !== null && tab !== "draw" && tab !== "card");
  const addStep = (step: Step) => {
    if (jobOn) change((k) => ({ ...k, jobs: k.jobs.map((j) => (j.id === jobOn.id ? { ...j, steps: [...j.steps, step] } : j)) }));
  };

  const onTool = (tool: string) => {
    if (tab === "check") {
      const next = { ...marks };
      if (!marks[tool]) next[tool] = "glow";
      else if (marks[tool] === "glow") next[tool] = "dark";
      else delete next[tool];
      setDusted(dusted);
      setMarks(next);
    } else if (tab === "draw" && jobOn) {
      if (mode === "food") addStep({ do: "touch", a: tool, b: FOOD });
      else if (mode === "wash") {
        if (doc.items.find((i) => i.id === tool)?.washable) addStep({ do: "wash", a: tool });
      } else if (first && first !== tool) {
        addStep({ do: "touch", a: first, b: tool });
        setFirst(null);
      } else setFirst(first === tool ? null : tool);
    }
  };

  const toolLabel = (i: Item) => {
    if (tab === "check") return `${i.name}: ${marks[i.id] ?? "not looked at"}. Press to change.`;
    if (tab === "draw") return mode === "wash" ? `Add a full wash of ${i.name}` : `Add a touch with ${i.name}`;
    return s?.tools.has(i.id) ? `${i.name}, reached` : i.name;
  };

  // A press can remove the button that was pressed. Then focus moves to the new heading, not to nowhere.
  const settled = useRef(false);
  useEffect(() => {
    const title = document.querySelector<HTMLElement>("#view h1");
    if (settled.current && title && document.activeElement === document.body) {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    settled.current = true;
  }, [allergen, dish, doc, tab]);

  // The browser keeps its own undo while somebody is typing.
  useEffect(() => {
    const press = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== "z" || !(e.ctrlKey || e.metaKey) || e.shiftKey || (e.target as Element).closest("input, textarea, select")) return;
      e.preventDefault();
      if (canUndo) undo();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [canUndo, undo]);

  const inJob = tab === "draw" && jobOn ? [...new Set(jobOn.steps.flatMap((e) => (e.do === "wash" ? [e.a] : [e.a, e.b])))] : [];

  return (
    <div className="lights" data-lights={dark ? "off" : "on"}>
      <a className="skip" href="#panel">Skip to the controls</a>
      <header
        className="bar glass no-print"
        onClickCapture={(e) => {
          const leaving = (e.target as Element).closest("a") && (save === "offline" || save === "conflict");
          if (leaving && !confirm("Your last changes are not stored. Leave without them?")) e.preventDefault();
        }}
      >
        <Brand />
        <input className="inline-input hide-small" style={{ maxWidth: 260, minHeight: 42, borderRadius: 99, textAlign: "center" }} aria-label="Kitchen name" value={name} maxLength={60} disabled={!own} onChange={(e) => rename(e.target.value || "My kitchen")} />
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <span className={save === "offline" || save === "conflict" ? "fine" : "fine hide-small"} role="status">{SAVED[save]}</span>
          {!id && doc !== base && <button type="button" className="btn quiet small hide-small" onClick={() => change(() => base)}>Start again</button>}
          <button type="button" className="btn quiet small" onClick={undo} disabled={!canUndo}>Undo</button>
          <Link className="btn ink small" href={own ? "/mine" : "/start"}>{id ? "My kitchens" : own ? "Save it" : "Draw yours"}</Link>
        </div>
      </header>

      <main className="workspace">
        <div className="stage no-print">
          <div className="scroller" role="group" aria-label="Which allergen?">
            {present.length === 0 && <p className="fine" style={{ padding: 10 }}>Tick an allergen on a dish and it will show up here.</p>}
            {present.map((a) => (
              <button
                key={a} type="button" className="chip" aria-pressed={allergen === a}
                onClick={() => {
                  setAllergen(allergen === a ? null : a);
                  setDish(null);
                  if (tab === "draw") setTab("spread");
                }}
              >
                {ALLERGENS[a]}
              </button>
            ))}
          </div>
          <Bench
            kitchen={doc}
            lit={tab === "check" ? [] : dark && s ? [...s.tools.keys()] : []}
            answers={dark && tab !== "check" ? answers : undefined}
            line={line}
            picked={tab === "draw" ? [...inJob, ...(first ? [first] : []), jobOn?.id ?? ""] : tab === "check" ? [dusted] : dish ? [dish] : []}
            marks={tab === "check" ? marks : undefined}
            toolLabel={toolLabel}
            onTool={onTool}
            onMove={tab === "draw" ? (tool, x, y) => change((k) => ({ ...k, items: k.items.map((i) => (i.id === tool ? { ...i, x, y } : i)) }), false) : undefined}
            onDish={(d) => {
              if (tab === "draw") setJob(d);
              else if (tab === "check") {
                setDusted(d);
                if (d !== dusted) setMarks({});
              }
              else setDish(d === dish ? null : d);
            }}
          />
          <p className="fine" role="status">
            {tab === "draw"
              ? "Drag tools to where they live, or use the arrow keys. Tap one to add it to the job you are drawing."
              : tab === "check"
                ? "Tap a tool once if it glows, twice if it stays dark."
                : allergen
                  ? `${dark ? "Lights off. " : ""}${ALLERGENS[allergen]} can reach ${count} ${count === 1 ? "dish" : "dishes"} without being in the recipe. Tap a dish to see its route.`
                  : "Pick an allergen to turn the lights off."}
          </p>
        </div>

        <div className="stack" id="panel" tabIndex={-1}>
          {refused && <p className="notice no-print" role="alert">That was not added. One job holds up to 24 steps, and one kitchen up to 60 tools and 80 dishes and jobs.</p>}
          {!id && own && doc === base && base.jobs.length > 0 && tab !== "draw" && (
            <div className="item row spread-apart no-print" style={{ display: "flex" }}>
              <p>This {name.toLowerCase()} is made up. Change it until it is yours.</p>
              <button type="button" className="btn ink small" onClick={() => setTab("draw")}>Make it mine</button>
            </div>
          )}
          <div className="tabs glass no-print" role="tablist" aria-label="Views">
            {(Object.keys(TABS) as Tab[]).map((t) => (
              <button
                key={t} type="button" role="tab" id={`tab-${t}`} aria-controls="view" aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} className="chip"
                onClick={() => setTab(t)}
                onKeyDown={(e) => {
                  const all = Object.keys(TABS) as Tab[];
                  const to = { ArrowRight: all[(all.indexOf(t) + 1) % all.length], ArrowLeft: all.at(all.indexOf(t) - 1)!, Home: all[0], End: all.at(-1)! }[e.key];
                  if (!to) return;
                  e.preventDefault();
                  setTab(to);
                  document.getElementById(`tab-${to}`)?.focus();
                }}
              >
                {TABS[t]}
              </button>
            ))}
          </div>
          <section className="panel glass stack" id="view" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "spread" && <SpreadView {...{ doc, allergen, dish, answers }} s={s} onPick={setAllergen} onDish={setDish} present={present} onFix={() => setTab("fix")} />}
            {tab === "fix" && <Fix {...{ doc, allergen, present }} onPick={setAllergen} onKeep={change} />}
            {tab === "draw" && <Draw {...{ name, doc, mode, setMode, change, first }} job={jobOn} onJob={setJob} onDone={() => setTab("spread")} reset={id ? null : { to: base, say: which === "sample" ? "Put the sample back as it was" : "Start this kitchen again" }} />}
            {tab === "check" && <Blacklight {...{ id, doc, dusted, marks, setMarks }} setDusted={setDusted} read={readCheck(doc, dusted, marks)} onAdd={change} />}
            {tab === "card" && <CardView {...{ id, name, doc, present }} allergen={allergen ?? present[0] ?? null} onPick={setAllergen} settled={save === "saved" || save === "browser"} />}
          </section>
        </div>
      </main>
    </div>
  );
}
