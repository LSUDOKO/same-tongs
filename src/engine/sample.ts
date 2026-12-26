import type { Item, Job, Kitchen, Kind, Step } from "./kitchen";

const item = (id: string, name: string, kind: Kind, x: number, y: number, more: Partial<Item> = {}): Item => ({
  id, name, kind, x, y, washable: true, ...more,
});
const on = (...ids: string[]): Step[] => ids.map((a) => ({ do: "touch", a, b: "food" }));
const wash = (a: string): Step => ({ do: "wash", a });
const job = (id: string, name: string, phase: Job["phase"], allergens: Job["allergens"], steps: Step[]): Job => ({
  id, name, phase, allergens, steps,
});

/** A made-up nine-table cafe. Every route in it is something its owner drew, not a measurement. */
export const SAMPLE: Kitchen = {
  items: [
    item("board", "Green board", "board", 0.14, 0.62, { price: 18 }),
    item("knife", "Chef's knife", "knife", 0.27, 0.8, { price: 35 }),
    item("nut-tub", "Peanut tub", "tub", 0.08, 0.24, { price: 4 }),
    item("salad-tub", "Salad tub", "tub", 0.24, 0.24, { price: 4 }),
    item("grill", "Flat grill", "grill", 0.46, 0.3, { washable: false, price: 240 }),
    item("fryer", "Fryer oil", "fryer", 0.68, 0.26, { washable: false, price: 90 }),
    item("tongs", "Tongs", "tongs", 0.5, 0.74, { price: 6 }),
    item("tray", "Steel tray", "tray", 0.72, 0.66, { price: 12 }),
    item("spoon", "Sauce spoon", "spoon", 0.38, 0.56, { price: 3 }),
    item("blender", "Blender", "blender", 0.9, 0.3, { price: 60 }),
    item("press", "Wrap press", "pan", 0.58, 0.52, { washable: false, price: 45 }),
    item("cloth", "Side towel", "cloth", 0.9, 0.72, { price: 2 }),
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
