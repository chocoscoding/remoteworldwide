import { redirect } from "next/navigation";

// The journey lives in Activity now (owner, 2026-12-26: "journey would be in activity").
export default async function Page({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range } = await searchParams;
  redirect(`/heroshima/activity/journey${range ? `?range=${encodeURIComponent(range)}` : ""}`);
}
