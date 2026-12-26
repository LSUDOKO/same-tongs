import { expect, test } from "vitest";
import { SAMPLE } from "@/engine/sample";
import { fromFile, toFile } from "@/lib/file";

test("a drawing survives a round trip through a file", () => {
  expect(fromFile(toFile(SAMPLE))).toEqual(SAMPLE);
});

test("files that are not a drawing are refused", () => {
  const broken = structuredClone(SAMPLE);
  broken.jobs[0].steps.push({ do: "touch", a: "ghost", b: "food" });
  for (const text of ["", "null", "[]", "{", '{"kitchen":{}}', JSON.stringify(SAMPLE), toFile(broken)]) expect(fromFile(text), text.slice(0, 20)).toBeNull();
});
