// The prices shown on the site, from src/data/prices.json: one line per
// product, named as the supplier names it but without the colour.
//   "product name in lower case": 24.78          one price
//   "product name in lower case": [63.3, "from"] the price depends on the size
//   "product name in lower case": [7.42, 100]    smallest order is 100
// Rand, per item, excluding VAT, branding, setup and delivery. Selling prices
// only: never put what we pay, or a margin, in this file or anywhere in the
// code. A product that isn't in the file shows "Price on request".

import prices from "@/data/prices.json";

export type Price = { each: number; from: boolean; min: number | null };

const table = prices as unknown as Record<string, number | [number, string | number]>;

// "Mens Caliber Golf Shirt - Navy" and "Mens Caliber Golf Shirt" are one
// product. Only colours are ignored: "- Sample", "- Roof (Excludes Hardware)"
// and the like are different products with their own price.
const COLOUR =
  /^(?:(?:camouflage|black|grey|navy|red|lime|orange|turquoise|green|yellow|cyan|khaki|stone|charcoal|natural|royal|blue|light|dark|solid|sky|new|white|aqua|brown|pink|purple|moss|peach|cream|maroon|ocean|gun|metal|olive|taped?)\s*)+$/i;

export function productKey(name: string): string {
  return name
    .replace(/\s+-\s+([^-]+)$/, (tail, last: string) => (COLOUR.test(last.trim()) ? "" : tail))
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9.]+/g, " ")
    .trim();
}

export function priceFor(name: string): Price | null {
  const entry = table[productKey(name)];
  const each = Array.isArray(entry) ? entry[0] : entry;
  if (typeof each !== "number" || !(each > 0)) return null;
  const note = Array.isArray(entry) ? entry[1] : null;
  return { each, from: note === "from", min: typeof note === "number" ? note : null };
}

export function pricedNames(): string[] {
  return Object.keys(table);
}
