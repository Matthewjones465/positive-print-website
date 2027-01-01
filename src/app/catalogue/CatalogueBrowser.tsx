"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { addToQuote, useQuote } from "@/lib/quote-list";
import { priceText } from "@/lib/money";
import type { Price } from "@/lib/prices";

export type CatalogueItem = {
  code: string;
  name: string;
  category: string;
  image: string | null;
  price: Price | null;
};

const PAGE_SIZE = 24;

// The address bar's ?category= or ?q=. Read in the browser, so the page
// itself can stay cached; the server renders the full catalogue.
const noSubscription = () => () => {};
function useAddressSearch() {
  return useSyncExternalStore(noSubscription, () => window.location.search, () => "");
}

export default function CatalogueBrowser({ items }: { items: CatalogueItem[] }) {
  // null means "not touched yet", so a link such as
  // /catalogue?category=Golf%20Shirts can set the starting point.
  const [typedQuery, setQuery] = useState<string | null>(null);
  const [pickedCategory, setCategory] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.category) set.add(item.category);
    }
    return ["All", ...Array.from(set).sort()];
  }, [items]);

  const params = new URLSearchParams(useAddressSearch());
  const wanted = params.get("category") ?? "";
  const known = categories.includes(wanted);
  const category = pickedCategory ?? (known ? wanted : "All");
  // A category the supplier has renamed still works, as a search.
  const query = typedQuery ?? params.get("q") ?? (known ? "" : wanted);

  const quoteCodes = new Set(useQuote().items.map((i) => i.code));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory = category === "All" || item.category === category;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [items, query, category]);

  const shown = filtered.slice(0, visible);

  return (
    <div>
      <div className="cat-controls">
        <input
          type="text"
          className="cat-search"
          aria-label="Search products"
          placeholder="Search products…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisible(PAGE_SIZE);
          }}
        />
        <select
          className="cat-select"
          aria-label="Category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setVisible(PAGE_SIZE);
          }}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <p className="cat-count">
        {filtered.length} product{filtered.length === 1 ? "" : "s"}
      </p>

      <div className="cat-grid">
        {shown.map((item) => (
          <div key={item.code} className="cat-card">
            <div className="cat-card-image">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={item.name} loading="lazy" />
              ) : (
                <div className="cat-card-noimage" />
              )}
            </div>
            <div className="cat-card-body">
              <span className="cat-card-category">{item.category || "Promotional"}</span>
              <h3>{item.name}</h3>
              <span className="cat-card-code">{item.code}</span>
              <p className={`cat-price${item.price ? "" : " is-ask"}`}>
                {priceText(item.price)}
                {item.price && <small> each, excl. VAT{item.price.min ? `, minimum ${item.price.min}` : ""}</small>}
              </p>
              {quoteCodes.has(item.code) ? (
                <Link className="cat-add is-added" href="/quote">On your list. View it</Link>
              ) : (
                <button
                  type="button"
                  className="cat-add"
                  aria-label={`Add ${item.name} to your quote list`}
                  onClick={() => addToQuote(item)}
                >
                  Add to quote list
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {shown.length < filtered.length && (
        <div className="cat-more">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
          >
            Load more
          </button>
        </div>
      )}

      {filtered.length === 0 && (
        <p className="cat-empty">
          No products match that search. Try another word or category, or{" "}
          <Link href="/quote/start">tell us what you need</Link>.
        </p>
      )}
    </div>
  );
}
