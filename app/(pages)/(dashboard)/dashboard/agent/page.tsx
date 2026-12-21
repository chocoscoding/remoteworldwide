import { redirect } from "next/navigation";
import Workspace from "./Workspace";
export const metadata = { title: "Agent | RemoteWorldwide", robots: { index: false, follow: false } };
export default async function Agent({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  // Which projects a key or app can see is set with the key, on API keys.
  if (view === "access") redirect("/dashboard/settings/api-keys");
  return <Workspace coaching={view === "coaching"} />;
}
