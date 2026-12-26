"use client";

import { useEffect, useRef, useState, type FC, type PointerEvent } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import s from "./freePrep.module.css";

// The hero (owner, 2026-12-26: "the previous hero with the laptop", "a communication flow being
// animated in the laptop like an interview prep is going on"). The laptop's screen plays a whole
// exchange on a loop: the interviewer asks, your answer comes in as live captions, a follow-up
// lands, and the report's notes pop out beside the laptop as it hears them. Scroll tilts the laptop
// back and lifts the notes faster (parallax); the pointer leans it a little. One note is the
// consistency check (owner: answers are read against the CV, the application and the job). Decorative.

type Note = { label: string; value: string; flag?: boolean };
type Turn = { who: "interviewer" | "you"; text: string; notes?: Note[] };

const SCRIPT: Turn[] = [
  { who: "interviewer", text: "Tell me about yourself." },
  {
    who: "you",
    text: "I'm a product designer. Um, for six years I've led checkout and onboarding.",
    notes: [
      { label: "Filler word", value: "“um” ×1" },
      { label: "Doesn't match your CV", value: "CV says four years", flag: true },
    ],
  },
  { who: "interviewer", text: "What changed because of your checkout work?" },
  { who: "you", text: "I think maybe drop-off fell. We rebuilt payment and support tickets went down.", notes: [{ label: "Hedging", value: "“I think maybe”" }] },
  { who: "interviewer", text: "Follow-up: how did you measure that?" },
  { who: "you", text: "We tracked drop-off at payment for six weeks before and after launch.", notes: [{ label: "Pace", value: "138 wpm, steady" }] },
];

const WORD_MS = { interviewer: 150, you: 120 } as const;
const HOLD_MS = 1300;
const turnMs = (turn: Turn) => turn.text.split(" ").length * WORD_MS[turn.who] + HOLD_MS;

const BARS = Array.from({ length: 18 }, (_, i) => ((i * 37) % 11) / 16);

/** One line of the call, its words arriving at speaking pace. */
const Line: FC<{ turn: Turn; typing: boolean }> = ({ turn, typing }) => {
  const you = turn.who === "you";
  const words = turn.text.split(" ");
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.35 }}
      className={cn("flex", you ? "justify-end" : "justify-start")}>
      <p
        className={cn(
          "max-w-[86%] rounded-[0.9em] px-[0.9em] py-[0.55em] leading-snug",
          you ? "rounded-br-[0.25em] bg-secondary text-primary" : "rounded-bl-[0.25em] bg-white/10 text-white",
        )}>
        <span className={cn("block text-[0.7em] font-extrabold uppercase tracking-[0.12em]", you ? "text-primary/60" : "text-secondary")}>
          {you ? "You" : "Interviewer"}
        </span>
        {words.map((word, i) => (
          <motion.span
            key={i}
            initial={typing ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ delay: (i * WORD_MS[turn.who]) / 1000, duration: 0.15 }}>
            {i < words.length - 1 ? `${word} ` : word}
          </motion.span>
        ))}
      </p>
    </motion.li>
  );
};

/** The laptop's screen: who is speaking, the running transcript, the timer. */
const CallScreen: FC<{ step: number; still: boolean }> = ({ step, still }) => {
  const turn = SCRIPT[step];
  const speaking = turn.who;
  const shown = SCRIPT.slice(Math.max(0, step - 2), step + 1);
  const [seconds, setSeconds] = useState(72);
  useEffect(() => {
    if (still) return;
    const t = setInterval(() => setSeconds((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [still]);
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="absolute inset-0 grid grid-rows-[auto_1fr_auto] gap-[3%] p-[3.5%] text-[clamp(9px,1.25vw,13px)] text-white">
      <div className="flex items-center justify-between font-extrabold uppercase tracking-[0.08em] text-white/60">
        <span className="flex items-center gap-1.5 text-white">
          <span className="size-[0.6em] animate-pulse rounded-full bg-[#ff4d3d]" />
          Live interview
        </span>
        <span className="hidden sm:inline">Product Designer · Remote</span>
        <span className="tabular-nums">{clock}</span>
      </div>

      <div className="grid min-h-0 grid-cols-[30%_1fr] gap-[4%]">
        {/* Who is speaking */}
        <div className="flex flex-col items-center justify-center gap-[10%] rounded-[0.9em] bg-white/[0.04]">
          <div className="flex flex-col items-center gap-[0.6em]">
            <div className={cn(s.orb, "w-[52%] transition-opacity duration-300", speaking === "interviewer" ? "opacity-100" : "opacity-40 [animation-play-state:paused]")} />
            <span className={cn("font-extrabold", speaking === "interviewer" ? "text-secondary" : "text-white/45")}>Interviewer</span>
          </div>
          <div className="flex w-[78%] flex-col items-center gap-[0.5em]">
            <span className={cn(s.bars, "w-full justify-center", speaking === "you" ? "opacity-100" : "opacity-25 [&>span]:[animation-play-state:paused]")} style={{ height: "1.8em" }}>
              {BARS.map((delay, i) => (
                <span key={i} style={{ animationDelay: `${delay.toFixed(2)}s` }} />
              ))}
            </span>
            <span className={cn("font-extrabold", speaking === "you" ? "text-white" : "text-white/45")}>You</span>
          </div>
        </div>

        {/* The running transcript */}
        <ul className="flex min-h-0 flex-col justify-end gap-[0.6em] overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((t, i) => (
              <Line key={SCRIPT.indexOf(t)} turn={t} typing={!still && i === shown.length - 1} />
            ))}
          </AnimatePresence>
        </ul>
      </div>

      <div className="flex items-center gap-2 rounded-[0.7em] border border-white/15 px-[3%] py-[1.8%] font-bold text-white/70">
        <span className={cn(s.speaking, "scale-75")} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {speaking === "interviewer"
              ? turn.text.startsWith("Follow-up")
                ? "Following up on your answer…"
                : "Interviewer is asking…"
              : "Listening, checking it against your CV and application…"}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
};

const HeroCall: FC = () => {
  const still = Boolean(useReducedMotion());
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(still ? 3 : 0);
  const [notes, setNotes] = useState<Note[]>([]);

  // Play the script, one turn after another, then start over.
  useEffect(() => {
    if (still) return;
    const turn = SCRIPT[step];
    const noteAt = turn.notes ? setTimeout(() => setNotes((n) => [...n, ...turn.notes!].slice(-3)), turnMs(turn) * 0.55) : undefined;
    const next = setTimeout(() => {
      const last = step === SCRIPT.length - 1;
      if (last) setNotes([]);
      setStep(last ? 0 : step + 1);
    }, turnMs(turn));
    return () => {
      clearTimeout(next);
      if (noteAt) clearTimeout(noteAt);
    };
  }, [step, still]);

  // Parallax: scrolling away tilts the laptop back and lifts the notes faster than the laptop.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const tilt = useTransform(scrollYProgress, [0, 1], [0, 16]);
  const laptopY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const notesY = useTransform(scrollYProgress, [0, 1], [0, -180]);
  // The pointer leans it a little.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const lean = { stiffness: 90, damping: 18 };
  const leanY = useSpring(useTransform(px, (v) => v * 8), lean);
  const leanX = useSpring(useTransform(py, (v) => v * -6), lean);
  const rotateX = useTransform([tilt, leanX], ([a, b]) => (a as number) + (b as number));
  const notesX = useSpring(useTransform(px, (v) => v * 22), lean);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width - 0.5);
    py.set((e.clientY - box.top) / box.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  const shownNotes = still ? SCRIPT.flatMap((t) => t.notes ?? []).slice(-3) : notes;

  return (
    <div ref={ref} className="relative [perspective:1400px]" aria-hidden onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div style={still ? undefined : { rotateX, rotateY: leanY, y: laptopY }} className="relative w-full max-w-[680px] origin-bottom sm:w-[86%]">
        {/* Lid */}
        <div className="relative rounded-t-[20px] rounded-b-[6px] border-[1.5px] border-primary bg-primary p-[2.8%] pb-[3.4%]">
          <span className="absolute left-1/2 top-[1.1%] size-1.5 -translate-x-1/2 rounded-full bg-secondary" />
          <div className="relative aspect-[16/10] overflow-hidden rounded-[6px] bg-[#131416]">
            <CallScreen step={step} still={still} />
          </div>
        </div>
        {/* Base */}
        <div className="relative -mx-[5%] h-4 rounded-b-[22px] border-[1.5px] border-t-0 border-primary bg-[#e9e8e0]">
          <span className="absolute left-1/2 top-0 h-1.5 w-[18%] -translate-x-1/2 rounded-b-lg bg-[#cfcec4]" />
        </div>
        <div className="mx-[6%] h-6 rounded-[50%] bg-[radial-gradient(closest-side,rgba(34,35,37,0.22),transparent)]" />
      </motion.div>

      {/* What the report notes as it listens */}
      <motion.ul style={still ? undefined : { y: notesY, x: notesX }} className="pointer-events-none absolute right-0 top-[12%] hidden w-[205px] flex-col gap-2.5 sm:flex lg:-right-4">
        <AnimatePresence>
          {shownNotes.map((note) => (
            <motion.li
              key={note.label}
              layout
              initial={{ opacity: 0, x: 30, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className={cn("br-shadow rounded-xl px-3.5 py-2 text-primary", note.flag ? "bg-[#ffe1dc]" : "bg-white")}>
              <p className={cn("text-[10px] font-extrabold uppercase tracking-[0.12em]", note.flag ? "text-[#b8321f]" : "text-primary/55")}>{note.label}</p>
              <p className="text-sm font-extrabold">{note.value}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      <motion.p
        style={still ? undefined : { y: notesY }}
        className="pointer-events-none absolute -top-5 left-[8%] hidden rounded-full border-[1.5px] border-primary bg-secondary px-3.5 py-2 text-xs font-extrabold sm:block">
        Questions from your posting
      </motion.p>
    </div>
  );
};

export default HeroCall;
