import { NextResponse, type NextRequest } from "next/server";
import { BackendError, backend } from "@/app/lib/backend";

// "Where did you hear about us?" answered from a mail: the page a tapped answer opens
// (/mail/heard-from) posts here, and the backend checks the mail's signed link. No session.

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  try {
    const data = await backend<{ choice: string; other: string | null }>("/mail/heard-from", {
      method: "POST",
      body: { s: body?.s, t: body?.t, choice: body?.choice, other: body?.other },
    });
    return NextResponse.json({ data });
  } catch (error) {
    const status = error instanceof BackendError ? error.status : 502;
    return NextResponse.json({ message: status === 400 && error instanceof Error ? error.message : "That didn't save. Try again in a moment." }, { status });
  }
}
