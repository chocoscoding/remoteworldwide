"use client";

// "Connect on LinkedIn" on the pod page (owner, 2026-12-24): one row per pod member who added their
// LinkedIn, each with a Connect button that opens their profile. Someone who has not added theirs
// gets a dark callout to add it here, so the rest of the pod can connect with them too. Hidden
// members ("Show my profile to my pod" off) never carry a link, so they are never listed.

import { useState, type FC, type FormEvent } from "react";
import { Linkedin } from "lucide-react";
import PodAvatar from "@/app/components/dashboard/pod/PodAvatar";
import { useSaveLinkedin } from "@/hooks/mutations/usePodMutations";
import type { PodMember } from "@/app/lib/pod/types";

const CARD = "overflow-hidden rounded-[14px] border border-black/15 bg-white";

const PodLinkedinCard: FC<{ members: PodMember[] }> = ({ members }) => {
  const me = members.find((member) => member.me);
  const others = members.filter((member) => !member.me && member.linkedinUrl);
  const save = useSaveLinkedin();
  const [url, setUrl] = useState("");

  // A pod of one with nothing to connect to and a link already added has nothing to show.
  if (members.length <= 1 && me?.linkedinUrl) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (url.trim()) save.mutate(url.trim(), { onSuccess: () => setUrl("") });
  };

  return (
    <section aria-label="Connect on LinkedIn" className={CARD}>
      <div className="flex items-baseline justify-between gap-2.5 px-4 py-3">
        <h2 className="text-sm font-extrabold">Connect on LinkedIn</h2>
        {others.length > 0 && (
          <span className="text-xs text-[#5f6062]">
            {others.length} in your pod
          </span>
        )}
      </div>

      {others.length > 0 ? (
        <ul className="flex flex-col">
          {others.map((member) => (
            <li
              key={member.userId}
              className="flex min-h-[52px] items-center gap-2.5 border-t border-black/10 px-4 py-2"
            >
              <PodAvatar name={member.name} image={member.image} size={28} />
              <span className="min-w-0 flex-1 truncate text-[13px] font-bold">
                {member.name}
              </span>
              <a
                href={member.linkedinUrl!}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Connect with ${member.name} on LinkedIn`}
                className="flex h-7 flex-none items-center gap-1.5 rounded-full border border-black/30 bg-white px-2.5 text-xs font-bold transition-colors hover:border-[#222325] hover:bg-[#f4f9c9]"
              >
                <Linkedin className="h-[13px] w-[13px]" strokeWidth={2.2} />
                Connect
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-black/10 px-4 py-3 text-xs text-[#5f6062]">
          No one in your pod has added their LinkedIn yet.
        </p>
      )}

      {me && !me.linkedinUrl && (
        <form
          onSubmit={submit}
          className="m-2 flex flex-col gap-2 rounded-[10px] bg-[#222325] p-3 text-white"
        >
          <label
            htmlFor="pod-linkedin"
            className="text-[13px] font-bold leading-snug"
          >
            Add your LinkedIn so your pod can connect with you
          </label>
          <div className="flex gap-2">
            <input
              id="pod-linkedin"
              type="text"
              inputMode="url"
              autoComplete="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="linkedin.com/in/your-name"
              className="h-8 min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs text-white placeholder:text-white/45 focus:border-[#e1f073] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!url.trim() || save.isPending}
              className="h-8 flex-none cursor-pointer rounded-lg bg-[#e1f073] px-3 text-xs font-extrabold text-[#222325] disabled:cursor-default disabled:opacity-50"
            >
              {save.isPending ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default PodLinkedinCard;
