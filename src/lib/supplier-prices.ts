// Server-side only. Prices for products that aren't in src/data/prices.json,
// worked out from the supplier's own price list each time it changes.
//
// The code is public, so neither what we pay nor our percentage is written
// here, logged, or sent to a browser. The percentage is the
// PRICE_MARKUP_PERCENT setting in the hosting provider's environment
// variables. Without it, these products show "Price on request".

import { unstable_cache } from "next/cache";
import { getAmrodCatalogue, getAmrodToken } from "./amrod";
import { priceFor, type Price } from "./prices";

const PRICES_URL =
  process.env.AMROD_PRICES_URL ?? "https://vendorapi.amrod.co.za/api/v1/Prices/";

function markup(): number | null {
  const n = Number((process.env.PRICE_MARKUP_PERCENT ?? "").replace("%", "").trim());
  // Under 1 is most likely a fraction typed by mistake, and would sell at cost.
  return n >= 1 && n <= 500 ? n : null;
}

export const rulePricesOn = () => markup() !== null;

// Samples of the supplier's range are for us to order, not for clients.
export const isSample = (item: { name: string; code: string }) =>
  /sample/i.test(item.name) || /sample/i.test(item.code);

type PriceRow = { simplecode?: string; simpleCode?: string; fullCode?: string; price?: number };
type Entry = { each: number; min: number | null };

async function workOut(percent: number): Promise<Record<string, Entry>> {
  const token = await getAmrodToken();
  const res = await fetch(PRICES_URL, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Supplier price list failed (${res.status})`);
  const data: unknown = await res.json();
  const rows = Array.isArray(data) ? (data as PriceRow[]) : [];

  // The dearest size or colour decides, so no size can sell for less than it
  // costs. A product with any size that has no cost is left out.
  const dearest = new Map<string, number>();
  const unknown = new Set<string>();
  for (const row of rows) {
    const code = row.simplecode ?? row.simpleCode ?? "";
    const cost = Number(row.price);
    if (!code) continue;
    if (!(cost > 0)) unknown.add(code);
    else dearest.set(code, Math.max(cost, dearest.get(code) ?? 0));
  }
  // The supplier's list is empty for a while around midnight.
  if (!dearest.size) throw new Error("Supplier price list is empty");

  const out: Record<string, Entry> = {};
  for (const item of await getAmrodCatalogue()) {
    if (isSample(item) || priceFor(item.name)) continue;
    const cost = dearest.get(item.code);
    if (!cost || unknown.has(item.code)) continue;
    const each = Math.round(cost * (100 + percent)) / 100;
    const key = item.name.toLowerCase();
    // Two products can share a name; the dearer one decides there too.
    out[key] = {
      each: Math.max(each, out[key]?.each ?? 0),
      min: Math.max(item.minimum ?? 0, out[key]?.min ?? 0) || null,
    };
  }
  return out;
}

export type PriceBook = (name: string) => Price | null;

// If the supplier's price list can't be read, the last good prices stay in use.
// With none saved yet, only the listed prices show.
export async function priceBook(): Promise<PriceBook> {
  const percent = markup();
  if (percent === null) return priceFor;
  let worked: Record<string, Entry>;
  try {
    worked = await unstable_cache(() => workOut(percent), ["rule-prices", String(percent)], {
      revalidate: 3600,
    })();
  } catch (e) {
    console.error("Rule prices not loaded:", e instanceof Error ? e.message : e);
    return priceFor;
  }
  return (name) => {
    const listed = priceFor(name);
    if (listed) return listed;
    const key = name.toLowerCase();
    return Object.hasOwn(worked, key) ? { ...worked[key], from: false } : null;
  };
}
