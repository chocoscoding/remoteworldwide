import { NextResponse, type NextRequest } from "next/server";

// The visitor's country as Vercel's edge read it from their IP (`x-vercel-ip-country`), only to
// pre-pick the country on the sign-up form and the country pop-up; they still choose. Nothing is
// stored. Locally there is no such header, so it answers null.
export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const raw = request.headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
  const country = /^[A-Z]{2}$/.test(raw) && raw !== "XX" ? raw : null;
  return NextResponse.json({ country }, { headers: { "Cache-Control": "private, no-store" } });
}
