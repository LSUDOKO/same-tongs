import { expect, test } from "vitest";
import { ALLERGEN_IDS, FOOD } from "@/engine/kitchen";
import { toWash } from "@/engine/changes";
import { SAMPLE } from "@/engine/sample";
import { contains, reachedDishes, spread } from "@/engine/spread";
import { randomKitchen } from "../random";
import { sql } from "./local";

test("Postgres and the browser agree on 1,000 random kitchens", () => {
  const cases = Array.from({ length: 1000 }, (_, i) => randomKitchen(i + 5000));
  const rows = cases.map(({ kitchen, sources }, i) => `(${i}, $j$${JSON.stringify(kitchen)}$j$::jsonb, array['${sources.join("','")}'])`);
  const answers = sql(`
    select json_agg(json_build_object('i', c.i, 'ok', private.valid_kitchen(c.doc), 'hits',
      (select json_agg(s.job || '/' || s.thing) from private.spread(c.doc, c.src) s)) order by c.i) as answers
    from (values ${rows.join(",")}) c (i, doc, src);`) as { i: number; ok: boolean; hits: string[] }[];
  expect(answers).toHaveLength(1000);
  for (const { i, ok, hits } of answers) {
    const mine = spread(cases[i].kitchen, cases[i].sources);
    const split = hits.map((h) => h.split("/"));
    const food = split.filter(([, on]) => on === FOOD).map(([job]) => job);
    const tools = new Set(split.filter(([, on]) => on !== FOOD).map(([, on]) => on));
    expect(ok, `kitchen ${i} is valid`).toBe(true);
    expect(food.sort(), `dishes in kitchen ${i}`).toEqual([...mine.food.keys()].sort());
    expect([...tools].sort(), `tools in kitchen ${i}`).toEqual([...mine.tools.keys()].sort());
  }
});

test("the pass card says what the browser says, for every allergen in the sample", () => {
  const card = sql(`select private.card($j$${JSON.stringify(SAMPLE)}$j$::jsonb);`) as Record<string, Record<string, string[]>>;
  const name = (id: string) => SAMPLE.jobs.find((j) => j.id === id)!.name;
  for (const allergen of ALLERGEN_IDS) {
    const src = contains(SAMPLE, allergen);
    if (!src.length) {
      expect(card[allergen]).toBeUndefined();
      continue;
    }
    expect(card[allergen].route).toEqual(reachedDishes(SAMPLE, spread(SAMPLE, src)).map(name));
    expect([...card[allergen].wash].sort()).toEqual(toWash(SAMPLE, allergen).wash.map((i) => i.name).sort());
  }
});

test("Postgres refuses a broken drawing", () => {
  const broken = [
    { ...SAMPLE, items: SAMPLE.items.slice(1) },
    { ...SAMPLE, items: [...SAMPLE.items, SAMPLE.items[0]] },
    { ...SAMPLE, jobs: [{ ...SAMPLE.jobs[0], steps: [{ do: "wash", a: "grill" }] }] },
    { ...SAMPLE, jobs: [{ ...SAMPLE.jobs[0], steps: [{ do: "touch", a: "board", b: "board" }] }] },
  ];
  const ask = broken.map((doc) => `private.valid_kitchen($j$${JSON.stringify(doc)}$j$::jsonb)`);
  expect(sql(`select json_build_array(${ask.join(",")});`)).toEqual(broken.map(() => false));
});
