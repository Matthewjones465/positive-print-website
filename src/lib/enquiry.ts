// Shared by the enquiry form (browser) and /api/enquiry (server), so both
// apply the same rules and a visitor sees the same message either way.
// Plain functions only: no secrets and no browser APIs in here.

export const BRANDING_OPTIONS = [
  "Not sure, please advise",
  "Embroidery",
  "Print",
  "Laser engraving",
  "No branding",
];

export const MAX_ITEMS = 50;
export const MAX_QTY = 1_000_000;
// Vercel refuses request bodies over about 4.5 MB, so stay well inside it.
export const MAX_LOGO_BYTES = 3 * 1024 * 1024;
export const LOGO_EXTENSIONS = ["pdf", "png", "jpg", "jpeg", "svg", "ai", "eps"];

export type EnquiryItem = {
  code: string;
  name: string;
  qty: number | null;
  branding: string;
};

export type Enquiry = {
  name: string;
  company: string;
  email: string;
  phone: string;
  brief: string;
  need: string;
  size: string;
  when: string;
  items: EnquiryItem[];
};

export type ParseResult =
  | { ok: true; enquiry: Enquiry }
  | { ok: false; field: "name" | "email" | "phone" | "brief" | "form"; message: string };

// Single-line fields: control characters and line breaks are removed so
// nobody can add extra lines to the email subject or its summary.
function line(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function paragraph(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ")
    .trim()
    .slice(0, max);
}

export function cleanQty(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.min(Math.floor(n), MAX_QTY);
}

export function cleanItem(value: unknown): EnquiryItem | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const code = line(v.code, 60);
  const name = line(v.name, 200);
  if (!code || !name) return null;
  const branding = line(v.branding, 60);
  return {
    code,
    name,
    qty: cleanQty(v.qty),
    branding: BRANDING_OPTIONS.includes(branding) ? branding : BRANDING_OPTIONS[0],
  };
}

export function parseEnquiry(input: unknown): ParseResult {
  if (!input || typeof input !== "object") {
    return { ok: false, field: "form", message: "Something went wrong with the form. Please try again." };
  }
  const v = input as Record<string, unknown>;
  const enquiry: Enquiry = {
    name: line(v.name, 120),
    company: line(v.company, 160),
    email: line(v.email, 200),
    phone: line(v.phone, 40),
    brief: paragraph(v.brief, 5000),
    need: line(v.need, 80),
    size: line(v.size, 40),
    when: line(v.when, 40),
    items: (Array.isArray(v.items) ? v.items : [])
      .slice(0, MAX_ITEMS)
      .map(cleanItem)
      .filter((i): i is EnquiryItem => i !== null),
  };

  if (!enquiry.name) return { ok: false, field: "name", message: "Please add your name." };
  if (!enquiry.email && !enquiry.phone) {
    return {
      ok: false,
      field: "email",
      message: "Please add an email address or a phone number, so we can reply.",
    };
  }
  if (enquiry.email && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(enquiry.email)) {
    return { ok: false, field: "email", message: "Please check the email address." };
  }
  if (enquiry.phone && enquiry.phone.replace(/\D/g, "").length < 9) {
    return { ok: false, field: "phone", message: "Please check the phone number." };
  }
  if (!enquiry.brief && enquiry.items.length === 0 && !enquiry.need) {
    return { ok: false, field: "brief", message: "Please tell us what you need, in a few words." };
  }
  return { ok: true, enquiry };
}

export function formatEnquiry(e: Enquiry, logoName?: string): { subject: string; text: string } {
  const count = e.items.length;
  const subject = `Quote request from ${e.name}${e.company ? ` (${e.company})` : ""}${
    count ? `: ${count} item${count === 1 ? "" : "s"}` : ""
  }`;

  const blocks: string[] = [
    [
      `Name: ${e.name}`,
      e.company && `Company: ${e.company}`,
      e.email && `Email: ${e.email}`,
      e.phone && `Phone or WhatsApp: ${e.phone}`,
    ]
      .filter(Boolean)
      .join("\n"),
  ];

  const answers = [
    e.need && `Looking for: ${e.need}`,
    e.size && `How many or how big: ${e.size}`,
    e.when && `When: ${e.when}`,
  ].filter(Boolean);
  if (answers.length) blocks.push(answers.join("\n"));

  if (count) {
    blocks.push(
      [
        "Quote list:",
        ...e.items.map(
          (i, n) =>
            `${n + 1}. ${i.name} (${i.code})\n   Quantity: ${i.qty ?? "not given"}\n   Branding: ${i.branding}`
        ),
      ].join("\n")
    );
  }

  if (e.brief) blocks.push(`In their words:\n${e.brief}`);
  if (logoName) blocks.push(`Logo: ${logoName}`);

  return { subject, text: blocks.join("\n\n") };
}

export function logoProblem(file: { name: string; size: number }): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!LOGO_EXTENSIONS.includes(ext)) {
    return "Please use a PDF, PNG, JPG, SVG, AI or EPS file for the logo.";
  }
  if (file.size > MAX_LOGO_BYTES) {
    return "That logo file is over 3 MB. Please send the request without it, and we'll ask for it afterwards.";
  }
  return null;
}
