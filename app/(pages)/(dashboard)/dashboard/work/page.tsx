import WorkClient from "./Client";

export const metadata = { title: "My work", robots: { index: false, follow: false } };

// Auth is already gated in app/(pages)/(dashboard)/dashboard/layout.tsx.
export default function WorkRoute() {
  return <WorkClient />;
}
