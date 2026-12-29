import { toWash } from "@/engine/changes";
import type { Kitchen } from "@/engine/kitchen";
import { ALLERGEN_IDS, type Allergen } from "@/engine/names";
import { contains, spread } from "@/engine/spread";
import { same } from "./same";

export type Entry = { holds: string[]; route: string[]; none: string[]; wash: string[]; never: string[] };
export type CardResult = Partial<Record<Allergen, Entry>>;
export type PassCard = { confirmed_by: string; confirmed_at: string; stale: boolean; result: CardResult };

/** The same answer `private.card` gives in Postgres, for the sample cafe that has no database row. */
export function cardOf(k: Kitchen): CardResult {
  const out: CardResult = {};
  for (const a of ALLERGEN_IDS) {
    const src = contains(k, a);
    if (!src.length) continue;
    const s = spread(k, src);
    const pick = (test: (id: string) => boolean) => k.jobs.filter((j) => j.phase === "dish" && test(j.id)).map((j) => j.name);
    const { wash, never } = toWash(k, a);
    out[a] = {
      holds: pick((id) => s.sources.has(id)),
      route: pick((id) => s.food.has(id) && !s.sources.has(id)),
      none: pick((id) => !s.food.has(id)),
      wash: wash.map((i) => i.name).sort(),
      never: never.map((i) => i.name).sort(),
    };
  }
  return out;
}

/** Do two cards say the same thing? Tool lists are sets: Postgres and the browser sort names differently. */
export function sameCard(a: CardResult, b: CardResult) {
  const plain = (r: CardResult) => Object.fromEntries(Object.entries(r).map(([k, e]) => [k, { ...e, wash: [...e.wash].sort(), never: [...e.never].sort() }]));
  return same(plain(a), plain(b));
}
