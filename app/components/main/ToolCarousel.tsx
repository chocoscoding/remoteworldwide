"use client";

import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Users,
  ClipboardList,
  FileText,
  Gauge,
  Target,
  Mail,
  Zap,
  Puzzle,
  Mic,
  Plug,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const shortcuts = [
  ["Find referrals", "/tools/job-referral-finder", Users],
  ["Application tracker", "/tools/job-application-tracker", ClipboardList],
  ["Resume creator", "/tools/ai-resume-builder", FileText],
  ["ATS scorer", "/tools/ats-resume-checker", Gauge],
  ["Apply with AI", "/tools/ai-job-application", Target],
  ["Cover letter creator", "/tools/ai-cover-letter-generator", Mail],
  ["Application autofill", "/tools/job-application-autofill", Zap],
  ["Chrome extension", "/tools/chrome-extension", Puzzle],
  ["AI mock interview", "/tools/ai-mock-interview", Mic],
  ["Connect your AI assistant", "/mcp", Plug],
] as const;

export default function ToolCarousel() {
  const track = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copies, setCopies] = useState(4);

  useEffect(() => {
    const el = track.current!;
    const group = el.firstElementChild!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const resize = new ResizeObserver(() => {
      setCopies(2 + Math.ceil(el.clientWidth / Math.max(1, group.getBoundingClientRect().width)));
    });
    resize.observe(el);
    resize.observe(group);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(el);

    // Keep a full set before and after the viewport so swiping either way
    // always lands on the same tool at the wrap point.
    el.scrollLeft = group.getBoundingClientRect().width;
    const wrap = () => {
      if (el.contains(document.activeElement) && document.activeElement?.matches("a:focus-visible")) return;
      const width = group.getBoundingClientRect().width;
      if (el.scrollLeft < width * 0.5) el.scrollLeft += width;
      else if (el.scrollLeft >= width * 1.5) el.scrollLeft -= width;
    };
    el.addEventListener("scroll", wrap, { passive: true });
    return () => {
      motion.removeEventListener("change", sync);
      el.removeEventListener("scroll", wrap);
      resize.disconnect();
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (paused || reduced || hovered || !visible) return;
    const el = track.current!;
    let previous = performance.now();
    let fraction = 0;
    let id = 0;
    const advance = (now: number) => {
      fraction += Math.min(now - previous, 64) * 0.036;
      previous = now;
      if (fraction >= 1) {
        const pixels = Math.floor(fraction);
        el.scrollLeft += pixels;
        fraction -= pixels;
      }
      id = requestAnimationFrame(advance);
    };
    id = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(id);
  }, [paused, reduced, hovered, visible]);

  function move(direction: number) {
    setPaused(true);
    const el = track.current!;
    const links = Array.from(el.querySelectorAll("a"));
    const edge = el.getBoundingClientRect().left + Math.min(90, el.clientWidth * 0.14);
    const offsets = links.map((link) => link.getBoundingClientRect().left - edge);
    const left = direction > 0 ? offsets.find((x) => x > 1) : offsets.reverse().find((x) => x < -1);
    el.scrollBy({ left, behavior: reduced ? "instant" : "smooth" });
  }

  return (
    <nav
      className="rw-shortcuts"
      aria-label="Job search tools"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div
        className="rw-shortcut-track"
        ref={track}
        tabIndex={-1}
        onTouchStart={() => setPaused(true)}
        onWheel={(e) => {
          if (e.deltaX) setPaused(true);
        }}
        onFocus={(e) => {
          if (e.target.matches("a:focus-visible")) {
            setPaused(true);
            e.target.scrollIntoView({ inline: "center", block: "nearest", behavior: "instant" });
          }
        }}
      >
        {Array.from({ length: copies }, (_, i) => (
          <div key={i} className="rw-tool-set" aria-hidden={i !== 1}>
            {shortcuts.map(([name, href, Icon]) => (
              <Link key={href} href={href} className="rw-pill" tabIndex={i === 1 ? 0 : -1} prefetch={i === 1 ? undefined : false}>
                <Icon size={26} />
                {name}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <button className="rw-rail-prev" type="button" aria-label="Previous tools" onClick={() => move(-1)}>
        <ChevronLeft size={17} />
      </button>
      <button className="rw-rail-next" type="button" aria-label="Next tools" onClick={() => move(1)}>
        <ChevronRight size={17} />
      </button>
      {!reduced && (
        <button
          className="rw-rail-play"
          type="button"
          aria-label={paused ? "Play carousel" : "Pause carousel"}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
        </button>
      )}
    </nav>
  );
}
