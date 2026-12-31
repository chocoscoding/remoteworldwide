"use client";

import type { FC, ReactNode } from "react";
import Link from "next/link";
import {
  FEEDBACK_QUESTION_DEFAULT,
  HEARD_FROM_QUESTION_DEFAULT,
  FEEDBACK_QUESTION_MAX,
  JOBS_BLOCK_DEFAULT,
  JOBS_BLOCK_MAX,
  JOBS_BLOCK_MIN,
  OFFER_COPY_DEFAULTS,
  OFFER_COPY_MAX,
  OFFER_DETAIL_DEFAULT,
  OFFER_DETAIL_MAX,
  type Block,
  type OfferSampleAsk,
} from "@/app/lib/mail/types";
import { Notice } from "../ui";
import Fold from "./Fold";
import TextField from "./TextField";
import { OFFERS_HREF } from "./blocks";

/** What the offer block's inspector knows about the offer around it (a campaign has one; a template doesn't). */
export type OfferContext = {
  /** The campaign's own offer picker, shown at the top of the offer block. */
  picker?: ReactNode;
  /** Where "Discount rules" leads: the chosen offer's page, else the offers list. */
  href?: string;
  /** The offer the page has chosen (a campaign's), with its overrides: the preview draws the box from it. */
  preview?: { name: string; sample: OfferSampleAsk };
  /** The previewed offer shows a live countdown: the code line is then left out unless the block writes one. */
  countdown?: boolean;
};

const NOTES: Partial<Record<Block["type"], string>> = {
  divider: "A thin line between parts of the mail.",
  spacer: "An empty line between blocks. Add more for more space.",
  signature: "Theo's sign-off. The name comes from Outreach settings.",
};

const LINK_PRESETS = [
  { label: "Dashboard", url: "{{appUrl}}/dashboard" },
  { label: "Pricing", url: "{{appUrl}}/pricing" },
  { label: "Offer link", url: "{{offerUrl}}" },
];

/** The fields of one block, by type. The inspector and the plain list form both use it. */
const BlockFields: FC<{ block: Block; onChange: (block: Block) => void; offer?: OfferContext }> = ({ block, onChange, offer }) => {
  switch (block.type) {
    case "heading":
      return <TextField label="Heading" lines={2} value={block.text} maxLength={200} onChange={(text) => onChange({ ...block, text })} placeholder="Hi {{firstName|there}}" />;
    case "paragraph":
      return (
        <TextField
          label="Text"
          multiline
          value={block.text}
          maxLength={5000}
          onChange={(text) => onChange({ ...block, text })}
          placeholder="Write the paragraph."
          hint="**bold** · [label](https://...) · a blank line starts a new paragraph"
        />
      );
    case "button":
      return (
        <div className="flex flex-col gap-3">
          <TextField label="Button text" value={block.label} maxLength={80} onChange={(label) => onChange({ ...block, label })} placeholder="Open my dashboard" />
          <div className="flex flex-col gap-1.5">
            <TextField label="Link" value={block.url} maxLength={500} onChange={(url) => onChange({ ...block, url })} placeholder="{{appUrl}}/dashboard" />
            <div className="flex flex-wrap gap-1">
              {LINK_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onChange({ ...block, url: p.url })}
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${block.url === p.url ? "border-black bg-black text-[#e1f073]" : "border-gray-300 text-gray-600 hover:border-black"}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    case "image":
      return (
        <div className="flex flex-col gap-3">
          <TextField label="Image address (https)" vars={false} value={block.src} maxLength={500} onChange={(src) => onChange({ ...block, src })} placeholder="https://..." />
          <TextField label="Description" vars={false} value={block.alt} maxLength={200} onChange={(alt) => onChange({ ...block, alt })} hint="Read aloud by screen readers, shown when images are off." />
          <TextField label="Link (optional)" value={block.href ?? ""} maxLength={500} onChange={(href) => onChange({ ...block, href: href || undefined })} />
        </div>
      );
    case "feedback":
      return (
        <TextField
          label="Question"
          value={block.question ?? ""}
          maxLength={FEEDBACK_QUESTION_MAX}
          onChange={(question) => onChange({ type: "feedback", ...(question ? { question } : {}) })}
          placeholder={FEEDBACK_QUESTION_DEFAULT}
          hint="Four faces sit under it: Great, Good, Meh, Bad. Each tap is recorded with the mail."
        />
      );
    case "heard_from":
      return (
        <TextField
          label="Question"
          value={block.question ?? ""}
          maxLength={FEEDBACK_QUESTION_MAX}
          onChange={(question) => onChange({ type: "heard_from", ...(question ? { question } : {}) })}
          placeholder={HEARD_FROM_QUESTION_DEFAULT}
          hint="The sign-up form's answers sit under it. A tap is saved on their account, unless they answered before."
        />
      );
    case "offer":
      return <OfferFields block={block} onChange={onChange} offer={offer} />;
    case "jobs":
      return <JobsFields block={block} onChange={onChange} />;
    default:
      return <p className="text-sm text-gray-600">{NOTES[block.type]}</p>;
  }
};

type JobsBlock = Extract<Block, { type: "jobs" }>;
const JOB_COUNTS = Array.from({ length: JOBS_BLOCK_MAX - JOBS_BLOCK_MIN + 1 }, (_, i) => JOBS_BLOCK_MIN + i);

/** The jobs block: how many cards. Which jobs is per reader (their target roles, else the latest worldwide). */
const JobsFields: FC<{ block: JobsBlock; onChange: (block: Block) => void }> = ({ block, onChange }) => {
  const count = block.count ?? JOBS_BLOCK_DEFAULT;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold text-gray-700">Jobs to show</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Jobs to show">
        {JOB_COUNTS.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={count === n}
            onClick={() => onChange({ ...block, count: n })}
            className={`h-8 w-10 rounded-md border text-sm font-semibold ${count === n ? "border-black bg-black text-[#e1f073]" : "border-gray-300 text-gray-700 hover:border-black"}`}>
            {n}
          </button>
        ))}
      </div>
      <p className="text-sm text-gray-600">
        Fresh remote jobs picked for each reader: their target roles when their profile is set up, else the latest roles open worldwide. Never one they applied to, saved or got before. Someone with none gets the mail without this block.
      </p>
    </div>
  );
};

type OfferBlock = Extract<Block, { type: "offer" }>;
type CopyKey = "kicker" | "headline" | "button" | "detail";

/** The offer box: the campaign's offer (when there is one), then its three lines of copy. */
const OfferFields: FC<{ block: OfferBlock; onChange: (block: Block) => void; offer?: OfferContext }> = ({ block, onChange, offer }) => {
  const set = (key: CopyKey, value: string) => {
    const next: OfferBlock = { ...block };
    if (value) next[key] = value;
    else delete next[key];
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-3">
      {offer?.picker ? (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-gray-600">Offer</p>
          {offer.picker}
        </div>
      ) : (
        <Notice className="text-xs">The offer comes from the campaign or playbook step. The preview uses the one picked in Sample data.</Notice>
      )}
      <TextField label="Small line" lines={1} value={block.kicker ?? ""} maxLength={OFFER_COPY_MAX.kicker} placeholder={OFFER_COPY_DEFAULTS.kicker} onChange={(v) => set("kicker", v)} />
      <TextField label="Headline" lines={2} value={block.headline ?? ""} maxLength={OFFER_COPY_MAX.headline} placeholder={OFFER_COPY_DEFAULTS.headline} onChange={(v) => set("headline", v)} />
      <TextField
        label="Code line"
        lines={2}
        value={block.detail ?? ""}
        maxLength={OFFER_DETAIL_MAX}
        placeholder={offer?.countdown ? "Hidden while the countdown shows" : OFFER_DETAIL_DEFAULT}
        onChange={(v) => set("detail", v)}
      />
      <TextField label="Button text" value={block.button ?? ""} maxLength={OFFER_COPY_MAX.button} placeholder={OFFER_COPY_DEFAULTS.button} onChange={(v) => set("button", v)} />
      <p className="text-[11px] text-gray-500">Empty lines use the text shown in grey.</p>
      <Fold title="Discount rules" variant="line" className="border-t border-gray-200 pt-1">
        <p className="text-xs text-gray-600">
          How much, how long the code lasts, which plans and the monthly cap are set on the offer, not in the mail.{" "}
          <Link href={offer?.href ?? OFFERS_HREF} target="_blank" className="font-semibold text-black underline">
            {offer?.href ? "Open the offer" : "See the offers"}
          </Link>
        </p>
      </Fold>
    </div>
  );
};

export default BlockFields;
