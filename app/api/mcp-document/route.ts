import { createHmac, timingSafeEqual } from "node:crypto";
import { builtResumeFile, loadBuiltResume } from "@/app/lib/print/documents";

export async function POST(request: Request) {
  const key = process.env.RWW_DOCUMENT_SECRET;
  const raw = await request.text();
  const sig = Buffer.from(request.headers.get("x-document-signature") || "", "hex");
  if (!key || key.length < 32 || sig.length !== 32 || !timingSafeEqual(sig, createHmac("sha256", key).update(raw).digest()))
    return new Response(null, { status: 403 });
  const { userId, id, at, role, achievement, policy } = JSON.parse(raw);
  if (!Number.isFinite(at) || Math.abs(Date.now() - at) > 60000) return new Response(null, { status: 403 });
  const doc = await loadBuiltResume(userId, id);
  if (!doc) return new Response(null, { status: 404 });

  // Work on a single in-memory snapshot. Never mutate the saved original.
  const original = doc.content.summary;
  if (policy !== "unchanged") {
    const terms = new Set<string>(role.toLowerCase().match(/[\p{L}\d+#]+/gu));
    const score = (line: string) => (line.toLowerCase().match(/[\p{L}\d+#]+/gu) || []).filter((word) => terms.has(word)).length;
    for (const job of doc.content.experience) job.bullets.sort((a, b) => score(b) - score(a));
    if (achievement && !original.includes(achievement)) doc.content.summary = [original, achievement].filter(Boolean).join(" ");
  }
  const file = await builtResumeFile(userId, id, "docx", doc);
  if (!file.ok) return new Response(null, { status: 422 });
  return Response.json(
    {
      name: doc.content.name,
      email: doc.content.email,
      original,
      revised: doc.content.summary,
      version: doc.updatedAt,
      bytes: Buffer.from(new Uint8Array(file.bytes)).toString("base64"),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
