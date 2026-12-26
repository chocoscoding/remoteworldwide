"use client";

import { useRef, useState, type FC, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import FreePrepCta from "./FreePrepCta";

// The page's selling act (owner, 2026-12-26: diarization, corrections, the whole feature package,
// shown, not written). The section pins for one screen per feature; scrolling swaps the line on the
// left and plays that feature's picture on the right. Every picture is a real part of the prep
// report (delivery stats, diction notes, the rewrite, the scorecard, speaker-split transcript, and
// answers read against the CV, the application form and the posting).

const ease = [0.22, 1, 0.36, 1] as const;

/** Children rise in one after another. */
const Stagger: FC<{ children: ReactNode; className?: string; gap?: number; delay?: number }> = ({ children, className, gap = 0.18, delay = 0.15 }) => (
  <motion.div className={className} initial="hide" animate="show" variants={{ show: { transition: { staggerChildren: gap, delayChildren: delay } } }}>
    {children}
  </motion.div>
);
const item = { hide: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease } } };
const Item: FC<{ children: ReactNode; className?: string }> = ({ children, className }) => (
  <motion.div variants={item} className={className}>
    {children}
  </motion.div>
);

const Card: FC<{ children: ReactNode }> = ({ children }) => (
  <div className="w-full rounded-3xl border-[1.5px] border-primary bg-white p-5 text-primary sm:p-7">{children}</div>
);
const Label: FC<{ children: ReactNode; className?: string }> = ({ children, className }) => (
  <p className={cn("text-[11px] font-extrabold uppercase tracking-[0.12em] text-primary/55", className)}>{children}</p>
);

/* ---------- 1. It read the job ---------- */

const ReadsTheJob: FC = () => (
  <Card>
    <Label>Product Designer · Remote</Label>
    <Stagger className="mt-3 grid gap-2 text-sm font-semibold text-primary/70" gap={0.25}>
      {["Own the design system end to end", "Run research with real customers", "Work closely with four engineers"].map((line) => (
        <Item key={line} className="relative w-fit">
          <motion.span
            className="absolute inset-y-0 -left-1 -right-1 origin-left rounded bg-secondary"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, delay: 0.5, ease }}
          />
          <span className="relative text-primary">{line}</span>
        </Item>
      ))}
    </Stagger>
    <Stagger className="mt-5 grid gap-2.5" delay={1.3} gap={0.35}>
      <Item className="rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white">How did you get engineers to adopt your design system?</Item>
      <Item className="rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white">Tell me about research that changed your mind.</Item>
      <Item className="ml-6 rounded-2xl border-[1.5px] border-primary bg-secondary px-4 py-2.5 text-sm font-bold">
        Follow-up: and what did you do differently after that?
      </Item>
    </Stagger>
  </Card>
);

/* ---------- 2. It checks your story ---------- */

const SOURCES = ["Your CV", "Your application", "The job"];

const ChecksYourStory: FC = () => (
  <Card>
    <Label>Checked against</Label>
    <Stagger className="mt-3 flex flex-wrap gap-2" gap={0.15}>
      {SOURCES.map((source) => (
        <Item key={source} className="rounded-full border-[1.5px] border-primary bg-[#f9f8f1] px-3 py-1 text-xs font-extrabold">
          {source}
        </Item>
      ))}
    </Stagger>
    <Stagger className="mt-5 grid gap-3" delay={0.7} gap={0.5}>
      <Item className="rounded-2xl bg-secondary px-4 py-3 text-sm font-bold">
        <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-primary/60">You said</span>
        “I managed a team of eight designers.”
      </Item>
      <Item className="rounded-2xl border-[1.5px] border-[#b8321f] bg-[#ffe1dc] px-4 py-3 text-sm font-bold">
        <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#b8321f]">Doesn&apos;t line up</span>
        Your CV says you led three. Your application says you mentored two.
      </Item>
      <Item className="rounded-2xl border-[1.5px] border-primary px-4 py-3 text-sm font-bold">
        <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-primary/60">Say this instead</span>
        “I led three designers and mentored two juniors.”
      </Item>
    </Stagger>
  </Card>
);

/* ---------- 3. It knows who's talking ---------- */

const LINES = [
  { who: "Interviewer", at: "00:04", text: "Walk me through a project you led." },
  { who: "You", at: "00:09", text: "Last year I led our checkout redesign, from research to launch." },
  { who: "Interviewer", at: "00:31", text: "What changed because of it?" },
  { who: "You", at: "00:34", text: "Fewer people dropped off at payment, and support tickets fell." },
];

const KnowsWhoIsTalking: FC = () => (
  <Card>
    <Label>Transcript · synced to the recording</Label>
    <Stagger className="mt-4 grid gap-3" gap={0.4}>
      {LINES.map((line) => (
        <Item key={line.at} className="flex items-start gap-3">
          <span
            className={cn(
              "mt-0.5 w-[92px] flex-none rounded-full px-2.5 py-1 text-center text-[10px] font-extrabold uppercase tracking-[0.1em]",
              line.who === "You" ? "bg-secondary text-primary" : "bg-primary text-white",
            )}>
            {line.who}
          </span>
          <p className="text-sm font-semibold leading-snug">
            <span className="mr-2 text-xs tabular-nums text-primary/45">{line.at}</span>
            {line.text}
          </p>
        </Item>
      ))}
    </Stagger>
    <div className="mt-5 flex items-center gap-3">
      <span className="grid size-8 flex-none place-items-center rounded-full bg-primary text-white">
        <svg viewBox="0 0 10 10" className="size-3 fill-current" aria-hidden>
          <path d="M2 1l7 4-7 4z" />
        </svg>
      </span>
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-primary/10">
        <motion.span
          className="absolute inset-y-0 left-0 rounded-full bg-primary"
          initial={{ width: "0%" }}
          animate={{ width: ["0%", "100%"] }}
          transition={{ duration: 6, ease: "linear", repeat: Infinity }}
        />
      </div>
    </div>
  </Card>
);

/* ---------- 4. It hears every "um" ---------- */

const SENTENCE: { w: string; filler?: boolean }[] = [
  { w: "So," },
  { w: "um,", filler: true },
  { w: "I" },
  { w: "basically", filler: true },
  { w: "led" },
  { w: "the" },
  { w: "redesign" },
  { w: "and," },
  { w: "like,", filler: true },
  { w: "it" },
  { w: "went" },
  { w: "well." },
];

const STATS = [
  { label: "Pace", value: "152", unit: "wpm · a bit fast" },
  { label: "Filler words", value: "4.2", unit: "per 100 words" },
  { label: "Long pauses", value: "2", unit: "in your answers" },
  { label: "Pitch variation", value: "2.1", unit: "semitones · flat" },
];

const HearsEveryUm: FC = () => (
  <Card>
    <Label>Delivery</Label>
    <p className="mt-3 flex flex-wrap gap-x-1.5 gap-y-1 text-lg font-bold leading-snug">
      {SENTENCE.map((word, i) =>
        word.filler ? (
          <motion.span
            key={i}
            className="rounded-md px-1"
            initial={{ backgroundColor: "rgba(225,240,115,0)" }}
            animate={{ backgroundColor: "rgba(225,240,115,1)" }}
            transition={{ delay: 0.5 + i * 0.12, duration: 0.3 }}>
            {word.w}
          </motion.span>
        ) : (
          <span key={i}>{word.w}</span>
        ),
      )}
    </p>
    <svg viewBox="0 0 300 60" className="mt-4 h-14 w-full" aria-hidden>
      <motion.path
        d="M0 40 C 30 10, 50 50, 80 30 S 130 8, 160 34 S 210 52, 240 22 S 280 30, 300 28"
        fill="none"
        stroke="#222325"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, delay: 0.3, ease }}
      />
    </svg>
    <Stagger className="mt-3 grid grid-cols-2 gap-2.5" delay={0.9} gap={0.15}>
      {STATS.map((stat) => (
        <Item key={stat.label} className="rounded-2xl border border-primary/15 bg-[#f9f8f1] px-3.5 py-3">
          <Label className="text-[10px]">{stat.label}</Label>
          <p className="mt-1 text-2xl font-black tabular-nums leading-none">{stat.value}</p>
          <p className="mt-1 text-xs font-semibold text-primary/55">{stat.unit}</p>
        </Item>
      ))}
    </Stagger>
  </Card>
);

/* ---------- 5. It corrects your words ---------- */

const FIXES = [
  { kind: "Grammar", was: "I done the migration myself.", now: "I did the migration myself." },
  { kind: "Word choice", was: "We built some stuff for checkout.", now: "We rebuilt the checkout flow." },
  { kind: "Hedging", was: "I think maybe I could lead it.", now: "I can lead it." },
];

const CorrectsYourWords: FC = () => (
  <Card>
    <Label>Diction</Label>
    <div className="mt-4 grid gap-4">
      {FIXES.map((fix, i) => (
        <div key={fix.kind} className="grid gap-1.5">
          <span className="w-fit rounded-full bg-primary px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white">{fix.kind}</span>
          <p className="relative w-fit text-[15px] font-semibold text-primary/55">
            {fix.was}
            <motion.span
              className="absolute left-0 right-0 top-1/2 h-[2px] origin-left bg-[#d6402f]"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.4 + i * 0.7, duration: 0.4, ease }}
            />
          </p>
          <motion.p
            className="flex items-center gap-2 text-[15px] font-extrabold"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.75 + i * 0.7, duration: 0.4, ease }}>
            <ArrowRight className="size-4 flex-none" strokeWidth={2.75} aria-hidden />
            <span className="rounded-md bg-secondary px-1.5">{fix.now}</span>
          </motion.p>
        </div>
      ))}
    </div>
  </Card>
);

/* ---------- 6. It says it better ---------- */

const BETTER = "I led the checkout redesign end to end: research, prototypes and the handoff to engineering. Fewer people dropped off at payment.";

const SaysItBetter: FC = () => (
  <Card>
    <Label>Your answer</Label>
    <p className="mt-2 text-[15px] font-semibold leading-relaxed text-primary/55">“I worked on a lot of design things and helped the team ship stuff.”</p>
    <motion.div
      className="mt-5 rounded-2xl border-[1.5px] border-primary bg-secondary p-4"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.5, ease }}>
      <Label className="text-primary/70">How you could have said it</Label>
      <p className="mt-2 text-[15px] font-bold leading-relaxed">
        “
        {BETTER.split(" ").map((word, i, all) => (
          <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 + i * 0.06, duration: 0.2 }}>
            {i < all.length - 1 ? `${word} ` : word}
          </motion.span>
        ))}
        ”
      </p>
    </motion.div>
    <p className="mt-3 text-xs font-semibold text-primary/55">Built from your resume and the posting.</p>
  </Card>
);

/* ---------- 7. It scores every answer ---------- */

const ANSWERS = [
  { q: "Tell me about yourself", score: 88 },
  { q: "A project you owned", score: 74 },
  { q: "Why this company", score: 81 },
  { q: "Why should we hire you", score: 85 },
];
const FIX_FIRST = ["Lead with the result, then the story", "Cut the fillers in answer two", "Name the tools you used"];
const RING = 2 * Math.PI * 34;

const ScoresEveryAnswer: FC = () => (
  <Card>
    <div className="flex items-center gap-5">
      <div className="relative size-24 flex-none">
        <svg viewBox="0 0 80 80" className="size-24 -rotate-90" aria-hidden>
          <circle cx="40" cy="40" r="34" fill="none" stroke="rgb(34 35 37 / 0.1)" strokeWidth="8" />
          <motion.circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            stroke="#e1f073"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={RING}
            initial={{ strokeDashoffset: RING }}
            animate={{ strokeDashoffset: RING * (1 - 0.82) }}
            transition={{ duration: 1.3, delay: 0.2, ease }}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-3xl font-black">82</span>
      </div>
      <div className="grid flex-1 gap-2">
        {ANSWERS.map((a, i) => (
          <div key={a.q}>
            <p className="flex justify-between text-xs font-bold">
              <span>{a.q}</span>
              <span className="tabular-nums">{a.score}</span>
            </p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary/10">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${a.score}%` }}
                transition={{ delay: 0.4 + i * 0.15, duration: 0.7, ease }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
    <Label className="mt-6">Fix before your next round</Label>
    <Stagger className="mt-2.5 grid gap-2" delay={1.1} gap={0.25}>
      {FIX_FIRST.map((fix) => (
        <Item key={fix} className="flex items-center gap-2.5 text-sm font-bold">
          <Check className="size-5 flex-none rounded-md bg-secondary p-0.5" strokeWidth={3} aria-hidden />
          {fix}
        </Item>
      ))}
    </Stagger>
  </Card>
);

const FEATURES = [
  { title: "It read the job.", line: "Questions written from the posting and your resume. Vague answer? It follows up.", Visual: ReadsTheJob },
  {
    title: "It checks your story.",
    line: "Every answer is read against your CV, your application and the job. A claim that doesn't line up gets caught here, not by the interviewer.",
    Visual: ChecksYourStory,
  },
  { title: "It knows who's talking.", line: "Speaker diarization splits the call into interviewer and you, synced to the recording.", Visual: KnowsWhoIsTalking },
  { title: "It hears every “um”.", line: "Pace, pauses, filler words and pitch, measured from your own voice.", Visual: HearsEveryUm },
  { title: "It corrects your words.", line: "Grammar, word choice and hedging, fixed line by line.", Visual: CorrectsYourWords },
  { title: "It says it better.", line: "A stronger version of each answer, built from your real experience.", Visual: SaysItBetter },
  { title: "It scores every answer.", line: "Then hands you the three fixes that lift your score the most.", Visual: ScoresEveryAnswer },
];

/** The pinned reel; with reduced motion, a plain list of the same features. */
const FeatureReel: FC = () => {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(0);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setOn(Math.min(FEATURES.length - 1, Math.max(0, Math.floor(p * FEATURES.length)))));

  if (still) {
    return (
      <section className="bg-primary py-16 text-white" aria-labelledby="reel-heading">
        <div className="mx-auto max-w-[1100px] px-4">
          <h2 id="reel-heading" className="text-sm font-extrabold uppercase tracking-[0.14em] text-secondary">
            What your interview report catches
          </h2>
          <div className="mt-8 grid gap-12">
            {FEATURES.map(({ title, line, Visual }) => (
              <div key={title} className="grid items-center gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="text-4xl font-black tracking-tight">{title}</h3>
                  <p className="mt-3 text-lg text-white/70">{line}</p>
                </div>
                <Visual />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const feature = FEATURES[on];
  return (
    <section ref={ref} className="relative bg-primary text-white" style={{ height: `${FEATURES.length * 85 + 40}vh` }} aria-labelledby="reel-heading">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pb-24 pt-14 lg:pb-0">
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-6 px-4 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <h2 id="reel-heading" className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.14em] text-secondary">
              <span className="tabular-nums">
                {String(on + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}
              </span>
              What your report catches
            </h2>
            <div className="mt-3 min-h-[120px] sm:mt-4 sm:min-h-[190px]">
              <AnimatePresence mode="wait">
                <motion.div key={feature.title} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.35, ease }}>
                  <h3 className="text-balance text-[clamp(2.1rem,5.5vw,4rem)] font-black leading-[1] tracking-[-0.03em]">{feature.title}</h3>
                  <p className="mt-4 max-w-[460px] text-base text-white/70 sm:text-lg">{feature.line}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-4 flex gap-1.5" aria-hidden>
              {FEATURES.map((f, i) => (
                <span key={f.title} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                  <motion.span className="block h-full rounded-full bg-secondary" animate={{ width: i <= on ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
                </span>
              ))}
            </div>
            <div className="mt-8 hidden lg:block" data-own-cta>
              <FreePrepCta placement="reel" look="dark" />
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[520px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 40, rotate: 1.5 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                exit={{ opacity: 0, y: -30, rotate: -1.5 }}
                transition={{ duration: 0.45, ease }}>
                <feature.Visual />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeatureReel;
