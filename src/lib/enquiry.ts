// Shared by the enquiry form (browser) and /api/enquiry (server), so both
// apply the same rules and a visitor sees the same message either way.
// Plain functions only: no secrets and no browser APIs in here.

import { NEEDS } from "./needs";

export const BRANDING_OPTIONS = [
  "Not sure, please advise",
  "Embroidery",
  "Print",
  "Laser engraving",
  "No branding",
];

// Where the logo goes on an item. The last one is the way through for
// someone who doesn't know yet, so nobody gets stuck on the question.
export const PLACES = [
  "Left chest",
  "Right chest",
  "Centre front",
  "Back",
  "Sleeve",
  "Front of the item",
  "One side",
  "Both sides",
  "All over or wrapped around",
  "Somewhere else (I'll describe it)",
  "Not sure, please advise",
];
// For a request with no products on it.
export const JOB_PLACES = ["Not on a product", ...PLACES];

export const LOGO_CHOICES = [
  { id: "file", label: "I'll upload my logo" },
  { id: "later", label: "I have one, but not with me" },
  { id: "design", label: "I need a logo designed" },
  { id: "none", label: "No branding needed" },
] as const;
export type LogoChoice = (typeof LOGO_CHOICES)[number]["id"];
export type LogoDetails = { choice: LogoChoice | ""; colours: string; place: string };
export const NO_LOGO_DETAILS: LogoDetails = { choice: "", colours: "", place: "" };
export const COLOURS_NOT_SURE = "Not sure, please check my logo";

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
  place: string; // "" until they choose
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
  logo: LogoDetails;
  items: EnquiryItem[];
};

export type ProblemField =
  | "name"
  | "email"
  | "phone"
  | "brief"
  | "form"
  | "logo"
  | "logoChoice"
  | "logoColours"
  | "logoPlace"
  | "items";

export type ParseResult =
  | { ok: true; enquiry: Enquiry }
  | { ok: false; field: ProblemField; message: string; code?: string };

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
  const place = line(v.place, 60);
  return {
    code,
    name,
    qty: cleanQty(v.qty),
    branding: BRANDING_OPTIONS.includes(branding) ? branding : BRANDING_OPTIONS[0],
    place: PLACES.includes(place) ? place : "",
  };
}

export function cleanLogo(value: unknown): LogoDetails {
  if (!value || typeof value !== "object") return NO_LOGO_DETAILS;
  const v = value as Record<string, unknown>;
  const place = line(v.place, 60);
  return {
    choice: LOGO_CHOICES.find((c) => c.id === v.choice)?.id ?? "",
    colours: line(v.colours, 160),
    place: JOB_PLACES.includes(place) ? place : "",
  };
}

// Events and media jobs have no item for a logo to go on.
export function asksForPlace(need: string): boolean {
  return NEEDS.find((n) => n.title === need)?.onProduct ?? true;
}

export function asksForColours(choice: LogoDetails["choice"]): boolean {
  return choice === "file" || choice === "later";
}

// The logo questions, apart from the file itself, which only the form and the
// server can see. Used by the questions page and by every enquiry.
export function logoQuestion(
  logo: LogoDetails,
  needsPlace: boolean
): { field: ProblemField; message: string } | null {
  if (!logo.choice) {
    return {
      field: "logoChoice",
      message: "Please tell us about your logo. If you don't have it with you, just pick that.",
    };
  }
  if (asksForColours(logo.choice) && !logo.colours) {
    return { field: "logoColours", message: "Please add your logo's colours, or tap \"I'm not sure\"." };
  }
  if (needsPlace && logo.choice !== "none" && !logo.place) {
    return {
      field: "logoPlace",
      message: "Please choose where your logo goes. \"Not sure, please advise\" is fine.",
    };
  }
  return null;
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
    logo: cleanLogo(v.logo),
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

  const count = enquiry.items.length;
  const asked = logoQuestion(enquiry.logo, count === 0 && asksForPlace(enquiry.need));
  if (asked) return { ok: false, ...asked };
  const unplaced =
    enquiry.logo.choice === "none"
      ? undefined
      : enquiry.items.find((i) => i.branding !== "No branding" && !i.place);
  if (unplaced) {
    return {
      ok: false,
      field: "items",
      code: unplaced.code,
      message: `Please choose where your logo goes on "${unplaced.name}". "Not sure, please advise" is fine.`,
    };
  }
  return { ok: true, enquiry };
}

export function formatEnquiry(
  e: Enquiry,
  logoName?: string,
  priceOf?: (name: string) => string // server only: the website price, for the studio
): { subject: string; text: string } {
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

  const { choice, colours, place } = e.logo;
  const logoLines = [
    choice === "file" && `Logo: ${logoName ? `attached (${logoName})` : "they have the file, but it is not attached to this message"}`,
    choice === "later" && "Logo: they have one and still need to send it",
    choice === "design" && "Logo: they need one designed",
    choice === "none" && "Logo: no branding needed",
    asksForColours(choice) && colours && `Logo colours: ${colours}`,
    !count && choice !== "none" && place && `Where the logo goes: ${place}`,
  ].filter(Boolean);
  if (logoLines.length) blocks.push(logoLines.join("\n"));

  if (count) {
    blocks.push(
      [
        "Quote list:",
        ...e.items.map((i, n) => {
          const branded = choice !== "none" && i.branding !== "No branding";
          return [
            `${n + 1}. ${i.name} (${i.code})`,
            `   Quantity: ${i.qty ?? "not given"}`,
            `   Branding: ${branded ? i.branding : "No branding"}`,
            priceOf && `   Website price: ${priceOf(i.name)}`,
            branded && `   Where the logo goes: ${i.place || "not given"}`,
          ]
            .filter(Boolean)
            .join("\n");
        }),
      ].join("\n")
    );
  }

  if (e.brief) blocks.push(`In their words:\n${e.brief}`);

  return { subject, text: blocks.join("\n\n") };
}

export function logoProblem(file: { name: string; size: number }): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!LOGO_EXTENSIONS.includes(ext)) {
    return "Please use a PDF, PNG, JPG, SVG, AI or EPS file for the logo.";
  }
  if (file.size > MAX_LOGO_BYTES) {
    return "That logo file is over 3 MB. Please pick \"I have one, but not with me\" and we'll ask for it afterwards.";
  }
  return null;
}
