import { z } from "zod";
import { ALLERGEN_IDS, FOOD, KINDS } from "./names";

const id = z.string().regex(/^[a-z0-9_-]{1,24}$/);
// The page forbids eval, so Zod must not try to compile its checks.
z.config({ jitless: true });

const name = z.string().trim().min(1).max(40);

const Item = z.object({
  id: id.refine((v) => v !== FOOD, "reserved id"),
  name,
  kind: z.enum(KINDS),
  /** Can it get a full wash in the middle of a shift? Fryer oil cannot. */
  washable: z.boolean(),
  /** Owner's own price for a second one, in whole units of their currency. */
  price: z.number().int().min(0).max(99999).optional(),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

const Step = z.discriminatedUnion("do", [
  z.object({ do: z.literal("touch"), a: id, b: id }),
  z.object({ do: z.literal("wash"), a: id }),
]);

const Job = z.object({
  id,
  name,
  /** Prep runs once each morning, top to bottom. Dishes come in any order, all day. */
  phase: z.enum(["prep", "dish"]),
  allergens: z.array(z.enum(ALLERGEN_IDS)).max(14),
  steps: z.array(Step).max(24),
});

export const Kitchen = z
  .object({ items: z.array(Item).max(60), jobs: z.array(Job).max(80) })
  .superRefine((k, ctx) => {
    const items = new Map(k.items.map((i) => [i.id, i]));
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (items.size !== k.items.length) fail("Two tools share an id");
    if (new Set(k.jobs.map((j) => j.id)).size !== k.jobs.length) fail("Two dishes share an id");
    for (const j of k.jobs)
      for (const s of j.steps) {
        if (s.do === "wash") {
          if (!items.get(s.a)?.washable) fail(`${j.name}: ${s.a} cannot be washed`);
        } else {
          if (s.a === s.b) fail(`${j.name}: a step needs two different things`);
          for (const e of [s.a, s.b]) if (e !== FOOD && !items.has(e)) fail(`${j.name}: unknown tool ${e}`);
        }
      }
  });

export type Kitchen = z.infer<typeof Kitchen>;
export type Item = z.infer<typeof Item>;
export type Job = z.infer<typeof Job>;
export type Step = z.infer<typeof Step>;
