import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/content";
import SiteHeader from "../SiteHeader";
import SmallFooter from "../SmallFooter";
import QuoteList from "./QuoteList";
import EnquiryForm from "../EnquiryForm";

export const metadata: Metadata = {
  title: "Your quote list",
  description: "Check your list, add your details and ask for one quote.",
  robots: { index: false },
};

export const revalidate = 300;

export default async function QuotePage() {
  const settings = await getSiteSettings();
  return (
    <>
      <SiteHeader />
      <main className="section">
        <div className="wrap quote-wrap">
          <h1 className="display quote-title">Your quote list</h1>
          <QuoteList />
          <section className="quote-details" aria-labelledby="details-title">
            <h2 className="display" id="details-title">Where do we send your quote?</h2>
            <p>No account needed. We&apos;ll come back with scope, timeline and a quote.</p>
            <EnquiryForm email={settings.email} phone={settings.phone} onQuotePage />
          </section>
        </div>
      </main>
      <SmallFooter note="Durban, South Africa" />
    </>
  );
}
