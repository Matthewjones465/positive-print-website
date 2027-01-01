import { NextResponse } from "next/server";
import { getAmrodCatalogue } from "@/lib/amrod";
import { priceFor, pricedNames, productKey } from "@/lib/prices";
import { isSample, priceBook, rulePricesOn } from "@/lib/supplier-prices";
import { MAX_ITEMS } from "@/lib/enquiry";

// Today's prices for the products on someone's quote list, so a list saved
// weeks ago never shows an old price.
export async function POST(request: Request) {
  const names: unknown = await request.json().catch(() => null);
  if (!Array.isArray(names)) return NextResponse.json({}, { status: 400 });
  const priceOf = await priceBook();
  const out = names
    .slice(0, MAX_ITEMS)
    .map((n) => (typeof n === "string" ? priceOf(n.slice(0, 200)) : null));
  return NextResponse.json(out);
}

// Price match report, preview builds only. Product names and codes, which the
// catalogue already shows, and nothing about what we pay.
export async function GET(request: Request) {
  if (process.env.VERCEL_ENV !== "preview") return NextResponse.json({}, { status: 404 });
  const groups = new Map<string, { code: string; name: string; category: string; n: number }>();
  const items = await getAmrodCatalogue();
  for (const i of items) {
    const key = productKey(i.name);
    const g = groups.get(key);
    if (g) g.n++;
    else groups.set(key, { code: i.code, name: i.name, category: i.category, n: 1 });
  }
  const priceOf = await priceBook();
  const priced = [...groups].filter(([, g]) => priceFor(g.name));
  const words = (k: string) => new Set(k.split(" "));
  const list = [...groups.keys()].map((k) => [k, words(k)] as const);
  const unused = pricedNames()
    .filter((k) => !groups.has(k))
    .map((k) => {
      const w = words(k);
      let best = "";
      let score = 0;
      for (const [k2, w2] of list) {
        const same = [...w].filter((x) => w2.has(x)).length;
        const s = same / (w.size + w2.size - same);
        if (s > score) [score, best] = [s, k2];
      }
      return `${k} > ${best} ${score.toFixed(2)}`;
    });
  const query = new URL(request.url).searchParams;
  const part = query.get("part");
  if (part === "minimum") {
    const seen = new Set<string>();
    const known = items.filter((i) => priceFor(i.name)?.min && !seen.has(i.name) && seen.add(i.name));
    const rest = items.filter((i) => !priceFor(i.name) && !isSample(i));
    const sizes = new Map<number, string[]>();
    for (const i of rest) if (i.minimum) sizes.set(i.minimum, [...(sizes.get(i.minimum) ?? []), i.name]);
    return new NextResponse(
      [
        ...known.map((i) => `${i.name}: listed ${priceFor(i.name)?.min}, supplier ${i.minimum ?? 1}`),
        "",
        ...[...sizes].sort((a, b) => a[0] - b[0]).map(([m, n]) => `${m}: ${n.length}, such as ${n.slice(0, 2).join("; ")}`),
      ].join("\n"),
      { headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }
  if (part === "tails") {
    const tails = new Map<string, number>();
    for (const i of items) {
      const t = i.name.match(/\s+-\s+([^-\d]+)$/)?.[1];
      if (t) tails.set(t, (tails.get(t) ?? 0) + 1);
    }
    return new NextResponse([...tails].map(([t, n]) => `${t}=${n}`).join("; "), {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const text =
    part === "unused"
      ? unused.join("\n")
      : part === "priced"
        ? pricedNames()
            .slice(Number(query.get("from")) || 0)
            .map((k) => groups.get(k)?.code ?? "-")
            .join(" ")
        : JSON.stringify({
            samples: items.filter(isSample).length,
            rule: rulePricesOn(),
            itemsWithPrice: items.filter((i) => priceOf(i.name)).length,
            samplesWithPrice: items.filter((i) => isSample(i) && priceOf(i.name)).length,
            withoutPrice: items.filter((i) => !isSample(i) && !priceOf(i.name)).map((i) => i.code).slice(0, 30),
            items: items.length,
            groups: groups.size,
            pricedGroups: priced.length,
            pricedItems: priced.reduce((t, [, g]) => t + g.n, 0),
            unused: unused.length,
          });
  return new NextResponse(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
