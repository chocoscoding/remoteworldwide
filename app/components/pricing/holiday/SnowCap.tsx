"use client";

import { useEffect, useId, useRef, type FC } from "react";
import { SNOW_HEIGHT, SNOW_TOP, SnowCapEngine } from "./snowCapEngine";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * The snow on one plan card (snowCapEngine.ts). It sits at the card's top edge, from 1.5px outside
 * the border, so its underside follows the card's own rounded corners. A new `dust` number (the card
 * was hovered) dusts it off. Frames write straight to the SVG, so the card never re-renders while it
 * animates, and nothing runs while the snow is still. Reduce Motion keeps it whole and still.
 */
const SnowCap: FC<{ seed: number; dust: number }> = ({ seed, dust }) => {
  const id = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const moundRef = useRef<SVGPathElement>(null);
  const outerRef = useRef<SVGPathElement>(null);
  const sheenRef = useRef<SVGPathElement>(null);
  const bitsRef = useRef<SVGGElement>(null);
  const api = useRef<{ dust: () => void } | null>(null);

  useEffect(() => {
    const root = rootRef.current, svg = svgRef.current, bitsGroup = bitsRef.current;
    if (!root || !svg || !bitsGroup) return;
    const engine = new SnowCapEngine(seed);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const circles: SVGCircleElement[] = [];
    let raf = 0, last = 0;

    const draw = () => {
      const frame = engine.frame();
      svg.setAttribute("viewBox", `0 0 ${engine.width.toFixed(1)} ${SNOW_HEIGHT}`);
      moundRef.current?.setAttribute("d", frame.mound);
      outerRef.current?.setAttribute("d", frame.outer);
      sheenRef.current?.setAttribute("d", frame.sheen);
      while (circles.length < frame.bits.length) {
        const circle = document.createElementNS(SVG_NS, "circle");
        circle.setAttribute("fill", `url(#${id}-fill)`);
        bitsGroup.appendChild(circle);
        circles.push(circle);
      }
      circles.forEach((circle, i) => {
        const bit = frame.bits[i];
        if (!bit) {
          circle.setAttribute("r", "0");
          return;
        }
        circle.setAttribute("cx", bit.x.toFixed(1));
        circle.setAttribute("cy", bit.y.toFixed(1));
        circle.setAttribute("r", bit.r.toFixed(1));
        circle.setAttribute("opacity", bit.o.toFixed(2));
      });
    };

    const measure = () => {
      const card = root.closest("[data-card]");
      if (engine.resize(root.getBoundingClientRect().width, card ? card.getBoundingClientRect().height : 0)) draw();
    };

    const loop = (now: number) => {
      const dt = Math.min(3, (now - last) / 16.7);
      last = now;
      const busy = engine.step(now, dt);
      draw();
      raf = busy ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    const onMove = (event: PointerEvent) => {
      if (reduced.matches || event.pointerType === "touch") return;
      const rect = root.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * engine.width;
      const y = event.clientY - rect.top;
      if (x < -20 || x > engine.width + 20 || y < -12 || y > SNOW_HEIGHT + 8) {
        engine.leave();
        return;
      }
      if (engine.brush(x, y, performance.now())) wake();
    };

    api.current = {
      dust: () => {
        if (reduced.matches) return;
        measure();
        engine.dustOff(performance.now());
        wake();
      },
    };

    measure();
    draw();
    const settle = window.setTimeout(measure, 60);
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    const card = root.closest("[data-card]");
    if (card) observer.observe(card);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      api.current = null;
      circles.forEach((circle) => circle.remove());
    };
  }, [seed, id]);

  useEffect(() => {
    if (dust > 0) api.current?.dust();
  }, [dust]);

  return (
    <div
      ref={rootRef}
      aria-hidden
      className="pointer-events-none absolute -left-[1.5px] -right-[1.5px] z-[3]"
      style={{ top: -SNOW_TOP - 1.5, height: SNOW_HEIGHT }}>
      <svg ref={svgRef} width="100%" height={SNOW_HEIGHT} preserveAspectRatio="none" className="block overflow-visible">
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#f6f8fa" />
            <stop offset="1" stopColor="#d3dde5" />
          </linearGradient>
        </defs>
        <g style={{ filter: "drop-shadow(0 2px 2px rgba(34,35,37,0.18))" }}>
          <path ref={moundRef} fill={`url(#${id}-fill)`} />
          <path ref={outerRef} fill="none" stroke="rgba(34,35,37,0.14)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path ref={sheenRef} fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
          <g ref={bitsRef} />
        </g>
      </svg>
    </div>
  );
};

export default SnowCap;
