import type { Item, Job, Kitchen, Step } from "./kitchen";
import type { Kind } from "./names";

export const item = (id: string, name: string, kind: Kind, x: number, y: number, more: Partial<Item> = {}): Item => ({
  id, name, kind, x, y, washable: true, ...more,
});
export const on = (...ids: string[]): Step[] => ids.map((a) => ({ do: "touch", a, b: "food" }));
export const wash = (a: string): Step => ({ do: "wash", a });
export const job = (id: string, name: string, phase: Job["phase"], allergens: Job["allergens"], steps: Step[]): Job => ({
  id, name, phase, allergens, steps,
});

/** A made-up nine-table cafe. Every route in it is something its owner drew, not a measurement. */
export const SAMPLE: Kitchen = {
  items: [
    item("board", "Green board", "board", 0.09, 0.7, { price: 18 }),
    item("knife", "Chef's knife", "knife", 0.27, 0.6, { price: 35 }),
    item("nut-tub", "Peanut tub", "tub", 0.05, 0.1, { price: 4 }),
    item("salad-tub", "Salad tub", "tub", 0.22, 0.08, { price: 4 }),
    item("grill", "Flat grill", "grill", 0.41, 0.12, { washable: false, price: 240 }),
    item("fryer", "Fryer oil", "fryer", 0.6, 0.08, { washable: false, price: 90 }),
    item("tongs", "Tongs", "tongs", 0.6, 0.72, { price: 6 }),
    item("tray", "Steel tray", "tray", 0.79, 0.7, { price: 12 }),
    item("spoon", "Sauce spoon", "spoon", 0.43, 0.74, { price: 3 }),
    item("blender", "Blender", "blender", 0.78, 0.1, { price: 60 }),
    item("press", "Wrap press", "pan", 0.95, 0.24, { washable: false, price: 45 }),
    item("cloth", "Side towel", "cloth", 0.97, 0.82, { price: 2 }),
  ],
  jobs: [
    job("p-nuts", "Chop the peanuts", "prep", ["peanut"], on("board", "knife", "nut-tub")),
    job("p-salad", "Cut the salad", "prep", [], on("board", "knife", "salad-tub")),
    job("satay", "Chicken satay", "dish", ["peanut", "soya"], on("tongs", "nut-tub", "spoon")),
    job("chips", "Chips", "dish", [], on("fryer", "tongs")),
    job("halloumi", "Grilled halloumi", "dish", ["milk"], on("grill", "tongs", "tray")),
    job("prawns", "Crispy prawns", "dish", ["crustacean", "gluten"], on("fryer", "tongs", "tray")),
    job("wrap", "Falafel wrap", "dish", ["gluten", "sesame"], on("salad-tub", "press")),
    job("corn", "Charred corn", "dish", ["milk"], on("grill", "tongs")),
    job("brownie", "Brownie", "dish", ["egg", "milk", "gluten", "nuts"], on("cloth")),
    job("shake", "Mango shake", "dish", ["milk"], [...on("blender"), wash("blender")]),
    job("soup", "Tomato soup", "dish", ["celery"], on("spoon")),
  ],
};
