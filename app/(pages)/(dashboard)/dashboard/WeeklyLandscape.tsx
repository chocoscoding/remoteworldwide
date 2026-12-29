// Decorative landscape for the weekly goal. All progress is conveyed in text.
export default function WeeklyLandscape() {
  return (
    <svg aria-hidden="true" viewBox="0 0 560 218" preserveAspectRatio="xMaxYMax meet"
      className="pointer-events-none absolute bottom-0 right-0 hidden h-full w-[54%] lg:block">
      <defs>
        <linearGradient id="ridge-fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".4" stopColor="white" />
        </linearGradient>
        <mask id="horizon">
          <rect width="560" height="218" fill="url(#ridge-fade)" />
        </mask>
      </defs>
      <g mask="url(#horizon)">
        <circle cx="391" cy="132" r="122" fill="#d7ed86" opacity=".035" />
        <circle cx="391" cy="132" r="95" fill="#d7ed86" opacity=".055" />
        <circle cx="391" cy="132" r="70" fill="#d7ed86" opacity=".085" />
        <path d="M0 160Q70 110 140 136T286 126T448 133Q509 129 560 91V218H0Z" fill="#364937" />
        <path d="M0 181Q71 119 200 159C345 205 448 73 560 127V218H0Z" fill="#536849" />
        <path d="M0 189C184 222 286 91 391 99C465 102 500 169 560 183V218H0Z" fill="#81995d" />
        <path d="M391 99C439 120 316 132 368 154S419 189 359 218H289C429 172 295 170 348 136Q353 132 387 116Q404 108 391 99Z" fill="#c4d78c" />
        <path d="M0 167C175 121 245 217 323 218H0Z" fill="#324732" />
        <path d="M560 139Q451 142 374 218H560Z" fill="#3b5338" />
        <path d="M560 183Q496 181 439 218H560Z" fill="#2c402f" />
        <path d="M391 100V39" stroke="#f7f8f2" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M392 41C407 30 420 54 438 41L433 54L438 64C418 76 409 53 392 64Z" fill="#e1f073" />
        <g fill="none" stroke="#cdddab" strokeWidth="2" strokeLinecap="round">
          <path d="M229 81q8 -1 12 5q3 -8 11 -9M262 58q6 0 9 4q2 -6 8 -6M291 83q5 0 7 3q2 -5 7 -5" />
        </g>
      </g>
    </svg>
  );
}
