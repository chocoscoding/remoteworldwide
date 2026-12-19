import Workspace from "./Workspace";
export const metadata = { title: "Agent | RemoteWorldwide", robots: { index: false, follow: false } };
export default async function Agent({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return <Workspace coaching={view === "coaching"} access={view === "access"} />;
}
