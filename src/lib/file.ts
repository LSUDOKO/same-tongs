import { Kitchen } from "@/engine/kitchen";

/** A drawing as a file, so nobody depends on us to keep it. */
export const toFile = (doc: Kitchen) => JSON.stringify({ app: "same-tongs", version: 1, kitchen: doc }, null, 2);

/** The drawing in a file, or null when the file is something else. */
export function fromFile(text: string): Kitchen | null {
  try {
    const kitchen = Kitchen.safeParse(JSON.parse(text)?.kitchen);
    return kitchen.success ? kitchen.data : null;
  } catch {
    return null;
  }
}

export function download(name: string, doc: Kitchen) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toFile(doc)], { type: "application/json" }));
  a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kitchen"}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
