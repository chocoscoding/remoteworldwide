import type { Metadata } from "next";
import Link from "next/link";
import { HEARD_FROM, type HeardFrom } from "@/app/lib/tracking/journey";
import HeardFromAnswer from "./HeardFromAnswer";

// Where a tapped answer to "Where did you hear about us?" in one of our mails lands: `s` is the mail,
// `a` the answer and `t` the link's signature. Nothing is saved by opening the address: the
// answer is posted once the page runs (HeardFromAnswer), so a mail scanner that opens every link
// files nothing.

export const metadata: Metadata = {
  title: "Where did you hear about us?",
  robots: { index: false, follow: false },
};

const SEND_ID = /^[a-f\d]{24}$/i;
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;
const choiceOf = (value: unknown): HeardFrom | null => HEARD_FROM.find(([choice]) => choice === value)?.[0] ?? null;

export default async function MailHeardFromPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { s, a, t } = await searchParams;
  const send = typeof s === "string" && SEND_ID.test(s) ? s : null;
  const token = typeof t === "string" && TOKEN.test(t) ? t : null;
  const choice = choiceOf(a);

  return (
    <div className="bg-[#f9f8f1] text-primary px-4 py-16">
      <section className="rw-box mx-auto flex max-w-[560px] flex-col justify-center">
        {send && token && choice ? (
          <HeardFromAnswer send={send} token={token} first={choice} />
        ) : (
          <>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">This link isn&apos;t complete.</h1>
            <p className="mt-4 text-base leading-relaxed text-primary/70">Tap your answer in the mail again.</p>
          </>
        )}
        <div className="br-shadow mt-10 flex flex-col gap-4 rounded-2xl bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg font-extrabold leading-snug tracking-tight">Still looking for a job?</p>
          <Link href="/jobs" className="br-plain-press br-lime inline-flex h-11 flex-none items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-white">
            See the latest jobs
          </Link>
        </div>
      </section>
    </div>
  );
}
