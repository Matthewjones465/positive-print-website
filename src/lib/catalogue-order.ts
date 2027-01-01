// The order products appear in before anyone searches: everyday products with
// a price first, a few kinds side by side, then everything else with a price,
// then the rest in the supplier's own order.

import type { Price } from "./prices";

// Category names exactly as the supplier's feed has them.
const EVERYDAY = [
  "Golf Shirts",
  "Bottles",
  "T-Shirts",
  "A5 Notebooks",
  "Caps",
  "Mugs",
  "Backpacks",
  "Plastic Pens",
  "Travel Mugs and Tumblers",
  "Shoppers and Totes",
  "Softshell Jackets",
  "Metal Pens",
  "Hoodies",
  "Power Banks",
  "Umbrellas",
  "Lanyards",
];

export function orderCatalogue<T extends { category: string; price: Price | null }>(items: T[]): T[] {
  const everyday = new Map<string, T[]>(EVERYDAY.map((c) => [c, []]));
  const priced: T[] = [];
  const rest: T[] = [];
  for (const item of items) {
    if (!item.price) rest.push(item);
    else (everyday.get(item.category) ?? priced).push(item);
  }
  // Take one from each everyday category in turn, so the first screen shows a
  // mix and not twenty-four golf shirts.
  const first: T[] = [];
  const groups = [...everyday.values()];
  const longest = Math.max(0, ...groups.map((g) => g.length));
  for (let i = 0; i < longest; i++) {
    for (const g of groups) if (g[i]) first.push(g[i]);
  }
  return [...first, ...priced, ...rest];
}
