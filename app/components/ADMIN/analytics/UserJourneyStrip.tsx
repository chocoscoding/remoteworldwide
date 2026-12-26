import type { FC, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { countryName } from "@/app/lib/jobs/locationChoice";
import type { UserJourney } from "@/app/lib/tracking/journeyTypes";
import { cn } from "@/lib/utils";

// One person's journey on their admin page: where they came from, their first page, the prompt that
// opened the form, the sign-up, where they are from and what they said, and whether they have paid.

const HEARD: Record<string, string> = {
  google: "Google", linkedin: "LinkedIn", facebook: "Facebook", youtube: "YouTube", instagram: "Instagram",
  threads: "Threads", producthunt: "Product Hunt", other: "Other",
};
const METHOD: Record<string, string> = { credentials: "Email and password", google: "Google", github: "GitHub" };
const day = (value: string | null) => (value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null);

const Node: FC<{ label: string; title: ReactNode; sub?: ReactNode; tone?: "lime" | "dark" | "muted" }> = ({ label, title, sub, tone }) => (
  <div
    className={cn(
      "min-w-[140px] flex-1 rounded-md border p-3",
      tone === "lime" ? "border-black bg-[#e1f073]" : tone === "dark" ? "border-black bg-black text-white" : "border-gray-300 bg-white",
      tone === "muted" && "text-gray-500",
    )}>
    <p className={cn("text-[11px] font-semibold uppercase tracking-wide", tone === "dark" ? "text-[#e1f073]" : "text-gray-500")}>{label}</p>
    <p className="mt-0.5 break-words font-bold text-sm">{title}</p>
    {sub ? <p className={cn("mt-0.5 break-words text-xs", tone === "dark" ? "text-white/60" : "text-gray-600")}>{sub}</p> : null}
  </div>
);

const UserJourneyStrip: FC<{ journey: UserJourney }> = ({ journey: j }) => {
  const a = j.acquisition;
  const tags = a ? [a.source && `source ${a.source}`, a.medium && `medium ${a.medium}`, a.campaign && `campaign ${a.campaign}`].filter(Boolean).join(" · ") : "";
  const nodes = [
    <Node key="c" label="Came from" sub={a ? tags || a.referrer || "no referrer" : "made before tracking"} title={j.channel} tone={a ? undefined : "muted"} />,
    <Node key="l" label="First page" sub={a?.firstAt ? day(a.firstAt) : undefined} title={a?.landingPath ?? j.landingArea} tone={a ? undefined : "muted"} />,
    ...(a?.prompt ? [<Node key="p" label="Sign-in prompt" sub={day(a.promptAt)} title={a.prompt} />] : []),
    <Node key="s" label="Signed up" sub={a?.method ? METHOD[a.method] ?? a.method : undefined} title={day(j.signedUpAt) ?? "–"} tone="dark" />,
    <Node
      key="o"
      label="From · heard via"
      sub={j.heardFrom ? `Heard via ${HEARD[j.heardFrom.choice] ?? j.heardFrom.choice}${j.heardFrom.other ? `: ${j.heardFrom.other}` : ""}` : "Not asked"}
      title={j.country ? countryName(j.country) || j.country : "Country not answered yet"}
      tone={j.country ? undefined : "muted"}
    />,
    <Node
      key="pd"
      label="Paid"
      sub={j.firstPaidAt ? [j.firstPaidKind === "credits" ? "Top-up" : "Plan", j.firstPaidPlan].filter(Boolean).join(" · ") : undefined}
      title={j.firstPaidAt ? day(j.firstPaidAt) : "Not paid yet"}
      tone={j.firstPaidAt ? "lime" : "muted"}
    />,
  ];
  return (
    <ol className="flex flex-wrap items-stretch gap-1.5">
      {nodes.map((node, i) => (
        <li className="flex min-w-[140px] flex-1 items-center gap-1.5" key={i}>
          {node}
          {i < nodes.length - 1 ? <ChevronRight aria-hidden className="size-4 flex-none text-gray-400" strokeWidth={2.5} /> : null}
        </li>
      ))}
    </ol>
  );
};

export default UserJourneyStrip;
