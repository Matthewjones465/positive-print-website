"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuote } from "@/lib/quote-list";
import WhatsAppIcon from "./WhatsAppIcon";

export default function HeaderBar({
  showJournal,
  whatsappHref,
}: {
  showJournal: boolean;
  whatsappHref: string;
}) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const count = useQuote().items.length;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links = [
    { href: "/catalogue", label: "Catalogue" },
    { href: "/#services", label: "Services" },
    ...(showJournal ? [{ href: "/journal", label: "Journal" }] : []),
    { href: "/#about", label: "About" },
    { href: "/#contact", label: "Contact" },
  ];
  const badge = count > 0 && <span className="count-badge">{count}</span>;
  const close = () => setOpen(false);

  return (
    <>
      <div className="topbar">
        <div className="wrap topbar-inner">
          <div className="brand">
            <Link href="/" onClick={close}>
              <Image src="/logo.png" alt="Positive Print & Promotion, home" width={160} height={40} priority />
            </Link>
          </div>
          <nav className="navlinks" aria-label="Main">
            {links.map((l) => (
              <Link href={l.href} key={l.href}>{l.label}</Link>
            ))}
          </nav>
          <div className="topbar-actions">
            <Link className="quote-pill" href="/quote">Quote list{badge}</Link>
            <Link className="cta-pill" href="/quote/start" onClick={close}>Get a quote</Link>
            <button
              type="button"
              ref={menuButton}
              className="menu-button"
              aria-expanded={open}
              aria-controls="phone-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
        <nav className="phone-menu" id="phone-menu" aria-label="Phone menu" hidden={!open}>
          {links.map((l) => (
            <Link href={l.href} key={l.href} onClick={close}>{l.label}</Link>
          ))}
          <Link href="/quote" onClick={close}>Quote list{badge}</Link>
        </nav>
      </div>

      <nav className="phone-bar" aria-label="Quick links">
        <Link href="/catalogue" onClick={close}>Catalogue</Link>
        <Link href="/quote" onClick={close}><span>Quote list{badge}</span></Link>
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </nav>

      <a
        className="whatsapp-float"
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat to us on WhatsApp"
      >
        <WhatsAppIcon size={28} />
      </a>
    </>
  );
}
