import { NextResponse } from "next/server";
import { getAmrodProducts } from "@/lib/amrod";

// Diagnostic endpoint: confirms the supplier feed answers, and how many
// products it holds. This address is open to anyone, so it never returns the
// feed itself. The catalogue page reads the feed on the server instead.
export async function GET() {
  try {
    const products = await getAmrodProducts();
    return NextResponse.json({ ok: true, count: Array.isArray(products) ? products.length : 0 });
  } catch (err) {
    console.error("Amrod product check failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, message: "The supplier feed didn't answer." }, { status: 500 });
  }
}
