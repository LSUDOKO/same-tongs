import type { Item, Job, Kitchen, Step } from "./kitchen";
import { ALLERGEN_IDS, type Allergen } from "./names";
import { contains, reachedDishes, route, spread, type Hit } from "./spread";

export type Change =
  | { do: "second"; item: string }
  | { do: "wash"; item: string; job: string }
  | { do: "swap"; first: string; second: string };

export type Outcome = { change: Change; freed: string[]; left: string[] };
/** Two changes, to be made in this order. */
export type Pair = { changes: [Change, Change]; freed: string[]; left: string[] };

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

const reached = (k: Kitchen, allergen: Allergen) => reachedDishes(k, spread(k, contains(k, allergen)));

/** What a changed kitchen frees of the dishes in `before`. `left` is only complete when something was freed. */
function compare(then: Kitchen, allergen: Allergen, before: string[]) {
  const left = reachedDishes(then, spread(then, contains(then, allergen), before));
  return { left, freed: before.filter((d) => !left.includes(d)) };
}

/** Tells whether a changed kitchen has a route, for any allergen, that `k` did not have. */
function opensRoute(k: Kitchen, allergen: Allergen) {
  const before = reached(k, allergen);
  const others = ALLERGEN_IDS.filter((a) => a !== allergen && contains(k, a).length > 0);
  const routes = (kitchen: Kitchen) => others.flatMap((a) => reached(kitchen, a).map((d) => `${a}/${d}`));
  const known = new Set(routes(k));
  return (then: Kitchen, left: string[]) => !left.every((d) => before.includes(d)) || !routes(then).every((r) => known.has(r));
}

/** Could this change break this route? A change that touches no part of a route leaves it as it was. */
function cuts(k: Kitchen, change: Change, path: Hit[]) {
  if (change.do === "swap") return path.some((h) => k.jobs.find((j) => j.id === h.job)!.phase === "prep");
  if (change.do === "second") return path.some((h) => h.on === change.item);
  return path.some((h, i) => h.on === change.item && h.job === change.job && path[i + 1]?.via === "carried");
}

/** Every candidate that frees at least one dish and opens no new route for any allergen, best first. */
export function rank(k: Kitchen, allergen: Allergen): Outcome[] {
  const now = spread(k, contains(k, allergen));
  const before = reachedDishes(k, now);
  const paths = before.map((d) => route(now.food.get(d)!));
  const opens = opensRoute(k, allergen);
  return candidates(k, allergen)
    .filter((c) => paths.some((path) => cuts(k, c, path)))
    .map((change) => {
      const then = apply(k, change, allergen);
      const { left, freed } = compare(then, allergen, before);
      return { change, then, left, freed };
    })
    .filter((o) => o.freed.length > 0 && !opens(o.then, o.left))
    .map(({ change, freed, left }) => ({ change, freed, left }))
    .sort((a, b) => b.freed.length - a.freed.length || COST[a.change.do] - COST[b.change.do]);
}

/**
 * Pairs of changes that free a dish together, best first. For when no single change frees one.
 *
 * Trying every pair would be slow in a big kitchen. Instead, follow one dish at a time: a pair that
 * frees it must break the route we know, and then the next route that turns up behind it.
 */
export function rankPairs(k: Kitchen, allergen: Allergen): Pair[] {
  const before = reached(k, allergen);
  const opens = opensRoute(k, allergen);
  const steps = new Map<string, { then: Kitchen; next: Change[]; food: Map<string, Hit> }>();
  const after = (from: Kitchen, change: Change) => {
    const key = JSON.stringify(change);
    if (!steps.has(key)) {
      const then = apply(from, change, allergen);
      steps.set(key, { then, next: candidates(then, allergen), food: spread(then, contains(then, allergen)).food });
    }
    return steps.get(key)!;
  };
  const first = candidates(k, allergen);
  const now = spread(k, contains(k, allergen)).food;
  const tried = new Set<string>();
  const found = new Map<string, Pair>();
  for (const dish of before)
    for (const a of first.filter((c) => cuts(k, c, route(now.get(dish)!)))) {
      const one = after(k, a);
      const behind = one.food.get(dish);
      if (!behind) continue;
      for (const b of one.next.filter((c) => cuts(one.then, c, route(behind)))) {
        // Washing the new tool reads better after buying it, and that order turns up as well.
        if (a.do === "wash" && b.do === "second" && a.item === b.item && !k.jobs.find((j) => j.id === a.job)!.allergens.includes(allergen)) continue;
        const key = JSON.stringify([a, b]);
        if (tried.has(key)) continue;
        tried.add(key);
        const then = apply(one.then, b, allergen);
        const { left, freed } = compare(then, allergen, before);
        // The same two changes in the other order give the same kitchen. Swaps are the exception.
        const both = a.do === "swap" && b.do === "swap" ? key : [JSON.stringify(a), JSON.stringify(b)].sort().join();
        if (freed.length && !found.has(both) && !opens(then, left)) found.set(both, { changes: [a, b], freed, left });
      }
    }
  const effort = (p: Pair) => COST[p.changes[0].do] + COST[p.changes[1].do];
  const price = (p: Pair) => p.changes.reduce((sum, c) => sum + (c.do === "second" ? (k.items.find((i) => i.id === c.item)?.price ?? 0) : 0), 0);
  return [...found.values()].sort((a, b) => b.freed.length - a.freed.length || effort(a) - effort(b) || price(a) - price(b));
}

/** Tools the allergen gets to that can be washed, and those that cannot. */
export function toWash(k: Kitchen, allergen: Allergen) {
  const { tools } = spread(k, contains(k, allergen));
  const hit = k.items.filter((i) => tools.has(i.id));
  return { wash: hit.filter((i) => i.washable), never: hit.filter((i) => !i.washable) };
}
