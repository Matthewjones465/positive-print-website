import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getAmrodCatalogue } from "@/lib/amrod";
import { orderCatalogue } from "@/lib/catalogue-order";
import { priceFor } from "@/lib/prices";
import { priceBook } from "@/lib/supplier-prices";
import { LEAD_TIME, PRICE_TERMS } from "@/lib/terms";
import SiteHeader from "../SiteHeader";
import SmallFooter from "../SmallFooter";
import CatalogueBrowser from "./CatalogueBrowser";

export const metadata: Metadata = {
  title: "Catalogue",
  description:
    "Browse our full range of promotional products — apparel, gifting, signage accessories and more.",
};

// Revalidate the page itself alongside the cached Amrod fetch.
export const revalidate = 3600;

export default async function CataloguePage() {
  let items: Awaited<ReturnType<typeof getAmrodCatalogue>> = [];
  let failed = false;

  try {
    items = await getAmrodCatalogue();
  } catch (e) {
    unstable_rethrow(e); // Next.js's own signals are not feed errors
    // The reason is for the server log. Visitors only see that it's down.
    console.error("Catalogue not loaded:", e instanceof Error ? e.message : e);
    failed = true;
  }

  const price = failed ? priceFor : await priceBook();
  const ordered = orderCatalogue(items.map((i) => ({ ...i, price: priceFor(i.name) })))
    .map(({ code, name, category, image }) => ({ code, name, category, image, price: price(name) }));
  // Anything without a price, such as the supplier's samples, comes last.
  const shown = [...ordered.filter((i) => i.price), ...ordered.filter((i) => !i.price)];

  return (
    <>
      <SiteHeader />

      <header className="cat-hero">
        <div className="wrap">
          <span className="hero-tag">Promotional products</span>
          <h1 className="display">Browse the<br />full catalogue</h1>
          <p className="hero-sub">
            Every product below can be branded to match your identity — search or filter
            by category, add what you like to your quote list, and send it to us once.
          </p>
        </div>
      </header>

      <section className="section">
        <div className="wrap">
          {failed ? (
            <div className="cat-error">
              <p>
                The product catalogue couldn&apos;t be loaded right now. Please try again
                shortly, or <Link href="/quote/start">tell us what you need</Link> and
                we&apos;ll find it for you.
              </p>
            </div>
          ) : (
            <>
              <p className="cat-terms">{PRICE_TERMS} {LEAD_TIME}</p>
              <CatalogueBrowser items={shown} />
            </>
          )}
        </div>
      </section>

      <SmallFooter note="Product data supplied by Amrod" />
    </>
  );
}
