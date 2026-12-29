/** Dish names out of a pasted menu: no blank lines, no bullets, no prices. A number that belongs to the name stays. */
export const menuLines = (text: string) =>
  text.split("\n")
    .map((l) => l.replace(/^[\s•*–-]+/, "").replace(/[\s.…·:–-]*(?:(?:[$£€₹]|Rs\.?)\s?\d+(?:[.,]\d+)?|\d+[.,]\d{2}\s?€?)\s*$/, "").trim())
    .filter(Boolean);
