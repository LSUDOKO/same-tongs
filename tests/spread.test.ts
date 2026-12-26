import { describe, expect, test } from "vitest";
import { Kitchen, type Job, type Step } from "@/engine/kitchen";
import { SAMPLE } from "@/engine/sample";
import { contains, reachedDishes, route, spread } from "@/engine/spread";
import { actItOut, randomKitchen } from "./random";

const touch = (a: string, b = "food"): Step => ({ do: "touch", a, b });
const wash = (a: string): Step => ({ do: "wash", a });
const item = (id: string, washable = true) => ({ id, name: id, kind: "tongs" as const, washable, x: 0, y: 0 });
const job = (id: string, phase: Job["phase"], ...steps: Step[]): Job => ({ id, name: id, phase, allergens: [], steps });
const reached = (k: Kitchen, src: string) => [...spread(k, [src]).food.keys()].sort();

describe("spread", () => {
  test("a dish cooked before the satay is still reached on the next ticket", () => {
    const k = { items: [item("tongs")], jobs: [job("chips", "dish", touch("tongs")), job("satay", "dish", touch("tongs"))] };
    expect(reached(k, "satay")).toEqual(["chips", "satay"]);
  });

  test("a full wash after the satay stops it, a wash before does not", () => {
    const chips = job("chips", "dish", touch("tongs"));
    const after = { items: [item("tongs")], jobs: [chips, job("satay", "dish", touch("tongs"), wash("tongs"))] };
    const before = { items: [item("tongs")], jobs: [chips, job("satay", "dish", wash("tongs"), touch("tongs"))] };
    expect(reached(after, "satay")).toEqual(["satay"]);
    expect(reached(before, "satay")).toEqual(["chips", "satay"]);
  });

  test("prep only dirties what comes after it", () => {
    const nuts = job("nuts", "prep", touch("board"));
    const salad = job("salad", "prep", touch("board"));
    const items = [item("board")];
    expect(reached({ items, jobs: [nuts, salad] }, "nuts")).toEqual(["nuts", "salad"]);
    expect(reached({ items, jobs: [salad, nuts] }, "nuts")).toEqual(["nuts"]);
  });

  test("fryer oil carries into tomorrow's prep", () => {
    const k = {
      items: [item("fryer", false)],
      jobs: [job("fry-shallots", "prep", touch("fryer")), job("prawns", "dish", touch("fryer"))],
    };
    expect(reached(k, "prawns")).toEqual(["fry-shallots", "prawns"]);
  });

  test("a route reads from the source to the dish, one contact at a time", () => {
    const chips = spread(SAMPLE, contains(SAMPLE, "peanut")).food.get("chips")!;
    expect(route(chips).map((h) => `${h.job}:${h.on}:${h.via}`)).toEqual([
      "satay:food:source", "satay:tongs:touch", "chips:tongs:carried", "chips:food:touch",
    ]);
  });

  test("matches acting out every possible day in 1,500 random kitchens", () => {
    let interesting = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const { kitchen, sources } = randomKitchen(seed);
      const fast = spread(Kitchen.parse(kitchen), sources);
      const slow = actItOut(kitchen, sources);
      expect([...fast.food.keys()].sort(), `dishes, seed ${seed}`).toEqual([...slow.food].sort());
      expect([...fast.tools.keys()].sort(), `tools, seed ${seed}`).toEqual([...slow.tools].sort());
      if (slow.food.size > 1) interesting++;
    }
    expect(interesting).toBeGreaterThan(400);
  });
});

describe("the sample cafe", () => {
  test("is a valid kitchen", () => {
    expect(Kitchen.parse(SAMPLE)).toEqual(SAMPLE);
  });

  test("peanut reaches six dishes that have no peanut in them", () => {
    expect(reachedDishes(SAMPLE, spread(SAMPLE, contains(SAMPLE, "peanut")))).toEqual([
      "chips", "halloumi", "prawns", "wrap", "corn", "soup",
    ]);
  });
});
