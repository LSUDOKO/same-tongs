import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { KINDS } from "@/engine/names";
import { SAMPLE } from "@/engine/sample";
import { STARTS } from "@/engine/starts";
import { dishArt, toolArt } from "@/lib/art";

test("every picture on a bench has its small copy for phones", () => {
  const dishes = [SAMPLE, ...Object.values(STARTS).map((s) => s.doc)].flatMap((k) => k.jobs.map((j) => dishArt(j.name)));
  const names = [...dishes, dishArt("nuts")].filter((a) => a !== null);
  for (const art of [...KINDS.map(toolArt), ...names])
    for (const file of [art, art.replace("/art/", "/art/s/")]) expect(existsSync(`public${file}`), file).toBe(true);
});
