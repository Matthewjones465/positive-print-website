import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/lib/content";
import SiteHeader from "../../SiteHeader";
import SmallFooter from "../../SmallFooter";

export const metadata: Metadata = {
  title: "Request sent",
  robots: { index: false },
};

export const revalidate = 300;

export default async function SentPage() {
  const { phone } = await getSiteSettings();
  return (
    <>
      <SiteHeader />
      <main className="section">
        <div className="wrap quote-wrap">
          <h1 className="display quote-title">Thanks. Your request is on its way to us.</h1>
          <p className="start-summary">
            We&apos;ll come back with scope, timeline and a quote. If it&apos;s urgent, call{" "}
            <a href={`tel:${phone.replace(/\s+/g, "")}`}>{phone}</a>.
          </p>
          <div className="quote-buttons">
            <Link className="btn-plain" href="/catalogue">Keep browsing</Link>
            <Link className="btn-plain" href="/">Back to the homepage</Link>
          </div>
        </div>
      </main>
      <SmallFooter note="Durban, South Africa" />
    </>
  );
}
