import type { FC } from "react";
import { EXTENSION_STATE_LABELS, type UserExtension } from "@/app/lib/tracking/journeyTypes";
import { ago, dateTime } from "@/app/lib/tracking/types";
import { Panel } from "@/app/components/ADMIN/analytics/Charts";

/** One person's use of the browser extension: since when, how much, and whether they stopped or removed it. */
const ExtensionPanel: FC<{ use: UserExtension }> = ({ use }) => {
  const facts: [string, string][] = [
    ["Now", EXTENSION_STATE_LABELS[use.state]],
    ["Started", use.firstAt ? dateTime(use.firstAt) : "Not known"],
    ["Last used", ago(use.lastAt)],
    ["Forms filled", use.forms.toLocaleString("en-GB")],
    ["Applications sent", use.sent.toLocaleString("en-GB")],
    ["Credits used in it", use.credits.toLocaleString("en-GB")],
    ...(use.lastDone ? ([["Last thing they did", use.lastDone]] as [string, string][]) : []),
    ...(use.removedAt ? ([["Removed", `${dateTime(use.removedAt)}${use.removedReason ? `: ${use.removedReason}` : ""}`]] as [string, string][]) : []),
  ];
  return (
    <Panel title="Browser extension" className="mb-4" aside={use.version ? <span className="text-xs text-gray-500">version {use.version}</span> : null}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4 xl:grid-cols-7">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="break-words font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
};

export default ExtensionPanel;
