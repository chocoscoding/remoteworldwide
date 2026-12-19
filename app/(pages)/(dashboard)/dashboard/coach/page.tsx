import { redirect } from "next/navigation";
export default async function RedirectCoach({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) for (const v of [value].flat()) q.append(key, v);
  q.set("view", "coaching");
  redirect("/dashboard/agent?" + q);
}
