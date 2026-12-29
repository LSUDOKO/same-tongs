import type { Kitchen } from "./kitchen";
import { item, job, on, SAMPLE, wash } from "./sample";

/** A bench with the usual tools on it, so nobody starts from an empty screen. */
export const STARTER: Kitchen = { items: SAMPLE.items.filter((i) => ["board", "knife", "grill", "fryer", "tongs", "tray", "cloth"].includes(i.id)), jobs: [] };

/** Made up, like the sample. No prices, because a price should be the owner's own. */
const SANDWICH: Kitchen = {
  items: [
    item("board", "Bread board", "board", 0.12, 0.7),
    item("bread-knife", "Bread knife", "knife", 0.3, 0.6),
    item("spreader", "Butter knife", "spatula", 0.45, 0.74),
    item("salad-tub", "Salad tub", "tub", 0.06, 0.1),
    item("egg-tub", "Egg mayo tub", "tub", 0.22, 0.08),
    item("tuna-tub", "Tuna tub", "tub", 0.39, 0.1),
    item("press", "Sandwich press", "pan", 0.62, 0.12, { washable: false }),
    item("gloves", "Gloves", "hands", 0.62, 0.72),
    item("ladle", "Ladle", "spoon", 0.82, 0.12),
    item("cloth", "Side towel", "cloth", 0.88, 0.76),
  ],
  jobs: [
    job("p-bread", "Slice the bread", "prep", ["gluten"], on("board", "bread-knife")),
    job("p-salad", "Cut the salad", "prep", [], on("board", "bread-knife", "salad-tub")),
    job("egg-roll", "Egg mayo roll", "dish", ["gluten", "egg", "mustard"], on("board", "egg-tub", "spreader")),
    job("tuna", "Tuna sandwich", "dish", ["gluten", "fish", "egg"], on("board", "tuna-tub", "spreader")),
    job("toastie", "Cheese toastie", "dish", ["gluten", "milk"], on("press")),
    job("pesto", "Pesto wrap", "dish", ["gluten", "milk", "nuts"], on("spreader", "press")),
    job("hummus", "Hummus wrap", "dish", ["gluten", "sesame"], on("gloves", "salad-tub", "press")),
    job("salad", "Salad box", "dish", [], on("gloves", "salad-tub")),
    job("soup", "Tomato soup", "dish", ["celery"], on("ladle")),
  ],
};

const TRUCK: Kitchen = {
  items: [
    item("grill", "Flat grill", "grill", 0.18, 0.12, { washable: false }),
    item("fryer", "Fryer oil", "fryer", 0.42, 0.08, { washable: false }),
    item("tongs", "Tongs", "tongs", 0.51, 0.52),
    item("spatula", "Burger spatula", "spatula", 0.25, 0.52),
    item("board", "Board", "board", 0.1, 0.74),
    item("knife", "Knife", "knife", 0.36, 0.84),
    item("slaw-tub", "Slaw tub", "tub", 0.64, 0.1),
    item("sauce-spoon", "Sauce spoon", "spoon", 0.67, 0.84),
    item("basket", "Serving tray", "tray", 0.86, 0.56),
    item("blender", "Blender", "blender", 0.86, 0.1),
  ],
  jobs: [
    job("p-fish", "Portion the fish", "prep", ["fish"], [...on("board", "knife"), wash("board")]),
    job("p-slaw", "Shred the slaw", "prep", ["egg", "mustard"], on("board", "knife", "slaw-tub")),
    job("burger", "Beef burger", "dish", ["gluten", "sesame", "mustard"], on("grill", "spatula", "sauce-spoon", "basket")),
    job("chips", "Chips", "dish", [], on("fryer", "tongs", "basket")),
    job("fish-taco", "Fish tacos", "dish", ["fish", "gluten"], on("fryer", "tongs", "slaw-tub")),
    job("halloumi", "Halloumi", "dish", ["milk"], on("grill", "spatula")),
    job("corn", "Corn on the cob", "dish", ["milk"], on("grill", "tongs")),
    job("noodles", "Peanut noodles", "dish", ["peanut", "soya", "gluten"], on("tongs", "sauce-spoon")),
    job("shake", "Mango shake", "dish", ["milk"], [...on("blender"), wash("blender")]),
  ],
};

/** Kitchens a visitor can start from without an account. */
export const STARTS = {
  sandwich: { name: "Sandwich bar", about: "One board, one press, and tubs that hands go back into.", doc: SANDWICH },
  truck: { name: "Food truck", about: "One grill, one fryer and one pair of tongs in a very small space.", doc: TRUCK },
  empty: { name: "My kitchen", about: "Seven common tools and no dishes. Paste your menu and tap what each dish touches.", doc: STARTER },
} satisfies Record<string, { name: string; about: string; doc: Kitchen }>;
export type Start = keyof typeof STARTS;

export const isStart = (v: string | null): v is Start => v !== null && Object.hasOwn(STARTS, v);
