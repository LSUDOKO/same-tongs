import type { Item, Job, Kitchen, Step } from "@/engine/kitchen";
import { FOOD } from "@/engine/names";

/** Small seeded generator, so a failing kitchen can be replayed. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomKitchen(seed: number): { kitchen: Kitchen; sources: string[] } {
  const r = rng(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const items: Item[] = Array.from({ length: 3 + Math.floor(r() * 3) }, (_, i) => ({
    id: `t${i}`, name: `Tool ${i}`, kind: "tongs", washable: r() > 0.2, x: r(), y: r(),
  }));
  const washable = items.filter((i) => i.washable);
  const step = (): Step => {
    if (washable.length && r() < 0.28) return { do: "wash", a: pick(washable).id };
    const a = pick(items).id;
    const b = pick([FOOD, FOOD, ...items.map((i) => i.id)].filter((e) => e !== a));
    return r() < 0.5 ? { do: "touch", a, b } : { do: "touch", a: b, b: a };
  };
  const jobs: Job[] = Array.from({ length: 3 + Math.floor(r() * 4) }, (_, i) => ({
    id: `j${i}`, name: `Job ${i}`, phase: r() < 0.4 ? "prep" : "dish", allergens: [],
    steps: Array.from({ length: 1 + Math.floor(r() * 4) }, step),
  }));
  const sources = [pick(jobs)];
  for (const s of sources) s.allergens = ["peanut"];
  return { kitchen: { items, jobs }, sources: sources.map((s) => s.id) };
}

/**
 * The answer worked out the slow way: act out every possible day.
 *
 * Walks every set of dirty tools the kitchen can be in, over any order of dishes and
 * any number of days. Shares no code or idea with the engine under test.
 */
export function actItOut(k: Kitchen, sources: string[]) {
  const food = new Set<string>();
  const tools = new Set<string>();
  const run = (job: Job, start: string[]) => {
    const dirty = new Set(start);
    if (sources.includes(job.id)) dirty.add(FOOD);
    for (const s of job.steps) {
      if (s.do === "wash") dirty.delete(s.a);
      else if (dirty.has(s.a) || dirty.has(s.b)) {
        for (const e of [s.a, s.b]) {
          dirty.add(e);
          if (e !== FOOD) tools.add(e);
        }
      }
    }
    if (dirty.has(FOOD)) food.add(job.id);
    dirty.delete(FOOD);
    return [...dirty].sort();
  };
  const prep = k.jobs.filter((j) => j.phase === "prep");
  const dishes = k.jobs.filter((j) => j.phase === "dish");
  const mornings: string[][] = [[]];
  const seenMorning = new Set([""]);
  for (const morning of mornings) {
    const states = [prep.reduce((state, j) => run(j, state), morning)];
    const seen = new Set([states[0].join()]);
    for (const state of states) {
      const overnight = state.filter((t) => !k.items.find((i) => i.id === t)!.washable);
      if (!seenMorning.has(overnight.join())) {
        seenMorning.add(overnight.join());
        mornings.push(overnight);
      }
      for (const d of dishes) {
        const after = run(d, state);
        if (!seen.has(after.join())) {
          seen.add(after.join());
          states.push(after);
        }
      }
    }
  }
  return { food, tools };
}
