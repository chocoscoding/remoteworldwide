import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { loginWithNext } from "@/app/lib/next-url";

export const metadata = { robots: { index: false, follow: false } };

export default async function Connect({ searchParams }: { searchParams: Promise<{ request?: string }> }) {
  const { request } = await searchParams;
  const next = "/dashboard/mcp" + (request && /^[\w-]{43}$/.test(request) ? "?request=" + request : "");
  redirect((await auth())?.user ? next : loginWithNext(next, "mcp"));
}
