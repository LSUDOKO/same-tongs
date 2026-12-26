import { expect, test } from "vitest";
import { Kitchen } from "@/engine/kitchen";
import { apply, candidates, rank } from "@/engine/changes";
import { SAMPLE } from "@/engine/sample";
import { actItOut, randomKitchen } from "./random";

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
