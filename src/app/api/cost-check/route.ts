import { createHash, timingSafeEqual } from "node:crypto";
import { getAmrodToken } from "@/lib/amrod";
import { pricedNames, productKey } from "@/lib/prices";

// TEMPORARY. Lets one person compare our own supplier prices with the site's
// prices. Preview builds only, needs a key that is not in this repository, and
// stops answering by itself at the time below. Removed after use.
const KEY_SHA256 = "667cfb7a88e2b0cbb572b904166f0ed0ead0e8168452bf6f817845ae119ba6e2";
const ENDS = Date.parse("2027-01-01T13:39:00Z");
const API = "https://vendorapi.amrod.co.za/api/v1";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Row = Record<string, unknown>;
const pick = (r: Row, name: string) =>
  r[Object.keys(r).find((k) => k.toLowerCase() === name) ?? ""];

async function read(path: string, token: string): Promise<Row[] | number> {
  const res = await fetch(API + path, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return res.status;
  const data = await res.json();
  return Array.isArray(data) ? data : (data.prices ?? data.products ?? data.data ?? []);
}

const text = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
    },
  });

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const given = createHash("sha256").update(query.get("key") ?? "").digest();
  const open =
    process.env.VERCEL_ENV === "preview" &&
    Date.now() < ENDS &&
    timingSafeEqual(given, Buffer.from(KEY_SHA256, "hex"));
  if (!open) return text("Not found", 404);

  const token = await getAmrodToken();
  const [prices, products] = await Promise.all([
    read("/Prices/", token),
    read("/Products/", token),
  ]);
  if (typeof prices === "number" || typeof products === "number")
    return text(`prices ${typeof prices === "number" ? prices : "ok"}, products ${typeof products === "number" ? products : "ok"}`);

  const cost = new Map<string, number>();
  for (const p of prices) {
    const code = String(pick(p, "fullcode") ?? "");
    const n = Number(pick(p, "price"));
    if (code && n > 0) cost.set(code, n);
  }

  // Lowest and highest price we pay across the sizes and colours of a product.
  const groups = new Map<string, { code: string; costs: number[]; missing: number; category: string }>();
  for (const p of products) {
    const name = String(pick(p, "productname") ?? "");
    const code = String(pick(p, "simplecode") ?? pick(p, "fullcode") ?? "");
    if (!name || !code) continue;
    const key = productKey(name);
    const g = groups.get(key) ?? {
      code,
      costs: [],
      missing: 0,
      category: String(pick(((pick(p, "categories") as Row[] | undefined) ?? [])[0] ?? {}, "name") ?? ""),
    };
    const variants = (pick(p, "variants") as Row[] | undefined) ?? [];
    const codes = variants.length ? variants.map((v) => String(pick(v, "fullcode") ?? "")) : [String(pick(p, "fullcode") ?? "")];
    for (const c of codes) {
      const n = cost.get(c);
      if (n) g.costs.push(n);
      else g.missing++;
    }
    groups.set(key, g);
  }

  if (query.get("part") !== "list") {
    const shape = (r: Row | undefined) => Object.entries(r ?? {}).map(([k, v]) => `${k}:${typeof v}`).join(", ");
    const all = [...groups.values()];
    return text(
      [
        `price rows ${prices.length}: ${shape(prices[0])}`,
        `rows with a price ${cost.size}`,
        `products ${products.length}: ${shape(products[0])}`,
        `groups ${all.length}, with cost ${all.filter((g) => g.costs.length).length}, some sizes without ${all.filter((g) => g.costs.length && g.missing).length}`,
        `more than one cost ${all.filter((g) => new Set(g.costs).size > 1).length}`,
      ].join("\n")
    );
  }

  const first = pricedNames();
  const has = new Set(first);
  const order = query.get("set") === "rest" ? [...groups.keys()].filter((k) => !has.has(k)).sort() : first;
  const from = Number(query.get("from")) || 0;
  const count = Number(query.get("count")) || 400;
  const line = (k: string) => {
    const g = groups.get(k);
    if (!g || !g.costs.length) return "-";
    const lo = Math.min(...g.costs).toFixed(2);
    const hi = Math.max(...g.costs).toFixed(2);
    return lo === hi ? lo : `${lo}/${hi}`;
  };
  const names = query.get("set") === "rest";
  if (query.get("find")) {
    const words = (query.get("find") ?? "").split(";");
    return text(
      [...groups.keys()].filter((k) => !has.has(k) && words.some((w) => k.includes(w))).sort()
        .map((k) => `${k}|${line(k)}`).join("\n")
    );
  }
  if (query.get("set") === "summary") {
    const by = new Map<string, number[]>();
    for (const [k, g] of groups) {
      if (has.has(k)) continue;
      by.set(g.category, [...(by.get(g.category) ?? []), Math.max(...g.costs)]);
    }
    return text(
      [...by].sort((a, b) => b[1].length - a[1].length).map(([c, v]) => {
        v.sort((a, b) => a - b);
        return `${c}|${v.length}|${v[0]}|${v[v.length >> 1]}|${v[v.length - 1]}`;
      }).join("\n")
    );
  }
  if (query.get("set") === "sample") {
    const step = Number(query.get("step")) || 40;
    return text(
      [...groups].filter(([k]) => !has.has(k)).sort((a, b) => a[1].category.localeCompare(b[1].category))
        .filter((_, i) => i % step === 0)
        .map(([k, g]) => `${g.code}|${k}|${g.category}|${line(k)}`).join("\n")
    );
  }
  return text(
    order
      .slice(from, from + count)
      .map((k) => (names ? `${groups.get(k)?.code}|${k}|${line(k)}` : line(k)))
      .join(names ? "\n" : " ")
  );
}
