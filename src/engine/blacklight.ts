import type { Kitchen } from "./kitchen";
import { FOOD } from "./names";
import { spread } from "./spread";

export type Mark = "glow" | "dark";
export type Marks = Record<string, Mark>;

/** A contact nobody drew that would explain a glow. */
export type Missing = { job: string; a: string; b: string; explains: string[]; alsoSays: string[] };

/**
 * Compare what glowed with what the drawing predicts.
 *
 * A glow nobody predicted means the drawing is missing a contact.
 * A dark surface proves nothing: powder can miss a spot, so no route is ever removed.
 */
export function readCheck(k: Kitchen, dusted: string, marks: Marks) {
  const predicted = spread(k, [dusted]).tools;
  const glowed = k.items.filter((i) => marks[i.id] === "glow").map((i) => i.id);
  return {
    confirmed: glowed.filter((i) => predicted.has(i)),
    surprises: glowed.filter((i) => !predicted.has(i)),
    darkButRouted: k.items.filter((i) => marks[i.id] === "dark" && predicted.has(i.id)).map((i) => i.id),
    unchecked: k.items.filter((i) => predicted.has(i.id) && !marks[i.id]).map((i) => i.id),
  };
}

/** Single contacts that would explain the surprises, most explained first, fewest new claims next. */
export function missingContacts(k: Kitchen, dusted: string, marks: Marks, limit = 6): Missing[] {
  const { surprises } = readCheck(k, dusted, marks);
  if (!surprises.length) return [];
  const before = spread(k, [dusted]).tools;
  const out: Missing[] = [];
  for (const job of k.jobs) {
    for (const a of surprises)
      for (const b of [FOOD, ...k.items.map((i) => i.id)]) {
        if (a === b || (surprises.includes(b) && b < a)) continue;
        const tried: Kitchen = {
          ...k,
          jobs: k.jobs.map((j) => (j === job ? { ...j, steps: [...j.steps, { do: "touch", a, b }] } : j)),
        };
        const after = spread(tried, [dusted]).tools;
        const explains = surprises.filter((s) => after.has(s));
        if (explains.length)
          out.push({
            job: job.id,
            a,
            b,
            explains,
            alsoSays: k.items.filter((i) => after.has(i.id) && !before.has(i.id) && marks[i.id] !== "glow").map((i) => i.id),
          });
      }
  }
  return out
    .sort((p, q) => q.explains.length - p.explains.length || p.alsoSays.length - q.alsoSays.length || near(k, p) - near(k, q))
    .slice(0, limit);
}

/** Contacts inside a job that already uses one of the two things are likelier than new visits. */
function near(k: Kitchen, m: Missing) {
  const steps = k.jobs.find((j) => j.id === m.job)!.steps;
  const uses = (e: string) => e === FOOD || steps.some((s) => s.do === "touch" && (s.a === e || s.b === e));
  return (uses(m.a) ? 0 : 1) + (uses(m.b) ? 0 : 1);
}
