import { apply, type Change } from "@/engine/changes";
import type { Kitchen, Step } from "@/engine/kitchen";
import { ALLERGENS, FOOD, type Allergen } from "@/engine/names";
import { route, type Hit } from "@/engine/spread";

export const NO_ROUTE = "No route found in what you drew";
export const ROUTE = "Route found";
export const HOLDS = "In the recipe";
export const LIMITS =
  "This shows routes through what you drew, and assumes that everything washable gets a full wash after closing. It does not measure food, and it is not a promise that a dish is free of an allergen.";

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const plural = (s: string) => /s$/i.test(s) && !/ss$/i.test(s);
/** "The tongs touch", "the board touches". */
const touches = (tool: string) => `${lower(tool)} ${plural(tool) ? "touch" : "touches"}`;
export const second = (tool: string) => (plural(tool) ? `second pair of ${lower(tool)}` : `second ${lower(tool)}`);

export const names = (k: Kitchen) => ({
  item: (id: string) => k.items.find((i) => i.id === id)?.name ?? id,
  job: (id: string) => k.jobs.find((j) => j.id === id)?.name ?? id,
});

export const listed = (xs: string[]) =>
  xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;

/** The route as the sentences you would say to a cook, one per contact. */
export function tellRoute(k: Kitchen, end: Hit, allergen: Allergen): string[] {
  const { item, job } = names(k);
  const what = ALLERGENS[allergen];
  const hits = route(end);
  const out: string[] = [];
  hits.forEach((h, i) => {
    const prev = h.from;
    if (h.via === "source") out.push(`${job(h.job)} has ${what.toLowerCase()} in the recipe.`);
    else if (h.via === "carried") {
      if (hits[i + 1]?.via === "carried") return;
      const washable = k.items.find((t) => t.id === h.on)?.washable;
      out.push(
        washable
          ? `The ${lower(item(h.on))} can go to ${lower(job(h.job))} without a full wash.`
          : `The ${lower(item(h.on))} never gets a full wash, so it is still there for ${lower(job(h.job))}.`,
      );
    } else if (h.on === FOOD) out.push(`The ${touches(item(prev!.on))} the food in ${lower(job(h.job))}.`);
    else if (prev!.on === FOOD) out.push(`That food touches the ${lower(item(h.on))}.`);
    else out.push(`The ${touches(item(prev!.on))} the ${lower(item(h.on))} during ${lower(job(h.job))}.`);
  });
  return out;
}

export function tellChange(k: Kitchen, c: Change, allergen: Allergen) {
  const { item, job } = names(k);
  const what = ALLERGENS[allergen].toLowerCase();
  if (c.do === "second") {
    const tool = k.items.find((i) => i.id === c.item)!;
    return {
      title: `Get a ${second(tool.kind === "fryer" ? tool.name.replace(/ oil$/i, "") : tool.name)}`,
      how: `Keep the old one for dishes with ${what}. Use the new one for everything else.`,
      cost: tool.price === undefined ? "Add your price" : `$${tool.price} once`,
    };
  }
  if (c.do === "wash")
    return {
      title: `Fully wash the ${lower(item(c.item))} after ${lower(job(c.job))}`,
      how: "Every time, before anything else touches it. A rinse or a wipe does not count.",
      cost: "Time, every time",
    };
  return {
    title: `${job(c.second)} before you ${lower(job(c.first))}`,
    how: "Swap the two morning jobs. Nothing to buy.",
    cost: "$0",
  };
}

/** One change or two, each told as it stands once the one before it is made. */
export function tellPlan(k: Kitchen, changes: Change[], allergen: Allergen) {
  let now = k;
  const parts = changes.map((c) => {
    const say = tellChange(now, c, allergen);
    now = apply(now, c, allergen);
    return say;
  });
  const prices = changes.map((c) => (c.do === "second" ? k.items.find((i) => i.id === c.item)?.price : undefined));
  const total = prices.length > 1 && prices.every((p) => p !== undefined) ? `$${prices.reduce((a, b) => a! + b!, 0)} for both` : "";
  return { parts, total };
}

export function tellStep(k: Kitchen, s: Step) {
  const { item } = names(k);
  if (s.do === "wash") return `Full wash: ${lower(item(s.a))}`;
  if (s.a === FOOD || s.b === FOOD) return item(s.a === FOOD ? s.b : s.a);
  return `${item(s.a)} + ${lower(item(s.b))}`;
}
