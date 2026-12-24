"use client";

import { useEffect, useState, type FC } from "react";
import "./holiday.css";

type Flight = { duration: number; path: string; wave: string; top: number; id: number };

const PATHS = ["hs-fly-level", "hs-fly-up", "hs-fly-down"];

/** One reindeer: body, head and antlers, and two leg poses that swap to gallop. */
const Reindeer: FC<{ x: number; delay: string; lead?: boolean }> = ({ x, delay, lead }) => (
  <g transform={`translate(${x} 30)`}>
    <path d="M12 20 L5 15 L10 24 Z M40 20 L49 8 L55 11 L47 27 Z M50 6 L45 2 L51 4 Z" fill="#222325" />
    <ellipse cx="29" cy="24" rx="18" ry="8.5" fill="#222325" />
    <ellipse cx="56" cy="9" rx="7.5" ry="4.5" fill="#222325" />
    <path
      d="M51 5 L48 -5 M49 -1 L44 -3 M48 -5 L45 -10 M48 -5 L51 -11 M54 5 L57 -5 M56 -1 L61 -3 M57 -5 L60 -10"
      fill="none"
      stroke="#222325"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {lead ? <circle cx="63.5" cy="9" r="3" fill="#e5484d" stroke="#222325" strokeWidth="1" /> : <circle cx="63.5" cy="9" r="2.2" fill="#e1f073" />}
    <g className="hs-leg-a" style={{ animationDelay: delay }}>
      <path d="M42 29 L52 38 L57 37 M38 30 L47 41 M17 29 L7 38 L2 37 M21 30 L12 41" fill="none" stroke="#222325" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g className="hs-leg-b" style={{ animationDelay: delay }}>
      <path d="M42 29 L44 37 L39 41 M38 30 L41 38 L36 42 M17 29 L21 37 L16 41 M21 30 L24 38 L20 42" fill="none" stroke="#222325" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </g>
);

const Twinkle: FC<{ x: number; y: number; size: number; delay: string }> = ({ x, y, size, delay }) => {
  const a = size, b = size * 0.27;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        className="hs-twinkle"
        style={{ animationDelay: delay }}
        d={`M0 ${-a} L${b} ${-b} L${a} 0 L${b} ${b} L0 ${a} L${-b} ${b} L${-a} 0 L${-b} ${-b} Z`}
        fill="#d9a521"
        stroke="#222325"
        strokeWidth="1"
      />
    </g>
  );
};

/**
 * Santa's sleigh with three reindeer and a "25% OFF" banner, flying across the screen in a wavy
 * line every so often during the holiday sale: first after 2.5s, then every 8 to 22s, on a level,
 * rising or falling path at a random height. Never in the way of a click; Reduce Motion keeps it away.
 */
const SleighFlyby: FC = () => {
  const [flight, setFlight] = useState<Flight | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0, seq = 0;
    const schedule = (ms: number) => {
      timer = window.setTimeout(() => {
        if (reduced.matches || document.hidden) {
          schedule(8000);
          return;
        }
        const duration = 7 + Math.random() * 4;
        seq += 1;
        setFlight({
          duration,
          path: PATHS[Math.floor(Math.random() * PATHS.length)],
          wave: Math.random() < 0.5 ? "hs-wave-a" : "hs-wave-b",
          top: Math.round(window.innerHeight * (0.15 + Math.random() * 0.55)),
          id: seq,
        });
        timer = window.setTimeout(() => {
          setFlight(null);
          schedule(8000 + Math.random() * 14000);
        }, duration * 1000 + 300);
      }, ms);
    };
    schedule(2500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!flight) return null;
  return (
    <div key={flight.id} aria-hidden className={`hs-sleigh ${flight.path}`} style={{ top: flight.top, animationDuration: `${flight.duration}s` }}>
      <div className={flight.wave}>
        <svg viewBox="0 0 560 110" width="100%" className="block overflow-visible">
          <Twinkle x={60} y={16} size={6} delay="0s" />
          <Twinkle x={128} y={10} size={5} delay="-.5s" />
          <Twinkle x={178} y={28} size={4} delay="-.8s" />
          <rect x="9" y="35" width="150" height="40" rx="3" fill="#222325" />
          <rect x="4" y="30" width="150" height="40" rx="3" fill="#e1f073" stroke="#222325" strokeWidth="2" />
          <text x="79" y="56" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="17" fontWeight="800" fill="#222325">
            25% OFF
          </text>
          <path d="M154 50 Q170 58 188 54" fill="none" stroke="#222325" strokeWidth="1.5" />
          <path d="M190 94 L292 94 Q306 94 309 80" fill="none" stroke="#d9a521" strokeWidth="3" strokeLinecap="round" />
          <path d="M208 80 L208 94 M276 80 L276 94" stroke="#d9a521" strokeWidth="3" />
          <rect x="214" y="34" width="26" height="30" rx="2" fill="#e1f073" stroke="#222325" strokeWidth="2" />
          <path d="M227 34 L227 64" stroke="#c62828" strokeWidth="2" />
          <path d="M227 34 Q218 24 221 33 M227 34 Q236 24 233 33" fill="none" stroke="#c62828" strokeWidth="2" strokeLinecap="round" />
          <rect x="242" y="42" width="22" height="22" rx="2" fill="#ffffff" stroke="#222325" strokeWidth="2" />
          <path d="M242 53 L264 53" stroke="#d9a521" strokeWidth="2" />
          <path d="M186 50 L206 50 Q210 70 226 70 L282 70 L292 50 L306 50 L296 82 L202 82 Q186 82 186 50 Z" fill="#c62828" stroke="#222325" strokeWidth="2" />
          <path d="M204 76 L290 76" stroke="#d9a521" strokeWidth="2.5" />
          <path d="M302 58 L512 56" stroke="#222325" strokeWidth="1.5" />
          <Reindeer x={330} delay="-.3s" />
          <Reindeer x={410} delay="-.15s" />
          <Reindeer x={490} delay="0s" lead />
        </svg>
      </div>
    </div>
  );
};

export default SleighFlyby;
