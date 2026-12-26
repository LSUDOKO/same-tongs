import { expect, test } from "vitest";
import { SAMPLE } from "@/engine/sample";
import { cardOf, sameCard } from "@/lib/card";

test("a card is the same whatever order its keys and tools arrive in", () => {
  const card = cardOf(SAMPLE);
  const shuffled = Object.fromEntries(Object.entries(card).reverse().map(([k, e]) => [k, { never: [...e.never].reverse(), wash: [...e.wash].reverse(), none: e.none, route: e.route, holds: e.holds }]));
  expect(sameCard(card, shuffled)).toBe(true);
});

test("one more touch makes it a different card", () => {
  const more = structuredClone(SAMPLE);
  more.jobs.find((j) => j.id === "brownie")!.steps.push({ do: "touch", a: "tongs", b: "food" });
  expect(sameCard(cardOf(SAMPLE), cardOf(more))).toBe(false);
});
