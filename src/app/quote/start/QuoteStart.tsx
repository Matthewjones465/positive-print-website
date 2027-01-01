"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { JOB_SIZES, NEEDS, QUANTITY_SIZES, TIMINGS, findNeed } from "@/lib/needs";
import { setQuoteAnswers } from "@/lib/quote-list";

export default function QuoteStart({
  firstNeed,
  whatsappHref,
}: {
  firstNeed: string | null;
  whatsappHref: string;
}) {
  const [needId, setNeedId] = useState(firstNeed);
  const [size, setSize] = useState<string | null>(null);
  const [when, setWhen] = useState<string | null>(null);

  const need = findNeed(needId);
  const step = !need ? 1 : !size ? 2 : !when ? 3 : 4;
  const sellsByQuantity = Boolean(need?.links.length);

  // Move keyboard and screen-reader focus to each new question, but not on
  // the first view of the page.
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    heading.current?.focus();
  }, [step]);

  function finish(timing: string) {
    setWhen(timing);
    if (need && size) setQuoteAnswers({ need: need.title, size, when: timing });
  }

  function back() {
    if (step === 4) setWhen(null);
    else if (step === 3) setSize(null);
    else setNeedId(null);
  }

  const title =
    step === 1
      ? "What do you need?"
      : step === 2
        ? sellsByQuantity
          ? "How many do you need?"
          : "How big is the job?"
        : step === 3
          ? "When do you need it?"
          : sellsByQuantity
            ? "Pick a few products, or just describe it"
            : "We have enough to start";

  return (
    <>
      <p className="start-step">{step < 4 ? `Question ${step} of 3` : "Done"}</p>
      <div className="start-progress" aria-hidden="true">
        <span style={{ width: `${((step - 1) / 3) * 100}%` }} />
      </div>
      <h1 className="display quote-title" ref={heading} tabIndex={-1}>{title}</h1>

      {step === 1 && (
        <div className="need-grid">
          {NEEDS.map((n) => (
            <button type="button" className="need-tile" key={n.id} onClick={() => setNeedId(n.id)}>
              {n.title}
              <small>{n.hint}</small>
            </button>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="choice-row">
          {(sellsByQuantity ? QUANTITY_SIZES : JOB_SIZES).map((s) => (
            <button type="button" className="choice" key={s} onClick={() => setSize(s)}>{s}</button>
          ))}
        </div>
      )}

      {step === 3 && (
        <div className="choice-row">
          {TIMINGS.map((t) => (
            <button type="button" className="choice" key={t} onClick={() => finish(t)}>{t}</button>
          ))}
        </div>
      )}

      {step === 4 && need && (
        <>
          <p className="start-summary">{need.title}. {size}. {when}.</p>
          {sellsByQuantity && (
            <div className="choice-row">
              {need.links.map((l) => (
                <Link className="choice" key={l.category} href={`/catalogue?category=${encodeURIComponent(l.category)}`}>
                  {l.label}
                </Link>
              ))}
            </div>
          )}
          <div className="quote-buttons">
            <Link className="btn-primary" href="/quote">
              {sellsByQuantity ? "Skip products and add my details" : "Add my details"}
            </Link>
            <a className="btn-plain" href={whatsappHref} target="_blank" rel="noopener noreferrer">
              Ask on WhatsApp
            </a>
          </div>
        </>
      )}

      {step > 1 && (
        <button type="button" className="text-button start-back" onClick={back}>Back</button>
      )}
    </>
  );
}
