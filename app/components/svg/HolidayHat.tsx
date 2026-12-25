import { SVGProps } from "react";

/**
 * A Santa hat that sits on the round logo mark over the holidays (owner, 2026-12-25), drawn in the
 * mark's own units (LogoMini's viewBox) so it lines up at any size. It goes by itself on
 * HOLIDAY_HAT_UNTIL; the logo files stay as they are.
 */
export const HOLIDAY_HAT_UNTIL = Date.UTC(2027, 0, 7);

export const holidayHatOn = (now: number = Date.now()): boolean => now < HOLIDAY_HAT_UNTIL;

const HolidayHat = (props: SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20.71 20.7" overflow="visible" aria-hidden focusable="false" {...props}>
    <g transform="rotate(-16 9.4 3.2)" stroke="#231f20" strokeWidth=".6" strokeLinejoin="round">
      <path d="M3.4 2.2 C4.6 -3.6 9 -6.4 13.4 -5.6 C16.8 -5 19.6 -2.6 20.6 1.2 L18.6 1.5 C17.8 -0.9 16.4 -2 15.2 -1.6 L15.4 2.2 Z" fill="#c62828" />
      <path d="M8 -3.4 C9.6 -4.6 11.8 -4.8 13.4 -4.2" fill="none" stroke="#e5484d" strokeWidth=".7" strokeLinecap="round" opacity=".9" />
      <rect x="2.2" y="1.6" width="14.4" height="3.2" rx="1.6" fill="#fff" />
      <circle cx="20" cy="2.2" r="1.7" fill="#fff" />
    </g>
  </svg>
);

export default HolidayHat;
