import Link from "next/link";
import type { FC } from "react";
import { cn } from "@/lib/utils";
import Explainer from "./Explainer";

// Activity's views: what everyone is doing, how people reach us and whether they pay, who stops, and the
// browser extension.
const TABS = [
  { key: "everyone", label: "Everyone", href: "/heroshima/activity" },
  { key: "journey", label: "Journey", href: "/heroshima/activity/journey" },
  { key: "churn", label: "Churn", href: "/heroshima/activity/churn" },
  // Not /activity/extension: that is the page one row of its lists opens (activity/[card]).
  { key: "extension", label: "Extension", href: "/heroshima/activity/browser-extension" },
] as const;

const ActivityTabs: FC<{ current: (typeof TABS)[number]["key"] }> = ({ current }) => (
  <nav aria-label="Activity views" className="mb-5 flex gap-5 border-b border-gray-300">
    {TABS.map((tab) => (
      <Link
        aria-current={tab.key === current ? "page" : undefined}
        className={cn(
          "-mb-px border-b-2 pb-2 text-sm font-bold",
          tab.key === current ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black",
        )}
        href={tab.href}
        key={tab.key}>
        {tab.label}
      </Link>
    ))}
    <Explainer />
  </nav>
);

export default ActivityTabs;
