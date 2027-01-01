import type { Metadata } from "next";
import { findNeed } from "@/lib/needs";
import { getSiteSettings } from "@/lib/content";
import { whatsappLink } from "@/lib/contact-links";
import SiteHeader from "../../SiteHeader";
import SmallFooter from "../../SmallFooter";
import QuoteStart from "./QuoteStart";

export const metadata: Metadata = {
  title: "Get a quote",
  description:
    "Three quick questions to start a quote for uniforms, promotional products, signage, print, events or design in Durban and across South Africa.",
  alternates: { canonical: "/quote/start" },
};

export default async function QuoteStartPage({
  searchParams,
}: {
  searchParams: Promise<{ need?: string | string[] }>;
}) {
  const [{ need }, settings] = await Promise.all([searchParams, getSiteSettings()]);
  const first = findNeed(typeof need === "string" ? need : null)?.id ?? null;
  return (
    <>
      <SiteHeader />
      <main className="section">
        <div className="wrap quote-wrap">
          {/* key: a new ?need= starts the questions again */}
          <QuoteStart key={first ?? "none"} firstNeed={first} whatsappHref={whatsappLink(settings.phone)} />
        </div>
      </main>
      <SmallFooter note="Durban, South Africa" />
    </>
  );
}
