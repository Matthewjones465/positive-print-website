import {
  getSiteSettings,
  getPortfolioItems,
  getClientLogos,
  getJournalPosts,
} from "@/lib/content";
import { getInstagramPosts } from "@/lib/instagram";
import Image from "next/image";
import Link from "next/link";
import { NEEDS } from "@/lib/needs";
import { whatsappLink } from "@/lib/contact-links";
import SiteHeader from "./SiteHeader";
import WhatsAppIcon from "./WhatsAppIcon";
import Reveal from "./Reveal";
import EnquiryForm from "./EnquiryForm";
import ServicePillars from "./ServicePillars";
import InstagramShowcase from "./InstagramShowcase";
import FAQAccordion from "./FAQAccordion";
import { PortableText } from "@portabletext/react";

export const revalidate = 300;

export const metadata = {
  title: "Positive Print & Promotion — Branding, Apparel & Promotional Print in Durban",
  description:
    "Durban-based branding studio delivering apparel branding, signage, packaging, promotional products and print — 100% Woman-owned, BEE Level 2. Get a quote today.",
  alternates: {
    canonical: "/",
  },
};

const PORTFOLIO_FALLBACK_CLASS = ["p1", "p2", "p3", "p4", "p5", "p6"];

const FAQ_ITEMS = [
  {
    question: "What's the typical turnaround for a print or apparel run?",
    answer:
      "Most standard runs (apparel branding, signage, print collateral) are 5–10 working days from approved artwork, depending on quantity and finishing. Rush turnaround is available — just flag it in your brief.",
  },
  {
    question: "Do you handle both design and production?",
    answer:
      "Yes — artwork and production happen under one roof: design, print, embroidery, signage and packaging are all coordinated by the same studio, so nothing gets lost between suppliers.",
  },
  {
    question: "Can I order promotional products directly?",
    answer:
      "Yes — browse the full live catalogue, add what you need to your quote list, and send it to us once. We come back with one quote for everything.",
  },
  {
    question: "Do you work with brands outside Durban?",
    answer:
      "Definitely. While the studio is based in Durban, we ship nationally and regularly run projects for clients across South Africa.",
  },
];

function splitHeadline(headline: string) {
  const idx = headline.indexOf("|");
  if (idx === -1) return { before: headline, emphasis: "" };
  return { before: headline.slice(0, idx), emphasis: headline.slice(idx + 1) };
}

export default async function Home() {
  const [settings, portfolio, clients, journalPosts, instagramPosts] = await Promise.all([
    getSiteSettings(),
    getPortfolioItems(),
    getClientLogos(),
    getJournalPosts(),
    getInstagramPosts(),
  ]);

  const { before, emphasis } = splitHeadline(settings.heroHeadline);
  const instagramHandle = settings.instagramHandle.replace(/^@/, "");
  const whatsappHref = whatsappLink(settings.phone);
  const hasJournalPosts = journalPosts.length > 0 || instagramPosts.length > 0;
  const journalPreviewImages = instagramPosts
    .map((p) => p.mediaUrl ?? p.thumbnailUrl)
    .filter((url): url is string => Boolean(url))
    .slice(0, 3);

  const instagramShowcasePosts = instagramPosts.map((p) => ({
    id: p.id,
    imageUrl: p.mediaUrl ?? p.thumbnailUrl,
    permalink: p.permalink,
    caption: p.caption,
  }));

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "Positive Print & Promotion",
    description: settings.heroSubtext,
    url: "https://www.positivepp.co.za",
    telephone: settings.phone,
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.studioAddress,
      addressLocality: "Durban",
      addressRegion: "KwaZulu-Natal",
      addressCountry: "ZA",
    },
    areaServed: ["Durban", "Umhlanga", "Ballito", "KwaZulu-Natal", "South Africa"],
    sameAs: [`https://www.instagram.com/${instagramHandle}`],
    priceRange: "$$",
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
      />
      <SiteHeader />

      {/* ---- hero ---- */}
      <header className="hero">
        <div className="hero-media" aria-hidden="true">
          <Image
            src="/images/hero/hero.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            style={{ objectFit: "cover" }}
          />
        </div>
        <div className="wrap">
          <span className="hero-tag">{settings.heroTag}</span>
          <h1 className="display">
            {before}
            {emphasis && <em>{emphasis}</em>}
          </h1>
          <p className="hero-sub">{settings.heroSubtext}</p>
          <div className="hero-actions">
            <Link className="seg-btn" href="/quote/start">
              <span className="seg-icon">→</span>
              <span className="seg-label">Get a quote</span>
            </Link>
            <Link className="seg-btn seg-btn-light" href="/catalogue">
              <span className="seg-icon">→</span>
              <span className="seg-label">Browse products</span>
            </Link>
          </div>
          <div className="hero-badges">
            <div className="hero-badge"><span className="swatch"></span>100% Woman-owned</div>
            <div className="hero-badge"><span className="swatch"></span>BEE Level 2</div>
            <div className="hero-badge"><span className="swatch"></span>One studio, four disciplines</div>
          </div>
        </div>
      </header>

      {/* ---- what do you need: the quickest way into a quote ---- */}
      <section className="section need-section" aria-labelledby="need-title">
        <div className="wrap">
          <h2 className="display" id="need-title">What do you need?</h2>
          <p>Pick one, answer two quick questions, and we&apos;ll take it from there.</p>
          <div className="need-grid">
            {NEEDS.map((n) => (
              <Link className="need-tile" key={n.id} href={`/quote/start?need=${n.id}`}>
                {n.title}
                <small>{n.hint}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---- about ---- */}
      <section className="section" id="about">
        <div className="wrap about-grid">
          <Reveal>
            <span className="eyebrow-mark">About us</span>
            <h2 className="display" style={{ fontSize: "clamp(1.6rem,3.4vw,2.4rem)", maxWidth: "24ch", marginBottom: "28px" }}>
              {settings.aboutHeadline}
            </h2>
            <div style={{ maxWidth: "62ch", fontSize: "1.05rem", lineHeight: 1.6, color: "var(--ink-soft)" }}>
              {settings.aboutBody ? (
                <PortableText value={settings.aboutBody} />
              ) : (
                <p>
                  Positive Print &amp; Promotion exists to prove that{" "}
                  <strong style={{ color: "var(--ink)" }}>bold branding and principled ownership aren&apos;t a trade-off.</strong>{" "}
                  We&apos;re a 100% Woman-owned, BEE Level 2 studio built on the belief
                  that the people shaping South African brands should reflect the country they&apos;re
                  building them in — apparel, signage, packaging and promotional print, all moving
                  through one coordinated studio from first sketch to final delivery.
                </p>
              )}
            </div>
            <div style={{ marginTop: "32px" }}>
              <a className="seg-btn" href="#services">
                <span className="seg-icon">↗</span>
                <span className="seg-label">Learn more</span>
              </a>
            </div>
          </Reveal>
          <div className="about-media" role="img" aria-label="Inside the Positive Print & Promotion studio">
            <Image
              src="/images/about/about.jpg"
              alt=""
              fill
              sizes="(max-width: 860px) 100vw, 45vw"
              style={{ objectFit: "cover" }}
            />
          </div>
        </div>
      </section>

      {/* ---- full-bleed statement (placeholder for real studio/event photography) ---- */}
      <section className="statement">
        <div className="statement-media" aria-hidden="true" />
        <div className="wrap statement-content">
          <Reveal>
            <h2>From concept to scaled rollout — every pixel and print run serves a purpose.</h2>
          </Reveal>
        </div>
      </section>

      {/* ---- clients strip ---- */}
      <section className="section cap-section clients-section" style={{ paddingBlock: "clamp(32px,5vw,56px)" }}>
        <Reveal>
          <div className="wrap">
            <span className="eyebrow-mark">Trusted by</span>
          </div>
          <div className="clients-marquee">
            <div className="clients-track">
              {[...clients, ...clients].map((c, i) =>
                c.logoUrl ? (
                  <Image
                    key={`${c._id}-${i}`}
                    className="client-chip"
                    src={c.logoUrl}
                    alt={c.name}
                    width={160}
                    height={64}
                    style={{ width: "auto", height: "64px" }}
                  />
                ) : (
                  <span
                    className="client-chip client-chip-text"
                    key={`${c._id}-${i}`}
                  >
                    {c.name}
                  </span>
                )
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---- portfolio / selected work ---- */}
      <section className="section" id="services">
        <div className="wrap">
          <Reveal>
            <span className="eyebrow-mark">What we do</span>
            <h2 className="display" style={{ fontSize: "clamp(1.8rem,4vw,2.8rem)", marginBottom: "16px", maxWidth: "22ch" }}>
              Four disciplines. One studio. Zero handoffs.
            </h2>
            <p style={{ maxWidth: "62ch", color: "var(--ink-soft)", fontSize: "1.02rem", lineHeight: 1.6, marginBottom: "40px" }}>
              Positive Print & Promotion runs as a single coordinated studio across print, brand, media and live activation — so a project never gets lost between suppliers.
            </p>
          </Reveal>
          <ServicePillars />
        </div>
      </section>

      <section className="section" id="portfolio">
        <div className="wrap">
          <Reveal>
            <span className="eyebrow-mark">By discipline</span>
            <h2 className="display" style={{ fontSize: "clamp(1.8rem,4vw,2.8rem)", marginBottom: "40px", maxWidth: "18ch" }}>
              Shaping bold ideas into absolute print precision.
            </h2>
          </Reveal>
          <div className="portfolio-grid">
            {portfolio.map((p, i) => (
              <Reveal className="p-card-wrap" delayMs={i * 70} key={p._id}>
                <div
                  className={`p-card ${p.imageUrl ? "" : PORTFOLIO_FALLBACK_CLASS[i % PORTFOLIO_FALLBACK_CLASS.length]}`}
                >
                  {p.imageUrl && (
                    <Image
                      src={p.imageUrl}
                      alt={`${p.title} — ${p.category}`}
                      fill
                      sizes="(max-width: 800px) 100vw, 33vw"
                      style={{ objectFit: "cover", zIndex: -1 }}
                    />
                  )}
                  <span className="p-glow" aria-hidden="true" />
                  <div className="p-tag">{String(i + 1).padStart(2, "0")} — {p.category}</div>
                  <h3>{p.title}</h3>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>


      {/* ---- catalogue / journal panels ---- */}
      <section className="section" id="catalogue">
        <div className="wrap">
          <Reveal>
            <span className="eyebrow-mark">Promotional products</span>
            <h2 className="display" style={{ fontSize: "clamp(1.8rem,4vw,2.8rem)", marginBottom: "40px" }}>
              Browse &amp; order promo products
            </h2>
          </Reveal>
          <div className={hasJournalPosts ? "phase-grid" : "phase-grid phase-grid-single"}>
            <a className="phase-card" href="/catalogue" style={{ textDecoration: "none", color: "inherit", display: "block" }}>
              <span className="phase-kicker">Live now</span>
              <h3>Product catalogue</h3>
              <p>Scroll through promotional products by category, build a quote list, and send it once — live from our supplier feed.</p>
              <div className="phase-mock">
                {["catalogue-1", "catalogue-2", "catalogue-3"].map((name) => (
                  <div className="sw has-img" key={name}>
                    <Image
                      src={`/images/services/${name}.jpg`}
                      alt="Promotional products from our catalogue"
                      fill
                      sizes="(max-width: 700px) 33vw, 160px"
                      style={{ objectFit: "cover" }}
                    />
                  </div>
                ))}
              </div>
              <div className="note">Browse the full catalogue →</div>
            </a>
            {hasJournalPosts && (
              <Link
                className="phase-card"
                id="journal"
                href="/journal"
                style={{ textDecoration: "none", color: "inherit", display: "block" }}
              >
                <span className="phase-kicker">Live now</span>
                <h3>Studio journal</h3>
                <p>
                  Behind-the-scenes notes from live activations, brand launches, and print runs — a running record of the work we do for clients across events, marketing, branding, and promotional print. Straight from the floor, straight from our Instagram.
                </p>
                <div className="phase-mock">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className={journalPreviewImages[i] ? "sw has-img" : "sw"}
                    >
                      {journalPreviewImages[i] && (
                        <Image
                          src={journalPreviewImages[i]}
                          alt="Recent post from our Instagram"
                          fill
                          sizes="(max-width: 700px) 33vw, 160px"
                          style={{ objectFit: "cover" }}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div className="note">Read the journal →</div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ---- instagram showcase: proof of work, straight from the feed ---- */}
      {instagramShowcasePosts.length > 0 && (
        <section className="section">
          <div className="wrap">
            <Reveal>
              <span className="eyebrow-mark">Straight from the floor</span>
              <h2 className="display" style={{ fontSize: "clamp(1.8rem,4vw,2.8rem)", marginBottom: "16px", maxWidth: "20ch" }}>
                Our work, as it happens.
              </h2>
              <p style={{ maxWidth: "62ch", color: "var(--ink-soft)", fontSize: "1.02rem", lineHeight: 1.6, marginBottom: "36px" }}>
                No staged portfolio — this is the real feed from our studio floor, activations, and client work in progress.
              </p>
            </Reveal>
            <InstagramShowcase posts={instagramShowcasePosts} handle={instagramHandle} />
            <div style={{ marginTop: "28px" }}>
              <a className="seg-btn seg-btn-light" href={`https://www.instagram.com/${instagramHandle}`} target="_blank" rel="noopener noreferrer">
                <span className="seg-icon">↗</span>
                <span className="seg-label">Follow @{instagramHandle}</span>
              </a>
            </div>
          </div>
        </section>
      )}

      {/* ---- FAQ ---- */}
      <section className="section faq-section">
        <div className="wrap" style={{ maxWidth: "760px" }}>
          <Reveal>
            <div className="faq-intro">
              <span className="eyebrow-mark">Questions &amp; answers</span>
              <h2 className="display" style={{ fontSize: "clamp(1.6rem,3.4vw,2.2rem)" }}>Have more questions?</h2>
            </div>
            <div className="faq-contact">
              <a href={`tel:${settings.phone.replace(/\s+/g, "")}`}>
                <span className="ico">☎</span>{settings.phone}
              </a>
              <a href={`mailto:${settings.email}`}>
                <span className="ico">✉</span>{settings.email}
              </a>
            </div>
            <FAQAccordion items={FAQ_ITEMS} />
          </Reveal>
        </div>
      </section>

      {/* ---- contact / CTA ---- */}
      <section className="section cta-section" id="contact">
        <div className="wrap">
          <span className="eyebrow-mark" style={{ color: "var(--accent)" }}>Start a job</span>
          <h2 className="display">Tell us what<br />you&apos;re dreaming up</h2>
          <p className="lede">Send a brief or just a rough idea — we&apos;ll come back with scope, timeline and a quote.</p>
          <div className="cta-grid">
            <div>
              <div className="contact-facts">
                <div className="row"><span className="k">Phone</span><span className="v"><a href={`tel:${settings.phone.replace(/\s+/g, "")}`}>{settings.phone}</a></span></div>
                <div className="row"><span className="k">Email</span><span className="v"><a href={`mailto:${settings.email}`}>{settings.email}</a></span></div>
                <div className="row"><span className="k">Studio</span><span className="v">{settings.studioAddress}</span></div>
              </div>
              <div className="social-row">
                <a className="social-chip" href={`https://www.instagram.com/${instagramHandle}`} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                  <span className="social-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
                    </svg>
                  </span>
                  <span>@{instagramHandle}</span>
                </a>
                <a className="social-chip social-chip-whatsapp" href={whatsappHref} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                  <span className="social-icon social-icon-whatsapp" aria-hidden="true">
                    <WhatsAppIcon size={18} />
                  </span>
                  <span>WhatsApp us</span>
                </a>
              </div>
            </div>
            <EnquiryForm email={settings.email} phone={settings.phone} />
          </div>
        </div>
      </section>

      {/* ---- expanded footer ---- */}
      <footer className="footer-expanded">
        <div className="wrap">
          <div className="footer-cols">
            <div className="footer-col">
              <div className="footer-col-label">01 / Quick links</div>
              <Link href="/catalogue">Catalogue</Link>
              <Link href="/quote/start">Get a quote</Link>
              {hasJournalPosts && <Link href="/journal">Journal</Link>}
              <a href="#about">About</a>
            </div>
            <div className="footer-col">
              <div className="footer-col-label">02 / Contact</div>
              <a href={`mailto:${settings.email}`}>{settings.email}</a>
              <p>{settings.studioAddress}</p>
              <a href={`tel:${settings.phone.replace(/\s+/g, "")}`}>{settings.phone}</a>
            </div>
            <div className="footer-col">
              <div className="footer-col-label">03 / Socials</div>
              <a
                className="footer-social"
                href={`https://www.instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="social-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <span>Instagram — @{instagramHandle}</span>
              </a>
              <a
                className="footer-social"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{ marginTop: "10px" }}
              >
                <span className="social-icon social-icon-whatsapp" aria-hidden="true">
                  <WhatsAppIcon size={16} />
                </span>
                <span>WhatsApp us</span>
              </a>
            </div>
          </div>
          <div className="footer-wordmark">
            <span className="word">If you can dream it, we can do it.</span>
            <span className="meta">© {new Date().getFullYear()} Positive Print &amp; Promotion — Durban, South Africa</span>
          </div>
        </div>
      </footer>
    </>
  );
}
