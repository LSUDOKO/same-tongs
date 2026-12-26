import { FOOD, type Allergen, type Job, type Kitchen } from "./kitchen";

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
 */
export function spread(k: Kitchen, sources: Iterable<string>): Spread {
  const src = new Set(sources);
  const prep = k.jobs.filter((j) => j.phase === "prep");
  const dishes = k.jobs.filter((j) => j.phase === "dish");
  const washable = new Map(k.items.map((i) => [i.id, i.washable]));
  const next = (job: Job, on: string): Job[] => {
    if (!washable.get(on)) return k.jobs;
    const later = job.phase === "prep" ? prep[prep.indexOf(job) + 1] : undefined;
    return later ? [later] : dishes;
  };

  const jobs = new Map(k.jobs.map((j) => [j.id, j]));
  const seen = new Set<string>();
  const queue: Hit[] = [];
  const out: Spread = { sources: src, food: new Map(), tools: new Map() };
  const add = (h: Hit) => {
    const key = `${h.job}/${h.n}/${h.on}`;
    if (seen.has(key)) return;
    seen.add(key);
    queue.push(h);
    if (h.on === FOOD) {
      if (!out.food.has(h.job)) out.food.set(h.job, h);
    } else if (h.via !== "carried" && !out.tools.has(h.on)) out.tools.set(h.on, h);
  };

  for (const j of k.jobs) if (src.has(j.id)) add({ job: j.id, n: 0, on: FOOD, from: null, via: "source" });

  for (let q = 0; q < queue.length; q++) {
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
    if (h.on !== FOOD && !washed) for (const j of next(job, h.on)) add({ job: j.id, n: 0, on: h.on, from: h, via: "carried" });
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
