import { expect, test } from "vitest";
import { missingContacts, readCheck } from "@/engine/blacklight";
import { SAMPLE } from "@/engine/sample";
import { spread } from "@/engine/spread";

test("a dark surface never removes a route", () => {
  const read = readCheck(SAMPLE, "satay", { tongs: "dark", tray: "dark", spoon: "glow" });
  expect(read.darkButRouted).toEqual(["tongs", "tray"]);
  expect(read.confirmed).toEqual(["spoon"]);
  expect(read.surprises).toEqual([]);
  expect(spread(SAMPLE, ["satay"]).tools.has("tongs")).toBe(true);
});

test("a glow on the side towel points at a contact nobody drew", () => {
  const marks = { cloth: "glow", tongs: "glow" } as const;
  expect(readCheck(SAMPLE, "satay", marks).surprises).toEqual(["cloth"]);
  const found = missingContacts(SAMPLE, "satay", marks);
  expect(found.length).toBeGreaterThan(0);
  for (const m of found) expect(m.explains).toEqual(["cloth"]);
});

test("nothing unexpected means nothing to add", () => {
  expect(missingContacts(SAMPLE, "satay", { tongs: "glow" })).toEqual([]);
});
