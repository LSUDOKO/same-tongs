import { expect, test } from "vitest";
import { rank } from "@/engine/changes";
import { Kitchen } from "@/engine/kitchen";
import { ALLERGEN_IDS } from "@/engine/names";
import { contains, reachedDishes, spread } from "@/engine/spread";
import { isStart, STARTS } from "@/engine/starts";
import { menuLines } from "@/lib/menu";

for (const start of ["sandwich", "truck"] as const)
  test(`the made-up ${start} kitchen is valid, has routes to find, and a first change that helps`, () => {
    const { doc } = STARTS[start];
    expect(Kitchen.safeParse(doc).success).toBe(true);
    const reach = ALLERGEN_IDS.filter((a) => contains(doc, a).length && reachedDishes(doc, spread(doc, contains(doc, a))).length);
    expect(reach.length).toBeGreaterThan(2);
    expect(rank(doc, start === "sandwich" ? "nuts" : "peanut")[0].freed.length).toBeGreaterThan(1);
    // Every tool is used, so nothing on the bench is there for show only.
    const used = new Set(doc.jobs.flatMap((j) => j.steps.flatMap((s) => (s.do === "wash" ? [s.a] : [s.a, s.b]))));
    expect(doc.items.filter((i) => !used.has(i.id)).map((i) => i.name)).toEqual(start === "sandwich" ? ["Side towel"] : []);
  });

test("the empty bench has tools and no dishes, and only known starts open", () => {
  expect(Kitchen.safeParse(STARTS.empty.doc).success).toBe(true);
  expect(STARTS.empty.doc.jobs).toEqual([]);
  expect(["truck", "constructor", "", null].map(isStart)).toEqual([true, false, false, false]);
});

test("a pasted menu loses its bullets and prices, and keeps its dish names", () => {
  expect(menuLines("• Chips  £3.50\n\n- Fish tacos ..... 9.00\nCombo 7\nDal Rs 120\nPad thai\r\n")).toEqual(["Chips", "Fish tacos", "Combo 7", "Dal", "Pad thai"]);
});
