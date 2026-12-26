"use client";

import type { FC } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";
import FreePrepCta from "./FreePrepCta";

// "Winging it" against "Practised first" (owner, 2026-12-26: "pros and cons… scare them"). Plain
// consequences, no statistics: nothing here claims a number we can't source. Each pair lands
// together as it scrolls in, the bad side first.

const PAIRS = [
  { cold: "You ramble through “Tell me about yourself” and lose them in the first minute.", ready: "A two-minute story you've already tightened." },
  { cold: "A follow-up you didn't see coming, and you freeze.", ready: "You've already heard the follow-ups." },
  { cold: "You say six years. Your CV says four. They noticed.", ready: "Every claim matches your CV and your application." },
  { cold: "“Um”, “like”, “I think maybe”, and you never hear yourself.", ready: "Clean, confident wording." },
  { cold: "You leave not knowing which answer cost you the offer.", ready: "You know your weakest answer, and you fixed it." },
];

const ease = [0.22, 1, 0.36, 1] as const;

const Stakes: FC = () => {
  const still = useReducedMotion();
  const enter = (x: number, delay: number) =>
    still ? {} : { initial: { opacity: 0, x }, whileInView: { opacity: 1, x: 0 }, viewport: { once: true, margin: "-12% 0px" }, transition: { duration: 0.5, delay, ease } };

  return (
    <section className="py-16 md:py-24" aria-labelledby="stakes-heading">
      <div className="mx-auto max-w-[1240px] px-4">
        <h2 id="stakes-heading" className="max-w-[900px] text-balance text-[clamp(2.4rem,7vw,5rem)] font-black leading-[0.95] tracking-[-0.035em]">
          There&apos;s no retake.
        </h2>
        <p className="mt-4 max-w-[560px] text-lg text-primary/70">The real interview happens once. Here&apos;s how it goes either way.</p>

        <div className="mt-10 hidden grid-cols-2 gap-4 text-sm font-black uppercase tracking-[0.12em] md:grid">
          <p className="text-[#b8321f]">Winging it</p>
          <p>Practised first</p>
        </div>
        <ul className="mt-4 grid gap-3 md:mt-3">
          {PAIRS.map((pair, i) => (
            <li key={pair.ready} className="grid gap-2 md:grid-cols-2 md:gap-4">
              <motion.p {...enter(-30, 0.05 * i)} className="flex items-start gap-3 rounded-2xl border-[1.5px] border-[#b8321f]/30 bg-[#fff1ee] p-4 text-[15px] font-semibold text-primary/75 md:p-5">
                <X className="mt-0.5 size-5 flex-none rounded-md bg-[#b8321f] p-0.5 text-white" strokeWidth={3} aria-hidden />
                <span>
                  <span className="sr-only">Winging it: </span>
                  {pair.cold}
                </span>
              </motion.p>
              <motion.p {...enter(30, 0.05 * i + 0.25)} className="flex items-start gap-3 rounded-2xl bg-primary p-4 text-[15px] font-bold text-white md:p-5">
                <Check className="mt-0.5 size-5 flex-none rounded-md bg-secondary p-0.5 text-primary" strokeWidth={3} aria-hidden />
                <span>
                  <span className="sr-only">Practised first: </span>
                  {pair.ready}
                </span>
              </motion.p>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3" data-own-cta>
          <FreePrepCta placement="stakes" />
          <span className="text-base font-extrabold">Don&apos;t wing it.</span>
        </div>
      </div>
    </section>
  );
};

export default Stakes;
