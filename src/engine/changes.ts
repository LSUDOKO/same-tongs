import { ALLERGEN_IDS, type Allergen, type Item, type Job, type Kitchen, type Step } from "./kitchen";
import { contains, reachedDishes, spread } from "./spread";

export type Change =
  | { do: "second"; item: string }
  | { do: "wash"; item: string; job: string }
  | { do: "swap"; first: string; second: string };

export type Outcome = { change: Change; freed: string[]; left: string[] };

export const twinId = (k: Kitchen, item: string) => {
  for (let n = 2; ; n++) {
    const id = `${item.slice(0, 21)}-${n}`;
    if (!k.items.some((i) => i.id === id)) return id;
  }
};

const touches = (j: Job, item: string) => j.steps.some((s) => s.do === "touch" && (s.a === item || s.b === item));

/**
 * The kitchen after one change.
 *
 * `second`: buy another one and keep the old one for jobs that hold the allergen.
 * Every other job moves to the new one.
 */
export function apply(k: Kitchen, change: Change, allergen: Allergen): Kitchen {
  if (change.do === "wash")
    return {
      ...k,
      jobs: k.jobs.map((j) => (j.id === change.job ? { ...j, steps: [...j.steps, { do: "wash", a: change.item }] } : j)),
    };

  if (change.do === "swap") {
    const jobs = [...k.jobs];
    const a = jobs.findIndex((j) => j.id === change.first);
    const b = jobs.findIndex((j) => j.id === change.second);
    [jobs[a], jobs[b]] = [jobs[b], jobs[a]];
    return { ...k, jobs };
  }

  const old = k.items.find((i) => i.id === change.item)!;
  const id = twinId(k, change.item);
  const twin: Item = { ...old, id, name: `Second ${old.name.toLowerCase()}`.slice(0, 40), x: Math.min(1, old.x + 0.07), y: Math.min(1, old.y + 0.09) };
  const move = (e: string) => (e === change.item ? id : e);
  const moved = (s: Step): Step => (s.do === "wash" ? { ...s, a: move(s.a) } : { ...s, a: move(s.a), b: move(s.b) });
  return {
    items: [...k.items, twin],
    jobs: k.jobs.map((j) => (j.allergens.includes(allergen) ? j : { ...j, steps: j.steps.map(moved) })),
  };
}

export function candidates(k: Kitchen, allergen: Allergen): Change[] {
  const out: Change[] = [];
  const holds = (j: Job) => j.allergens.includes(allergen);
  for (const { id: item, washable } of k.items) {
    const users = k.jobs.filter((j) => touches(j, item));
    if (users.some(holds) && !users.every(holds)) out.push({ do: "second", item });
    if (washable)
      for (const j of users) {
        const last = j.steps.at(-1)!;
        if (!(last.do === "wash" && last.a === item)) out.push({ do: "wash", item, job: j.id });
      }
  }
  const prep = k.jobs.filter((j) => j.phase === "prep");
  prep.forEach((a, i) => prep.slice(i + 1).forEach((b) => out.push({ do: "swap", first: a.id, second: b.id })));
  return out;
}

const COST = { swap: 0, second: 1, wash: 2 } as const;

/** Every candidate that frees at least one dish and opens no new route for any allergen, best first. */
export function rank(k: Kitchen, allergen: Allergen): Outcome[] {
  const reached = (kitchen: Kitchen) => reachedDishes(kitchen, spread(kitchen, contains(kitchen, allergen)));
  const before = reached(k);
  const others = ALLERGEN_IDS.filter((a) => a !== allergen && contains(k, a).length > 0);
  const routes = (kitchen: Kitchen) => others.flatMap((a) => reachedDishes(kitchen, spread(kitchen, contains(kitchen, a))).map((d) => `${a}/${d}`));
  const known = new Set(routes(k));
  return candidates(k, allergen)
    .map((change) => {
      const left = reached(apply(k, change, allergen));
      return { change, left, freed: before.filter((d) => !left.includes(d)) };
    })
    .filter((o) => o.freed.length > 0 && o.left.every((d) => before.includes(d)) && routes(apply(k, o.change, allergen)).every((r) => known.has(r)))
    .sort((a, b) => b.freed.length - a.freed.length || COST[a.change.do] - COST[b.change.do]);
}

/** Tools the allergen gets to that can be washed, and those that cannot. */
export function toWash(k: Kitchen, allergen: Allergen) {
  const { tools } = spread(k, contains(k, allergen));
  const hit = k.items.filter((i) => tools.has(i.id));
  return { wash: hit.filter((i) => i.washable), never: hit.filter((i) => !i.washable) };
}
