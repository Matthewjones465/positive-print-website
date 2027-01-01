import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/content";
import { formatEnquiry, logoProblem, parseEnquiry } from "@/lib/enquiry";
import { priceText } from "@/lib/money";
import { priceBook } from "@/lib/supplier-prices";

// Sends an enquiry to the studio's inbox through Resend (https://resend.com).
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY      required. Without it this route answers 503 and the
//                       form keeps the visitor's message and offers WhatsApp
//                       or email instead, so no enquiry is lost silently.
//   ENQUIRY_TO_EMAIL    optional. Where enquiries go. Defaults to the contact
//                       email in Sanity.
//   ENQUIRY_FROM_EMAIL  optional. Defaults to Resend's test sender, which can
//                       only deliver to the address the Resend account was
//                       opened with. Change it once your domain is verified.

const MAX_BODY_BYTES = 4 * 1024 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

// Per server instance, so this slows down a simple script rather than
// stopping a determined one.
const recent = new Map<string, number[]>();

function tooMany(ip: string): boolean {
  const now = Date.now();
  if (recent.size > 1000) recent.clear();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > MAX_PER_WINDOW;
}

function fail(status: number, code: string, message: string, field?: string, more?: { setupNote?: string; itemCode?: string }) {
  return NextResponse.json({ ok: false, code, message, field, ...more }, { status });
}

// Shown under the form on preview builds only, so a setup mistake can be found
// without opening the logs. Never includes an address or the key.
function setupNote(status: number, reason: unknown, to: string): string | undefined {
  if (process.env.VERCEL_ENV !== "preview") return undefined;
  const text = typeof reason === "string" ? reason : "";
  if (/only send testing emails to your own email address/i.test(text)) {
    const same = text.toLowerCase().includes(to.toLowerCase());
    return same
      ? "Resend's test sender refused the recipient, although it is the account's own address."
      : "The Resend account was opened with a different address from the one enquiries go to.";
  }
  return `Resend answered ${status}.`;
}

const NOT_SENT = "We couldn't send this from the website just now.";

// Setup check for preview builds only: says whether the key is there and whether
// Resend recognises it. Sends nothing and never returns the key or an address.
export async function GET() {
  if (process.env.VERCEL_ENV !== "preview") {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ keyPresent: false });

  const shape = {
    keyPresent: true,
    looksLikeResendKey: /^re_[A-Za-z0-9_]+$/.test(apiKey),
    hasStraySpaces: apiKey !== apiKey.trim(),
    customRecipient: Boolean(process.env.ENQUIRY_TO_EMAIL),
    customSender: Boolean(process.env.ENQUIRY_FROM_EMAIL),
  };
  try {
    const res = await fetch("https://api.resend.com/domains", {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const name = await res.json().then((b) => b?.name, () => undefined);
    return NextResponse.json({
      ...shape,
      resendStatus: res.status,
      // A send-only key is refused here with "restricted_api_key", which still
      // means that Resend knows the key.
      resendCode: typeof name === "string" && /^[a-z_]{1,40}$/.test(name) ? name : null,
    });
  } catch {
    return NextResponse.json({ ...shape, resendStatus: null });
  }
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return fail(413, "too_large", "That logo file is too big. Please pick \"I have one, but not with me\" and send it to us afterwards.");
  }

  let form: FormData;
  let input: unknown;
  try {
    form = await request.formData();
    input = JSON.parse(String(form.get("enquiry") ?? "null"));
  } catch {
    return fail(400, "bad_request", "Something went wrong with the form. Please try again.");
  }

  // Hidden field that people never see. Anything in it means a script, or an
  // over-eager autofill, so answer honestly rather than pretend it was sent.
  if (String(form.get("pp_extra") ?? "") !== "") return fail(400, "not_sent", NOT_SENT);

  const parsed = parseEnquiry(input);
  if (!parsed.ok) return fail(400, "invalid", parsed.message, parsed.field, { itemCode: parsed.code });
  const { enquiry } = parsed;

  const logo = form.get("logo");
  const logoFile = logo instanceof File && logo.size > 0 ? logo : null;
  if (logoFile) {
    const problem = logoProblem(logoFile);
    if (problem) return fail(400, "invalid", problem, "logo");
  }
  if (enquiry.logo.choice === "file" && !logoFile) {
    return fail(400, "invalid", "Please choose your logo file, or pick \"I have one, but not with me\".", "logo");
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(ip)) return fail(429, "too_many", NOT_SENT);

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("Enquiry not sent: RESEND_API_KEY is not set in the environment variables.");
    return fail(503, "not_configured", NOT_SENT);
  }

  // Lower case, because Resend's test sender compares it with the address the
  // account was opened with.
  const to = (process.env.ENQUIRY_TO_EMAIL || (await getSiteSettings()).email).trim().toLowerCase();
  const from = process.env.ENQUIRY_FROM_EMAIL || "Positive Print website <onboarding@resend.dev>";
  const logoName = logoFile?.name.replace(/[^\w.\- ]+/g, "_").slice(-100);
  const priceOf = await priceBook();
  const { subject, text } = formatEnquiry(enquiry, logoName, (name) => {
    const price = priceOf(name);
    return price ? `${priceText(price)} each, excl. VAT, branding, setup and delivery` : "on request";
  });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        ...(enquiry.email ? { reply_to: enquiry.email } : {}),
        subject,
        text,
        ...(logoFile
          ? {
              attachments: [
                { filename: logoName, content: Buffer.from(await logoFile.arrayBuffer()).toString("base64") },
              ],
            }
          : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      // Status and Resend's own reason only: never the visitor's details.
      const reason = await res.json().then((b) => b?.message, () => undefined);
      console.error(`Enquiry not sent: Resend answered ${res.status}.`, reason ?? "");
      return fail(502, "send_failed", NOT_SENT, undefined, { setupNote: setupNote(res.status, reason, to) });
    }
  } catch (err) {
    console.error("Enquiry not sent:", err instanceof Error ? err.name : "unknown error");
    return fail(502, "send_failed", NOT_SENT);
  }

  return NextResponse.json({ ok: true });
}
