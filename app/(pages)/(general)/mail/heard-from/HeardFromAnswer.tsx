"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { FaFacebook, FaInstagram, FaLinkedin, FaProductHunt, FaThreads, FaYoutube } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import { cn } from "@/lib/utils";
import { HEARD_FROM, HEARD_FROM_OTHER_MAX, type HeardFrom } from "@/app/lib/tracking/journey";

const LOGO = "h-[18px] w-[18px] flex-none";
/** Each answer's logo in its own colours. */
const LOGOS: Record<HeardFrom, ReactNode> = {
  google: <FcGoogle className={LOGO} aria-hidden />,
  linkedin: <FaLinkedin className={cn(LOGO, "text-[#0A66C2]")} aria-hidden />,
  facebook: <FaFacebook className={cn(LOGO, "text-[#0866FF]")} aria-hidden />,
  youtube: <FaYoutube className={cn(LOGO, "text-[#FF0000]")} aria-hidden />,
  instagram: <FaInstagram className={cn(LOGO, "text-[#E4405F]")} aria-hidden />,
  threads: <FaThreads className={cn(LOGO, "text-black")} aria-hidden />,
  producthunt: <FaProductHunt className={cn(LOGO, "text-[#DA552F]")} aria-hidden />,
  other: <MessageCircle className={LOGO} aria-hidden />,
};

const labelOf = (choice: HeardFrom) => HEARD_FROM.find(([key]) => key === choice)?.[1] ?? "";

/** Saves the answer tapped in the mail as the page opens, and lets them pick another. "Other" waits for the words. */
export default function HeardFromAnswer({ send, token, first }: { send: string; token: string; first: HeardFrom }) {
  const [choice, setChoice] = useState<HeardFrom>(first);
  const [other, setOther] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "kept" | "failed">(first === "other" ? "idle" : "saving");
  const latest = useRef(0);

  /** The answer now on their account, or null when it didn't save. */
  const post = useCallback(
    async (picked: HeardFrom, words: string): Promise<HeardFrom | null> => {
      try {
        const res = await fetch("/api/mail/heard-from", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ s: send, t: token, choice: picked, ...(picked === "other" ? { other: words } : {}) }),
        });
        return res.ok ? ((await res.json()) as { data: { choice: HeardFrom } }).data.choice : null;
      } catch {
        return null;
      }
    },
    [send, token]
  );
  /** An answer given before this mail is the one that counts, so show that one. */
  const show = (picked: HeardFrom, stored: HeardFrom | null) => {
    if (stored) setChoice(stored);
    setState(!stored ? "failed" : stored === picked ? "saved" : "kept");
  };
  const save = async (picked: HeardFrom, words: string) => {
    const mine = ++latest.current;
    setState("saving");
    const stored = await post(picked, words);
    if (mine === latest.current) show(picked, stored);
  };

  useEffect(() => {
    if (first === "other") return;
    const mine = ++latest.current;
    void post(first, "").then((stored) => {
      if (mine === latest.current) show(first, stored);
    });
  }, [first, post]);

  const pick = (next: HeardFrom) => {
    setChoice(next);
    if (next === "other") {
      latest.current += 1;
      setState("idle");
    } else void save(next, "");
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const words = other.trim();
    if (words && state !== "saving") void save("other", words);
  };
  const done = state === "saved" || state === "kept";

  return (
    <>
      <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{done ? "Thanks for telling us." : "Where did you hear about us?"}</h1>
      <p role="status" className="mt-3 min-h-6 text-sm text-primary/70">
        {state === "saved" ? "Saved. Not right? Tap another one." : state === "kept" ? `You told us ${labelOf(choice)} before, so we kept that.` : state === "saving" ? "Saving…" : ""}
      </p>

      <ul className="mt-4 flex flex-wrap gap-2.5" aria-label="Where you heard about us">
        {HEARD_FROM.map(([key, label]) => (
          <li key={key}>
            <button
              type="button"
              aria-pressed={key === choice}
              disabled={state === "kept"}
              onClick={() => pick(key)}
              className={cn(
                "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold",
                key === choice ? "bg-secondary br-shadow" : "border border-primary/15 bg-white text-primary/70 transition-colors enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-50"
              )}>
              {LOGOS[key]}
              {label}
            </button>
          </li>
        ))}
      </ul>

      {choice === "other" && !done ? (
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="heard-from-other" className="sr-only">
            Where did you hear about us?
          </label>
          <input
            id="heard-from-other"
            value={other}
            onChange={(event) => setOther(event.target.value)}
            maxLength={HEARD_FROM_OTHER_MAX}
            placeholder="A friend, a newsletter…"
            className="h-11 w-full rounded-xl border border-primary/20 bg-white px-4 text-base placeholder:text-primary/40 focus-visible:border-primary focus-visible:outline-none sm:text-sm"
          />
          <button type="submit" disabled={!other.trim() || state === "saving"} className="br-plain-press br-lime h-11 flex-none rounded-xl bg-primary px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
            Save
          </button>
        </form>
      ) : null}

      {state === "failed" ? (
        <p role="alert" className="mt-3 text-sm text-[#b23c26]">
          That didn&apos;t save. Tap your answer again.
        </p>
      ) : null}
    </>
  );
}
