"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { setCampaignPastLimits } from "@/libs/mail-admin";
import { Switch } from "@/app/components/mail/ui";

/** The one thing a scheduled campaign lets you change without cancelling it: whether the mail limits hold it back. */
const PastLimits: FC<{ id: string; on: boolean }> = ({ id, on }) => {
  const router = useRouter();
  const [value, setValue] = useState(on);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const change = (next: boolean) =>
    start(async () => {
      setError(null);
      const res = await setCampaignPastLimits(id, next);
      if (res.error) {
        setError(res.error);
        return;
      }
      setValue(next);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2.5 text-sm">
        <Switch checked={value} onChange={change} label="Send past the mail limits" disabled={busy} />
        Send past the mail limits
      </div>
      <p className="text-xs text-gray-500">Only for mail people signed up for, like a course. The daily and weekly limits won&apos;t hold it back.</p>
      {error ? (
        <p role="alert" className="text-xs text-[#b23c26]">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export default PastLimits;
