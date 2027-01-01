"use client";

// The visitor's quote list. It lives in their own browser (localStorage), so
// it survives moving between pages and nobody needs an account.

import { useSyncExternalStore } from "react";
import { BRANDING_OPTIONS, MAX_ITEMS, cleanItem, type EnquiryItem } from "./enquiry";

export type QuoteItem = EnquiryItem & { image: string | null };
export type QuoteAnswers = { need: string; size: string; when: string };
type QuoteState = { items: QuoteItem[]; answers: QuoteAnswers | null };

const KEY = "pp-quote-v1";
const EMPTY: QuoteState = { items: [], answers: null };

let state: QuoteState | null = null;
const listeners = new Set<() => void>();

function read(): QuoteState {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw !== "object") return EMPTY;
    const items = (Array.isArray(raw.items) ? raw.items : [])
      .slice(0, MAX_ITEMS)
      .map((entry: unknown) => {
        const item = cleanItem(entry);
        if (!item) return null;
        const image = (entry as { image?: unknown }).image;
        return { ...item, image: typeof image === "string" && image.startsWith("https://") ? image : null };
      })
      .filter((i: QuoteItem | null): i is QuoteItem => i !== null);
    const a = raw.answers;
    const answers =
      a && typeof a.need === "string" && typeof a.size === "string" && typeof a.when === "string"
        ? { need: a.need, size: a.size, when: a.when }
        : null;
    return { items, answers };
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): QuoteState {
  if (!state) state = read();
  return state;
}

function update(next: QuoteState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private browsing or full storage: the list still works on this page.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    state = null; // changed in another tab
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useQuote(): QuoteState {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function addToQuote(item: { code: string; name: string; image: string | null }) {
  const s = getSnapshot();
  if (s.items.some((i) => i.code === item.code) || s.items.length >= MAX_ITEMS) return;
  update({
    ...s,
    items: [
      ...s.items,
      { code: item.code, name: item.name, image: item.image, qty: null, branding: BRANDING_OPTIONS[0] },
    ],
  });
}

export function changeQuoteItem(code: string, change: Partial<Pick<QuoteItem, "qty" | "branding">>) {
  const s = getSnapshot();
  update({ ...s, items: s.items.map((i) => (i.code === code ? { ...i, ...change } : i)) });
}

export function removeFromQuote(code: string) {
  const s = getSnapshot();
  update({ ...s, items: s.items.filter((i) => i.code !== code) });
}

export function setQuoteAnswers(answers: QuoteAnswers | null) {
  update({ ...getSnapshot(), answers });
}

export function clearQuote() {
  update(EMPTY);
}
