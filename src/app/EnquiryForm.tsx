"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { asksForPlace, formatEnquiry, parseEnquiry, type Enquiry } from "@/lib/enquiry";
import { clearQuote, useLogoFile, useQuote } from "@/lib/quote-list";
import { whatsappLink } from "@/lib/contact-links";
import LogoFields from "./LogoFields";

type Problem = { field: string; message: string; code?: string };

export default function EnquiryForm({
  email,
  phone,
  onQuotePage = false,
}: {
  email: string;
  phone: string;
  onQuotePage?: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { items, answers, logo } = useQuote();
  const logoFile = useLogoFile();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [sending, setSending] = useState(false);
  // Set when the site couldn't send: holds the full message, ready to go
  // another way, while everything typed stays in the form.
  const [unsent, setUnsent] = useState<Enquiry | null>(null);
  // Only preview builds send this: why the email setup failed.
  const [setupNote, setSetupNote] = useState<string | null>(null);

  function show(next: Problem) {
    setProblem(next);
    const found =
      next.field === "items"
        ? document.getElementById(`place-${next.code}`)
        : formRef.current?.elements.namedItem(next.field);
    // A group of radio buttons comes back as a list.
    const el = found instanceof RadioNodeList ? found[0] : found;
    if (el instanceof HTMLElement) el.focus();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const data = new FormData(e.currentTarget);
    const parsed = parseEnquiry({
      name: data.get("name"),
      company: data.get("company"),
      email: data.get("email"),
      phone: data.get("phone"),
      brief: data.get("brief"),
      ...(answers ?? {}),
      logo,
      items,
    });
    setUnsent(null);
    setSetupNote(null);
    if (!parsed.ok) return show(parsed);

    const body = new FormData();
    if (logo.choice === "file") {
      if (!logoFile) {
        return show({
          field: "logo",
          message: "Please choose your logo file, or pick \"I have one, but not with me\".",
        });
      }
      body.set("logo", logoFile);
    }
    body.set("enquiry", JSON.stringify(parsed.enquiry));
    body.set("pp_extra", String(data.get("pp_extra") ?? ""));

    setProblem(null);
    setSending(true);
    try {
      const res = await fetch("/api/enquiry", { method: "POST", body });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.ok) {
        clearQuote();
        router.push("/quote/sent");
        return;
      }
      if (result?.code === "invalid" || result?.code === "too_large") {
        show({ field: result.field ?? "logo", message: result.message, code: result.itemCode });
      } else {
        setUnsent(parsed.enquiry);
        setSetupNote(typeof result?.setupNote === "string" ? result.setupNote : null);
      }
    } catch {
      setUnsent(parsed.enquiry);
    }
    setSending(false);
  }

  const message = unsent ? formatEnquiry(unsent) : null;
  const bad = (field: string) =>
    problem?.field === field ? { "aria-invalid": true, "aria-describedby": "cf-problem" } : {};

  return (
    <form className="form-card" ref={formRef} onSubmit={handleSubmit} noValidate>
      {!onQuotePage && items.length > 0 && (
        <p className="form-note">
          Your quote list ({items.length} {items.length === 1 ? "item" : "items"}) goes with this.{" "}
          <Link href="/quote">Check the list</Link>
        </p>
      )}
      <div className="field-row">
        <div className="field">
          <label className="f-label" htmlFor="cf-name">Name</label>
          <input type="text" id="cf-name" name="name" autoComplete="name" maxLength={120} {...bad("name")} />
        </div>
        <div className="field">
          <label className="f-label" htmlFor="cf-company">Company (optional)</label>
          <input type="text" id="cf-company" name="company" autoComplete="organization" maxLength={160} />
        </div>
      </div>
      <p className="form-note">Add an email address or a phone number. One is enough.</p>
      <div className="field-row">
        <div className="field">
          <label className="f-label" htmlFor="cf-email">Email</label>
          <input type="email" id="cf-email" name="email" autoComplete="email" maxLength={200} {...bad("email")} />
        </div>
        <div className="field">
          <label className="f-label" htmlFor="cf-phone">Phone or WhatsApp</label>
          <input type="tel" id="cf-phone" name="phone" autoComplete="tel" maxLength={40} {...bad("phone")} />
        </div>
      </div>
      <div className="field">
        <label className="f-label" htmlFor="cf-brief">
          {onQuotePage ? "Anything else we should know?" : "What do you need?"}
        </label>
        <textarea
          id="cf-brief"
          name="brief"
          maxLength={5000}
          placeholder="Sizes, colours, delivery town, or the idea in a few words"
          {...bad("brief")}
        />
      </div>
      <LogoFields
        askPlace={items.length === 0 && asksForPlace(answers?.need ?? "")}
        problemField={problem?.field}
        problemId="cf-problem"
      />
      <div className="form-extra" aria-hidden="true">
        <input type="text" name="pp_extra" tabIndex={-1} autoComplete="off" />
      </div>

      {problem && (
        <p className="form-problem" id="cf-problem" role="alert">
          {problem.message}
          {problem.field === "items" && !onQuotePage && <> <Link href="/quote">Open your list</Link></>}
        </p>
      )}
      {message && (
        <div className="form-unsent" role="alert">
          <p>
            <strong>We couldn&apos;t send this from the website just now.</strong> Nothing you typed is lost. Send
            it one of these ways, or try the button again.
          </p>
          {setupNote && <p>Setup note, preview only: {setupNote}</p>}
          <div className="form-unsent-actions">
            <a
              className="btn-plain"
              href={whatsappLink(phone, `${message.subject}\n\n${message.text}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Send on WhatsApp
            </a>
            <a
              className="btn-plain"
              href={`mailto:${email}?subject=${encodeURIComponent(message.subject)}&body=${encodeURIComponent(
                message.text
              )}`}
            >
              Send by email
            </a>
          </div>
        </div>
      )}

      <button type="submit" className="btn-primary" disabled={sending}>
        {sending ? "Sending…" : onQuotePage ? "Ask for this quote" : "Send enquiry"}
      </button>
    </form>
  );
}
