import type { Job, Kitchen } from "./kitchen";
import { FOOD, type Allergen } from "./names";

/** One fact: at step `n` of job `job`, the allergen is on `on` (a tool, or that job's food). */
export type Hit = { job: string; n: number; on: string; from: Hit | null; via: "source" | "touch" | "carried" };

export type Spread = {
  /** Jobs whose own recipe holds the allergen. */
  sources: Set<string>;
  /** First hit on the food of every job the allergen gets to, sources included. */
  food: Map<string, Hit>;
  /** First hit on every tool the allergen gets to. */
  tools: Map<string, Hit>;
};

export const contains = (k: Kitchen, allergen: Allergen) =>
  k.jobs.filter((j) => j.allergens.includes(allergen)).map((j) => j.id);

/**
 * Where can the allergen end up, over every order the dishes might be called in?
 *
 * Prep jobs run once, in list order. Dishes run in any order, any number of times.
 * A tool stays dirty into the next job until a full wash. Tools that can never be
 * fully washed stay dirty into tomorrow, so they reach every job.
 *
 * With `until`, it stops as soon as all of those dishes are reached. That is enough to know
 * that a change freed none of them.
 */
export function spread(k: Kitchen, sources: Iterable<string>, until?: string[]): Spread {
  const src = new Set(sources);
  const prep = k.jobs.filter((j) => j.phase === "prep");
  const dishes = k.jobs.filter((j) => j.phase === "dish");
  const washable = new Map(k.items.map((i) => [i.id, i.washable]));
  const later = new Map(prep.map((j, i) => [j.id, prep[i + 1]]));
  const next = (job: Job, on: string): Job[] => {
    if (!washable.get(on)) return k.jobs;
    const after = later.get(job.id);
    return after ? [after] : dishes;
  };

  const jobs = new Map(k.jobs.map((j) => [j.id, j]));
  // Numbers instead of text as keys: a big kitchen has tens of thousands of them.
  const jobAt = new Map(k.jobs.map((j, i) => [j.id, i]));
  const thingAt = new Map([FOOD, ...k.items.map((i) => i.id)].map((e, i) => [e, i]));
  const stops = Math.max(0, ...k.jobs.map((j) => j.steps.length)) + 1;
  const seen = new Uint8Array(k.jobs.length * stops * thingAt.size);
  const queue: Hit[] = [];
  const out: Spread = { sources: src, food: new Map(), tools: new Map() };
  const waiting = new Set(until);
  const gone = new Set<string>();
  const add = (h: Hit) => {
    const key = (jobAt.get(h.job)! * stops + h.n) * thingAt.size + thingAt.get(h.on)!;
    if (seen[key]) return;
    seen[key] = 1;
    queue.push(h);
    if (h.on === FOOD) {
      if (!out.food.has(h.job)) {
        out.food.set(h.job, h);
        waiting.delete(h.job);
      }
    } else if (h.via !== "carried" && !out.tools.has(h.on)) out.tools.set(h.on, h);
  };

  for (const j of k.jobs) if (src.has(j.id)) add({ job: j.id, n: 0, on: FOOD, from: null, via: "source" });

  for (let q = 0; q < queue.length && !(until && !waiting.size); q++) {
    const h = queue[q];
    const job = jobs.get(h.job)!;
    let washed = false;
    for (let i = h.n; i < job.steps.length; i++) {
      const s = job.steps[i];
      if (s.do === "wash") {
        if (s.a === h.on) {
          washed = true;
          break;
        }
      } else if (s.a === h.on || s.b === h.on) add({ job: h.job, n: i + 1, on: s.a === h.on ? s.b : s.a, from: h, via: "touch" });
    }
    if (h.on === FOOD || washed) continue;
    const to = next(job, h.on);
    // Once a dirty tool has gone round every dish, sending it round again finds nothing new.
    if (to.length > 1 && gone.has(h.on)) continue;
    if (to === dishes || to === k.jobs) gone.add(h.on);
    for (const j of to) add({ job: j.id, n: 0, on: h.on, from: h, via: "carried" });
  }
  return out;
}

/** The hits from the source to `h`, oldest first. */
export function route(h: Hit): Hit[] {
  const path: Hit[] = [];
  for (let at: Hit | null = h; at; at = at.from) path.unshift(at);
  return path;
}

/** Dishes a customer can order that the allergen reaches without being in the recipe. */
export const reachedDishes = (k: Kitchen, s: Spread) =>
  k.jobs.filter((j) => j.phase === "dish" && s.food.has(j.id) && !s.sources.has(j.id)).map((j) => j.id);
