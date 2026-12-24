import type { FC } from "react";
import "./holiday.css";

// The still parts of the holiday sale on /pricing (owner, 2026-12-24): the hero's sale badge and
// 25% sticker, the closing panel's string of lights and snow, and the drifts along the page's foot.
// Server-rendered; their motion is CSS and stops under Reduce Motion.

/** "Holiday sale, until 28 January", above the hero headline. */
export const SaleBadge: FC<{ lastDay: string }> = ({ lastDay }) => (
  <p className="mb-5 inline-flex items-center gap-2 rounded-full border-[1.5px] border-primary px-3.5 py-1.5 text-[13px] font-bold">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c62828" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M2 12h20M12 2v20m8-6-4-4 4-4M4 8l4 4-4 4m12-12-4 4-4-4m0 16 4-4 4 4" />
    </svg>
    Holiday sale, until {lastDay}
  </p>
);

/** The red "25% OFF" sticker by the headline, hidden on a phone. */
export const SaleSticker: FC<{ percentOff: number }> = ({ percentOff }) => (
  <div
    aria-hidden
    className="hs-wiggle absolute right-0 top-4 hidden h-[118px] w-[118px] flex-col items-center justify-center rounded-full border-2 border-primary bg-[#c62828] text-white shadow-[4px_4px_0_#222325] md:flex lg:-right-10"
    style={{ transform: "rotate(-10deg)" }}>
    <span className="absolute inset-1.5 rounded-full border-2 border-dashed border-[#d9a521]" />
    <span className="text-4xl font-extrabold leading-none tracking-tight">{percentOff}%</span>
    <span className="text-[13px] font-extrabold tracking-[0.16em] text-[#f4d27a]">OFF</span>
  </div>
);

const BULB_COLOURS = ["#c62828", "#d9a521", "#e1f073"];
const BULBS = Array.from({ length: 16 }, (_, i) => {
  const x = (i + 0.5) / 16;
  return { left: `calc(${(x * 100).toFixed(2)}% - 5px)`, top: Math.round(6 + Math.abs(Math.sin(x * Math.PI * 8)) * 16), color: BULB_COLOURS[i % 3], delay: `${(-(i % 5) * 0.4).toFixed(1)}s` };
});
const FLAKES = Array.from({ length: 26 }, (_, i) => {
  const r = ((i * 7919) % 97) / 97;
  return { left: `${(i * 37) % 100}%`, size: 2 + Math.round(r * 4), opacity: 0.35 + r * 0.5, duration: `${(6 + r * 7).toFixed(1)}s`, delay: `${(-r * 12).toFixed(1)}s` };
});

/** A string of red, gold and lime lights along the top of the dark closing panel, and snow falling inside it. */
export const PanelLights: FC = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0">
    <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="absolute left-0 top-0 block h-[34px] w-full">
      <path
        d="M0 4 Q62 30 125 6 Q187 30 250 6 Q312 30 375 6 Q437 30 500 6 Q562 30 625 6 Q687 30 750 6 Q812 30 875 6 Q937 30 1000 4"
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
    {BULBS.map((bulb) => (
      <span
        key={bulb.left}
        className="hs-bulb absolute h-3.5 w-2.5"
        style={{ left: bulb.left, top: bulb.top, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: bulb.color, boxShadow: `0 0 12px ${bulb.color}`, animationDelay: bulb.delay }}
      />
    ))}
    {FLAKES.map((flake, i) => (
      <span
        key={i}
        className="hs-flake"
        style={{ left: flake.left, width: flake.size, height: flake.size, opacity: flake.opacity, animationDuration: flake.duration, animationDelay: flake.delay }}
      />
    ))}
  </div>
);

/** Two layers of soft snow drifts along the bottom of the page. */
export const SnowDrifts: FC = () => (
  <svg
    viewBox="0 0 1440 200"
    preserveAspectRatio="none"
    aria-hidden
    className="pointer-events-none absolute bottom-0 left-0 z-0 block h-[190px] w-full"
    style={{ filter: "drop-shadow(0 -1px 2px rgba(34,35,37,0.08))" }}>
    <defs>
      <linearGradient id="hs-drift-back" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f2f5f8" />
        <stop offset="1" stopColor="#dde5ec" />
      </linearGradient>
      <linearGradient id="hs-drift-front" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#e9eef2" />
      </linearGradient>
    </defs>
    <path d="M0 46 C130 30 230 98 400 112 C540 124 640 96 770 104 C900 112 990 58 1110 48 C1240 38 1330 20 1440 14 L1440 200 L0 200 Z" fill="url(#hs-drift-back)" />
    <path d="M0 104 C110 86 220 140 380 152 C520 163 690 140 850 156 C990 170 1090 116 1230 100 C1330 90 1400 88 1440 90 L1440 200 L0 200 Z" fill="url(#hs-drift-front)" />
  </svg>
);
