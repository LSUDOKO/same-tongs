import type { Kind } from "@/engine/kitchen";

export const toolArt = (kind: Kind) => `/art/t-${kind}.webp`;

const DISHES: [RegExp, string][] = [
  [/chips|fries|wedges|potato/i, "chips"],
  [/satay|skewer|kebab|chicken|tikka/i, "satay"],
  [/halloumi|cheese|paneer|tofu/i, "halloumi"],
  [/prawn|shrimp|scampi|tempura|calamari/i, "prawns"],
  [/wrap|burrito|falafel|sandwich|roll|taco/i, "wrap"],
  [/corn/i, "corn"],
  [/brownie|cake|blondie|flapjack/i, "brownie"],
  [/shake|smoothie|juice|lassi|latte/i, "shake"],
  [/soup|broth|stew|curry|dal/i, "soup"],
  [/peanut|nuts/i, "peanut"],
];

/** Picture for a dish by its name, or null for a plain plate with initials. */
export const dishArt = (name: string) => {
  const hit = DISHES.find(([re]) => re.test(name));
  return hit ? `/art/${hit[1]}.webp` : null;
};
