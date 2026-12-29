/** Plain lists, apart from the Zod schema in `kitchen.ts`, so the front page does not have to load Zod. */
export const ALLERGENS = {
  peanut: "Peanuts",
  nuts: "Tree nuts",
  milk: "Milk",
  egg: "Eggs",
  gluten: "Gluten",
  fish: "Fish",
  crustacean: "Crustaceans",
  mollusc: "Molluscs",
  sesame: "Sesame",
  soya: "Soya",
  mustard: "Mustard",
  celery: "Celery",
  lupin: "Lupin",
  sulphite: "Sulphites",
} as const;
export type Allergen = keyof typeof ALLERGENS;
export const ALLERGEN_IDS = Object.keys(ALLERGENS) as Allergen[];

export const KINDS = [
  "tongs", "knife", "spatula", "spoon", "board", "pan", "grill", "fryer",
  "tray", "bowl", "tub", "cloth", "hands", "blender", "counter",
] as const;
export type Kind = (typeof KINDS)[number];

/** Stands for the food of whichever job a step belongs to. */
export const FOOD = "food";
