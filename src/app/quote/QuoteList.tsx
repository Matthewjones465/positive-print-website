"use client";

import Link from "next/link";
import { BRANDING_OPTIONS, MAX_QTY, cleanQty } from "@/lib/enquiry";
import { changeQuoteItem, removeFromQuote, setQuoteAnswers, useQuote } from "@/lib/quote-list";

export default function QuoteList() {
  const { items, answers } = useQuote();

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
              : "Nothing here yet. Add products, answer three quick questions, or describe the job below."}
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
                  <p className="quote-code">{item.code}</p>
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
          <div className="quote-buttons">
            <Link className="btn-plain" href="/catalogue">Add more products</Link>
          </div>
        </>
      )}
    </>
  );
}
