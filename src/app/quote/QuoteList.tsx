"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BRANDING_OPTIONS, MAX_QTY, PLACES, cleanQty } from "@/lib/enquiry";
import { priceText, rand } from "@/lib/money";
import type { Price } from "@/lib/prices";
import { LEAD_TIME, PRICE_TERMS } from "@/lib/terms";
import { changeQuoteItem, removeFromQuote, setQuoteAnswers, useQuote } from "@/lib/quote-list";

function QuoteLinePrice({ price, qty }: { price: Price | null | undefined; qty: number | null }) {
  if (!price) return <strong>Price on request</strong>;
  return (
    <strong>
      {priceText(price)} each, excl. VAT{price.min ? `, minimum ${price.min}` : ""}
      {qty && !price.from ? ` (${rand(price.each * qty)} for ${qty})` : ""}
    </strong>
  );
}

// Prices come fresh from the site, never from the saved list. Until they
// arrive, or if they can't, the list simply shows no price.
function usePrices(names: string[]) {
  const key = JSON.stringify([...names].sort());
  const [loaded, setLoaded] = useState<Record<string, Price | null> | null>(null);
  useEffect(() => {
    const list: string[] = JSON.parse(key);
    if (!list.length) return;
    let current = true;
    fetch("/api/prices", { method: "POST", headers: { "Content-Type": "application/json" }, body: key })
      .then((r) => (r.ok ? r.json() : null))
      .then((found: (Price | null)[] | null) => {
        if (current && found) setLoaded(Object.fromEntries(list.map((n, i) => [n, found[i] ?? null])));
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [key]);
  return loaded;
}

export default function QuoteList() {
  const { items, answers, logo } = useQuote();
  const prices = usePrices(items.map((i) => i.name));

  return (
    <>
      {answers && (
        <div className="quote-answers">
          <p>
            <strong>{answers.need}.</strong> {answers.size}. {answers.when}.
          </p>
          <span>
            <Link href="/quote/start">Change</Link>{" "}
            <button type="button" className="text-button" onClick={() => setQuoteAnswers(null)}>
              Remove
            </button>
          </span>
        </div>
      )}

      {items.length === 0 ? (
        <div className="quote-empty">
          <p>
            {answers
              ? "No products on your list yet. Add some, or just describe the job below."
              : "Nothing here yet. Add products, answer four quick questions, or describe the job below."}
          </p>
          <div className="quote-buttons">
            <Link className="btn-plain" href="/catalogue">Browse products</Link>
            {!answers && <Link className="btn-plain" href="/quote/start">Help me choose</Link>}
          </div>
        </div>
      ) : (
        <>
          <ul className="quote-lines">
            {items.map((item) => (
              <li key={item.code}>
                <div className="quote-thumb">
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" loading="lazy" />
                  )}
                </div>
                <div>
                  <h2>{item.name}</h2>
                  <p className="quote-code">
                    {item.code}
                    {prices && <> · <QuoteLinePrice price={prices[item.name]} qty={item.qty} /></>}
                  </p>
                  <div className="quote-fields">
                    <label>
                      How many?
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={MAX_QTY}
                        value={item.qty ?? ""}
                        onChange={(e) => changeQuoteItem(item.code, { qty: cleanQty(e.target.value) })}
                      />
                    </label>
                    <label>
                      Branding
                      <select
                        value={item.branding}
                        onChange={(e) => changeQuoteItem(item.code, { branding: e.target.value })}
                      >
                        {BRANDING_OPTIONS.map((b) => (
                          <option key={b}>{b}</option>
                        ))}
                      </select>
                    </label>
                    {logo.choice !== "none" && item.branding !== "No branding" && (
                      <label>
                        Where does the logo go?
                        <select
                          id={`place-${item.code}`}
                          value={item.place}
                          onChange={(e) => changeQuoteItem(item.code, { place: e.target.value })}
                        >
                          <option value="">Choose a place</option>
                          {PLACES.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <button
                      type="button"
                      className="text-button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFromQuote(item.code)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="quote-terms">{PRICE_TERMS} {LEAD_TIME}</p>
          <div className="quote-buttons">
            <Link className="btn-plain" href="/catalogue">Add more products</Link>
          </div>
        </>
      )}
    </>
  );
}
