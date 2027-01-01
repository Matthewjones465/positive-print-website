import { NextResponse } from "next/server";
import { getAmrodCatalogue } from "@/lib/amrod";
import { priceFor, pricedNames, productKey } from "@/lib/prices";
import { MAX_ITEMS } from "@/lib/enquiry";

// Today's prices for the products on someone's quote list, so a list saved
// weeks ago never shows an old price.
export async function POST(request: Request) {
  const names: unknown = await request.json().catch(() => null);
  if (!Array.isArray(names)) return NextResponse.json({}, { status: 400 });
  const out = names
    .slice(0, MAX_ITEMS)
    .map((n) => (typeof n === "string" ? priceFor(n.slice(0, 200)) : null));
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
            items: items.length,
            groups: groups.size,
            pricedGroups: priced.length,
            pricedItems: priced.reduce((t, [, g]) => t + g.n, 0),
            unused: unused.length,
          });
  return new NextResponse(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
