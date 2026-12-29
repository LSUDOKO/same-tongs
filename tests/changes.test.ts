import { expect, test } from "vitest";
import { Kitchen } from "@/engine/kitchen";
import { apply, candidates, rank, rankPairs, type Change } from "@/engine/changes";
import { ALLERGEN_IDS } from "@/engine/kitchen";
import { SAMPLE } from "@/engine/sample";
import { contains, reachedDishes, spread } from "@/engine/spread";
import { actItOut, randomKitchen } from "./random";

const make = (k: Kitchen, changes: Change[]) => changes.reduce((now, c) => apply(now, c, "peanut"), k);
const slowly = (k: Kitchen, allergen: "peanut" | "milk") => {
  const { food } = actItOut(k, contains(k, allergen));
  return k.jobs.filter((j) => j.phase === "dish" && food.has(j.id) && !j.allergens.includes(allergen)).map((j) => j.id);
};

test("a second pair of tongs frees four of the six dishes, and nothing else frees more", () => {
  const [best] = rank(SAMPLE, "peanut");
  expect(best.change).toEqual({ do: "second", item: "tongs" });
  expect(best.freed).toEqual(["chips", "halloumi", "prawns", "corn"]);
  expect(best.left).toEqual(["wrap", "soup"]);
});

test("after the tongs, cutting the salad first frees the wrap", () => {
  const k = apply(SAMPLE, { do: "second", item: "tongs" }, "peanut");
  const swap = rank(k, "peanut").find((o) => o.change.do === "swap");
  expect(swap).toEqual({ change: { do: "swap", first: "p-nuts", second: "p-salad" }, freed: ["wrap"], left: ["soup"] });
});

test("three changes free every dish", () => {
  let k: Kitchen = SAMPLE;
  let steps = 0;
  for (let best = rank(k, "peanut")[0]; best; best = rank(k, "peanut")[0], steps++) k = apply(k, best.change, "peanut");
  expect(steps).toBe(3);
  expect(rank(k, "peanut")).toEqual([]);
});

test("every change leaves a valid kitchen, and every freed dish is free when acted out", () => {
  let freed = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const { kitchen, sources } = randomKitchen(seed);
    for (const change of candidates(kitchen, "peanut")) Kitchen.parse(apply(kitchen, change, "peanut"));
    const before = slowly(kitchen, "peanut");
    const helps = candidates(kitchen, "peanut").filter((c) => {
      const left = slowly(apply(kitchen, c, "peanut"), "peanut");
      return left.length < before.length && left.every((d) => before.includes(d));
    });
    // The ranking skips changes that touch no route. None of those may turn out to help.
    expect(rank(kitchen, "peanut").map((o) => JSON.stringify(o.change)).sort(), `seed ${seed}`).toEqual(helps.map((c) => JSON.stringify(c)).sort());
    for (const o of rank(kitchen, "peanut")) {
      const slow = actItOut(apply(kitchen, o.change, "peanut"), sources);
      for (const dish of o.freed) {
        expect(slow.food.has(dish), `seed ${seed}`).toBe(false);
        freed++;
      }
    }
  }
  expect(freed).toBeGreaterThan(50);
});

test("a change that opens a route for another allergen is never offered", () => {
  const tool = (id: string) => ({ id, name: id, kind: "board" as const, washable: true, x: 0.5, y: 0.5 });
  const on = (...ids: string[]) => ids.map((a) => ({ do: "touch" as const, a, b: "food" }));
  const k = Kitchen.parse({
    items: ["board", "nut-tub", "cheese-tub"].map(tool),
    jobs: [
      { id: "nuts", name: "Chop nuts", phase: "prep", allergens: ["peanut"], steps: on("board", "nut-tub") },
      { id: "cheese", name: "Cut cheese", phase: "prep", allergens: ["milk"], steps: on("board", "cheese-tub") },
      { id: "satay", name: "Satay", phase: "dish", allergens: ["peanut"], steps: on("nut-tub") },
      { id: "toast", name: "Toast", phase: "dish", allergens: ["milk"], steps: on("cheese-tub") },
    ],
  });
  expect(candidates(k, "peanut")).toContainEqual({ do: "swap", first: "nuts", second: "cheese" });
  expect(rank(k, "peanut").length).toBeGreaterThan(0);
  expect(rank(k, "peanut").map((o) => o.change.do)).not.toContain("swap");
});

test("when no single change frees a gluten dish, a second fryer and second tongs free three", () => {
  const k = apply(SAMPLE, { do: "wash", item: "spoon", job: "satay" }, "gluten");
  expect(rank(k, "gluten")).toEqual([]);
  const [best] = rankPairs(k, "gluten");
  expect(best).toEqual({ changes: [{ do: "second", item: "tongs" }, { do: "second", item: "fryer" }], freed: ["satay", "chips", "corn"], left: ["halloumi"] });
});

test("following the first answer each time leaves no route in the sample, for any allergen", () => {
  for (const allergen of ALLERGEN_IDS) {
    let k: Kitchen = SAMPLE;
    for (let n = 0; n < 12; n++) {
      const next = rank(k, allergen)[0]?.change ?? rankPairs(k, allergen)[0]?.changes;
      if (!next) break;
      k = [next].flat().reduce((now, c) => apply(now, c, allergen), k);
    }
    expect(reachedDishes(k, spread(k, contains(k, allergen))), allergen).toEqual([]);
  }
});

test("pairs match trying every two changes and acting out every day, in random kitchens", () => {
  let looked = 0;
  let offered = 0;
  for (let seed = 1; seed <= 2500; seed++) {
    const { kitchen: k } = randomKitchen(seed);
    k.jobs[seed % k.jobs.length].allergens.push("milk");
    const before = slowly(k, "peanut");
    if (!before.length || rank(k, "peanut").length) continue;
    looked++;
    const milk = slowly(k, "milk");
    const pairs = rankPairs(k, "peanut");
    let best = 0;
    for (const a of candidates(k, "peanut")) {
      const one = apply(k, a, "peanut");
      for (const b of candidates(one, "peanut")) {
        const then = apply(one, b, "peanut");
        const left = slowly(then, "peanut");
        if (left.every((d) => before.includes(d)) && slowly(then, "milk").every((d) => milk.includes(d))) best = Math.max(best, before.length - left.length);
      }
    }
    expect(pairs[0]?.freed.length ?? 0, `seed ${seed}`).toBe(best);
    for (const p of pairs) {
      const then = Kitchen.parse(make(k, p.changes));
      expect(slowly(then, "peanut"), `seed ${seed}`).toEqual(p.left);
      expect(milk, `seed ${seed}`).toEqual(expect.arrayContaining(slowly(then, "milk")));
      offered++;
    }
  }
  expect(looked).toBeGreaterThan(100);
  expect(offered).toBeGreaterThan(50);
});
