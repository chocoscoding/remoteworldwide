"use client";

import { useRef, useState, type FC, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import SnowCap from "./SnowCap";
import "./holiday.css";

/**
 * A plan card during the holiday sale: snow on its top, and hovering it gives the card a little
 * shake that dusts the snow off (at most every 1.5s). Off the sale (`snow` false) it is the plain
 * card. The card's content stays server-rendered: it arrives as `children`.
 */
const HolidayCard: FC<{ snow: boolean; seed: number; className?: string; children: ReactNode }> = ({ snow, seed, className, children }) => {
  const [dust, setDust] = useState(0);
  const lastDust = useRef(0);
  const onEnter = () => {
    const now = Date.now();
    if (now - lastDust.current < 1500) return;
    lastDust.current = now;
    setDust((count) => count + 1);
  };
  if (!snow) return <div className={className}>{children}</div>;
  return (
    <div data-card="" onMouseEnter={onEnter} className={cn("relative", dust > 0 && (dust % 2 ? "hs-shake-a" : "hs-shake-b"), className)}>
      <SnowCap seed={seed} dust={dust} />
      {children}
    </div>
  );
};

export default HolidayCard;
