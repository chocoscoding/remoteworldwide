"use client";

import { useMemo, useState, type FC, type PointerEvent, type ReactNode } from "react";
import { Briefcase, Building2, FileText, Globe, House, LayoutDashboard, LayoutGrid, Link2, LogIn, Mail, MousePointer2, Puzzle, Search, Tag, UserPlus, Wrench, CircleHelp } from "lucide-react";
import { FaFacebookF, FaGoogle, FaInstagram, FaLinkedinIn, FaProductHunt, FaRedditAlien, FaThreads, FaXTwitter, FaYoutube } from "react-icons/fa6";
import type { JourneySummary } from "@/app/lib/tracking/journeyTypes";
import { CARD_W, CARD_X, LEFT, PAID, SIGNED_UP, STILL_HERE, layout, mapData, routeOf, type Band, type Box, type MapData } from "@/app/lib/tracking/journeyMap";
import { percent } from "./Charts";
import { cn } from "@/lib/utils";

// The journey map (owner, 2026-12-26: "it sort of draws nodes of how the person got to our platform,
// if the person paid"; redrawn 2026-12-29, with the extension and who left added the same day). Came
// from, first page, account, extension, now: a card for each, and bands whose thickness is the people who went that way. Pointing at a card lights its own route
// through the map; pressing keeps it lit. Sign-ups with no known source start left out, because they
// are most of the total and flatten every real route; the switch puts them back.
// The numbers and positions: app/lib/tracking/journeyMap.ts.

const n = (value: number) => value.toLocaleString("en-GB");
/** Never "100%" for all but a few. */
const share = (part: number, whole: number) => {
  const of = whole ? part / whole : 0;
  return of > 0.995 && of < 1 ? `${Math.min(99.9, of * 100).toFixed(1)}%` : percent(of);
};
const people = (count: number) => `${n(count)} ${count === 1 ? "person" : "people"}`;

const ICON: Record<string, ReactNode> = {
  "c:Google": <FaGoogle />,
  "c:LinkedIn": <FaLinkedinIn />,
  "c:Facebook": <FaFacebookF />,
  "c:YouTube": <FaYoutube />,
  "c:Instagram": <FaInstagram />,
  "c:Threads": <FaThreads />,
  "c:X": <FaXTwitter />,
  "c:Reddit": <FaRedditAlien />,
  "c:Product Hunt": <FaProductHunt />,
  "c:Other search": <Search />,
  "c:Our mails": <Mail />,
  "c:Other sites": <Link2 />,
  "c:Direct": <MousePointer2 />,
  "l:Home": <House />,
  "l:Job board": <LayoutGrid />,
  "l:Job page": <Briefcase />,
  "l:Companies": <Building2 />,
  "l:Blog": <FileText />,
  "l:Tools": <Wrench />,
  "l:Pricing": <Tag />,
  "l:Sign up page": <UserPlus />,
  "l:Sign in page": <LogIn />,
  "l:Dashboard": <LayoutDashboard />,
  "l:Other pages": <Globe />,
  "x:Uses it": <Puzzle />,
  "x:Stopped": <Puzzle />,
  "x:Removed it": <Puzzle />,
  "x:Never": <Puzzle />,
};

/** Bands that are not a route worth following: unknown sources, never the extension, and those who left. */
const isQuiet = (band: Band) => [LEFT, STILL_HERE, "x:Never"].includes(band.to) || ["c:Not tracked", "l:Unknown"].includes(band.from);

const JourneyMap: FC<{ data: JourneySummary }> = ({ data }) => {
  const known = useMemo(() => mapData(data, false), [data]);
  const [asked, setEveryone] = useState(false);
  const everyone = asked || known.total === 0;
  const map = useMemo(() => (everyone ? mapData(data, true) : known), [data, everyone, known]);
  const drawn = useMemo(() => layout(map), [map]);

  const [pinned, setPinned] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [tip, setTip] = useState<{ band: Band; x: number; y: number } | null>(null);
  // A pinned card may not exist on the other view.
  const active = [over, pinned].find((id) => id && drawn.boxes.some((b) => b.id === id)) ?? null;
  const route = useMemo(() => (active ? routeOf(map, active) : null), [map, active]);

  if (!data.signups) return <p className="text-sm text-gray-500">No accounts were made in this range.</p>;

  const label = (id: string) => drawn.boxes.find((b) => b.id === id)?.label ?? "";
  const follow = (event: PointerEvent<SVGPathElement>, band: Band) => {
    const frame = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    setTip({ band, x: event.clientX - frame.left, y: event.clientY - frame.top });
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" className="min-h-5 text-sm text-gray-600">
          {active ? <Sentence id={active} map={map} /> : <Caption everyone={everyone} map={map} />}
        </p>
        {known.total > 0 && known.hidden > 0 ? (
          <div aria-label="Who is on the map" className="br-plain flex rounded-full bg-white p-0.5" role="group">
            {[
              { on: !everyone, set: false, text: "Known source", count: known.total },
              { on: everyone, set: true, text: "Everyone", count: data.signups },
            ].map((o) => (
              <button
                aria-pressed={o.on}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-black",
                  o.on ? "bg-[#222325] text-white" : "text-gray-600 hover:text-black",
                )}
                key={o.text}
                onClick={() => setEveryone(o.set)}
                type="button">
                {o.text} <span className={cn("tabular-nums", o.on ? "text-[#e1f073]" : "text-gray-500")}>{n(o.count)}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-xl bg-[#f9f8f1] p-4 sm:p-5">
        <div className="min-w-[1180px]">
          <div aria-hidden className="relative mb-2 h-5 text-xs font-semibold text-gray-500">
            {map.columns.map((column, i) => (
              <span className="absolute" key={column.key} style={{ left: `${CARD_X[i]}%` }}>
                {column.label}
              </span>
            ))}
          </div>
          <div
            className="relative"
            onKeyDown={(event) => {
              if (event.key === "Escape") setPinned(null);
            }}
            style={{ height: drawn.height }}>
            <svg aria-hidden className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox={`0 0 100 ${drawn.height}`}>
              {drawn.bands.map((band) => (
                <path
                  className="transition-[fill,opacity] duration-150 motion-reduce:transition-none"
                  d={ribbon(band, band.w)}
                  fill={isQuiet(band) ? "#222325" : "#dbe96a"}
                  key={band.key}
                  onPointerLeave={() => setTip(null)}
                  onPointerMove={(event) => follow(event, band)}
                  opacity={isQuiet(band) ? 0.09 : route ? 0.25 : tip?.band.key === band.key ? 1 : 0.7}
                />
              ))}
              {/* The lit route, over the rest: as thick as this card's own people. */}
              {route
                ? drawn.bands.map((band) => {
                    const count = route.links.get(band.key);
                    return count ? (
                      <path
                        className="pointer-events-none"
                        d={ribbon(band, count * drawn.scale)}
                        fill={band.to === LEFT ? "#f3c4b8" : band.to === STILL_HERE ? "#c9c9c4" : "#dbe96a"}
                        key={band.key}
                        stroke="#222325"
                        strokeWidth={1}
                        vectorEffect="non-scaling-stroke"
                      />
                    ) : null;
                  })
                : null}
            </svg>

            {drawn.boxes.map((box) => (
              <Card
                box={box}
                dim={Boolean(route && !route.nodes.has(box.id))}
                key={box.id}
                lit={route?.nodes.get(box.id) ?? null}
                on={active === box.id}
                onOver={setOver}
                onPress={() => setPinned(pinned === box.id ? null : box.id)}
                pressed={pinned === box.id}
                total={map.total}
              />
            ))}

            {tip ? (
              <div
                className="br-shadow pointer-events-none absolute z-10 w-max max-w-[240px] -translate-x-1/2 -translate-y-full rounded-lg bg-white px-3 py-2 text-xs"
                style={{ left: tip.x, top: tip.y - 12 }}>
                <p className="font-bold">
                  {label(tip.band.from)} → {label(tip.band.to)}
                </p>
                <p className="mt-0.5 tabular-nums text-gray-600">
                  {people(tip.band.count)}, {share(tip.band.count, drawn.boxes.find((b) => b.id === tip.band.from)?.count ?? 0)} of {label(tip.band.from)}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

const ribbon = (b: Band, w: number) => {
  const mid = (b.x0 + b.x1) / 2;
  const thick = Math.max(w, 1.5);
  return `M${b.x0},${b.y0} C${mid},${b.y0} ${mid},${b.y1} ${b.x1},${b.y1} L${b.x1},${b.y1 + thick} C${mid},${b.y1 + thick} ${mid},${b.y0 + thick} ${b.x0},${b.y0 + thick} Z`;
};

const Card: FC<{ box: Box; total: number; lit: number | null; on: boolean; dim: boolean; pressed: boolean; onOver: (id: string | null) => void; onPress: () => void }> = ({
  box,
  total,
  lit,
  on,
  dim,
  pressed,
  onOver,
  onPress,
}) => {
  const account = box.id === SIGNED_UP;
  const paid = box.id === PAID;
  const big = account || box.id.startsWith("p:");
  const count = lit ?? box.count;
  const second = count === box.count ? share(box.count, total) : `of ${n(box.count)}`;
  return (
    <button
      aria-label={`${box.label}: ${people(box.count)}, ${share(box.count, total)} of sign-ups`}
      aria-pressed={pressed}
      className={cn(
        "absolute flex cursor-pointer overflow-hidden rounded-xl border px-3 text-left outline-none transition-[opacity,border-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 motion-reduce:transition-none",
        big ? "flex-col justify-center" : "items-center gap-2.5",
        account ? "border-[#222325] bg-[#222325] text-white" : paid ? "br-shadow bg-[#e1f073] text-[#222325]" : box.id === LEFT ? "border-[#f3c4b8] bg-[#fdeae6] text-[#222325]" : "border-[#222325]/12 bg-white text-[#222325]",
        box.quiet && "text-gray-600",
        on && !account && "br-shadow",
        dim && "opacity-35",
      )}
      onBlur={() => onOver(null)}
      onClick={onPress}
      onFocus={() => onOver(box.id)}
      onPointerEnter={(event) => event.pointerType === "mouse" && onOver(box.id)}
      onPointerLeave={() => onOver(null)}
      style={{ left: `${box.x}%`, width: `${CARD_W}%`, top: box.y, height: box.h }}
      type="button">
      {big ? (
        <>
          <span className={cn("text-xs font-semibold", account ? "text-[#e1f073]" : "text-current")}>{box.label}</span>
          <span className="flex items-baseline gap-1.5">
            <span className={cn("font-extrabold leading-tight tabular-nums", account ? "text-4xl" : "text-xl")}>{n(count)}</span>
            {account && count === box.count ? null : <span className="text-xs tabular-nums opacity-70">{second}</span>}
          </span>
        </>
      ) : (
        <>
          <span aria-hidden className={cn("grid h-8 w-8 flex-none place-content-center rounded-lg text-[15px] [&_svg]:h-[15px] [&_svg]:w-[15px]", box.quiet ? "bg-gray-100" : "bg-[#f4f7d4]")}>
            {ICON[box.id] ?? <CircleHelp />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-bold leading-tight" title={box.label}>
              {box.label}
            </span>
            <span className="block text-xs tabular-nums text-gray-500">{second}</span>
          </span>
          <span className="text-lg font-extrabold tabular-nums">{n(count)}</span>
        </>
      )}
    </button>
  );
};

const Caption: FC<{ map: MapData; everyone: boolean }> = ({ map, everyone }) =>
  everyone || !map.hidden ? (
    <>Point at a card to follow its people.</>
  ) : (
    <>
      Left out: {n(map.hidden)} sign-ups with no known source{map.hiddenPaid ? `, ${n(map.hiddenPaid)} of them paid` : ""}.
    </>
  );

/** The lit card in words, for anyone who can't read it off the bands. */
const Sentence: FC<{ map: MapData; id: string }> = ({ map, id }) => {
  const own = map.columns.flatMap((c) => c.nodes).find((node) => node.id === id);
  if (!own) return null;
  const name = <b className="text-[#222325]">{own.label}</b>;
  const list = (links: { label: string; count: number }[]) =>
    links
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map((l) => `${l.label} ${n(l.count)}`)
      .join(", ");
  const mine = routeOf(map, id).nodes;
  const ended = `${mine.get(PAID) ? `${n(mine.get(PAID)!)} paid` : "None have paid yet"}, ${n(mine.get(LEFT) ?? 0)} left.`;
  if (id.startsWith("c:")) {
    return (
      <>
        {name}: {people(own.count)}. Landed on {list(map.links.filter((l) => l.from === id).map((l) => ({ label: l.to.slice(2), count: l.count })))}. {ended}
      </>
    );
  }
  if (id.startsWith("l:")) {
    return (
      <>
        {name}: first page for {people(own.count)}. Came from {list(map.links.filter((l) => l.to === id).map((l) => ({ label: l.from.slice(2), count: l.count })))}. {ended}
      </>
    );
  }
  if (id.startsWith("x:")) {
    return (
      <>
        {name}: {people(own.count)}, {share(own.count, map.total)} of sign-ups. {ended}
      </>
    );
  }
  return (
    <>
      {name}: {people(own.count)}
      {id === SIGNED_UP ? "" : `, ${share(own.count, map.total)} of sign-ups`}.
    </>
  );
};

export default JourneyMap;
