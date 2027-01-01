import type { Price } from "./prices";

// R1 782.45, written the same way on the server and in every browser.
export function rand(amount: number): string {
  const [whole, cents] = amount.toFixed(2).split(".");
  return `R${whole.replace(/\B(?=(\d{3})+$)/g, "\u00a0")}.${cents}`;
}

export function priceText(price: Price | null | undefined): string {
  if (!price) return "Price on request";
  return `${price.from ? "From " : ""}${rand(price.each)}`;
}
