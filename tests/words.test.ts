import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { apply, rank, rankPairs } from "@/engine/changes";
import { ALLERGEN_IDS } from "@/engine/kitchen";
import { SAMPLE } from "@/engine/sample";
import { contains, spread } from "@/engine/spread";
import { tellChange, tellPlan, tellRoute } from "@/lib/words";

test("tells the chips route the way you would say it", () => {
  const chips = spread(SAMPLE, contains(SAMPLE, "peanut")).food.get("chips")!;
  expect(tellRoute(SAMPLE, chips, "peanut")).toEqual([
    "Chicken satay has peanuts in the recipe.",
    "That food touches the tongs.",
    "The tongs can go to chips without a full wash.",
    "The tongs touch the food in chips.",
  ]);
});

test("no screen, card or sentence calls a dish safe", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f));
  expect(files.length).toBeGreaterThan(8);
  for (const f of files) expect(readFileSync(join("src", f), "utf8"), f).not.toMatch(/\b(un)?safe(ly|r)?\b/i);
  for (const a of ALLERGEN_IDS) for (const o of rank(SAMPLE, a)) expect(Object.values(tellChange(SAMPLE, o.change, a)).join()).not.toMatch(/safe/i);
});

test("a pair is told in order, with one price for both", () => {
  const k = apply(SAMPLE, { do: "wash", item: "spoon", job: "satay" }, "gluten");
  const say = tellPlan(k, rankPairs(k, "gluten")[0].changes, "gluten");
  expect(say.parts.map((p) => p.title)).toEqual(["Get a second pair of tongs", "Get a second fryer"]);
  expect(say.total).toBe("$96 for both");
});
