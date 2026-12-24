"use client";

import { useEffect, useRef, type FC } from "react";

type Flake = { x: number; y: number; vx: number; vy: number; s: number; fall: number; ph: number; sw: number; op: number };

/**
 * Tiny specks of snow falling over the whole page during the holiday sale, which the cursor pushes
 * away and a quick swipe sweeps along. Clicking does nothing. One canvas behind the content, never
 * in the way of a click. Reduce Motion draws them once and leaves them still.
 */
const FallingSnow: FC<{ count?: number }> = ({ count = 40 }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = { x: -999, y: -999, vx: 0, vy: 0, at: 0 };
    let W = 0, H = 0, raf = 0, last = performance.now();

    const size = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    size();
    const make = (): Flake => {
      const r = Math.random();
      return { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, s: 1.6 + r * 2.2, fall: 0.3 + r * 0.6, ph: Math.random() * 6.28, sw: 0.6 + Math.random(), op: 0.55 + r * 0.45 };
    };
    const flakes = Array.from({ length: count }, make);

    const draw = () => {
      context.clearRect(0, 0, W, H);
      context.fillStyle = "#a9bccb";
      for (const f of flakes) {
        context.globalAlpha = f.op;
        context.beginPath();
        context.arc(f.x, f.y, f.s / 2, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const step = (now: number) => {
      const dt = Math.min(3, (now - last) / 16.7);
      last = now;
      const t = now / 1000, R = 120;
      mouse.vx *= Math.pow(0.85, dt);
      mouse.vy *= Math.pow(0.85, dt);
      for (const f of flakes) {
        const dx = f.x - mouse.x, dy = f.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < R && d > 0.1) {
          const k = 1 - d / R;
          f.vx += ((dx / d) * 0.55 + mouse.vx * 0.1) * k * dt;
          f.vy += ((dy / d) * 0.55 + mouse.vy * 0.1) * k * dt;
        }
        const drag = Math.pow(0.93, dt);
        f.vx *= drag;
        f.vy *= drag;
        f.x += (f.vx + Math.sin(t * f.sw + f.ph) * 0.45) * dt;
        f.y += (f.vy + f.fall) * dt;
        if (f.y > H + 30) Object.assign(f, { y: -30, x: Math.random() * W, vx: 0, vy: 0 });
        if (f.y < -60) f.y = -60;
        if (f.x < -30) f.x = W + 30;
        else if (f.x > W + 30) f.x = -30;
      }
      draw();
      raf = requestAnimationFrame(step);
    };

    const onMove = (event: PointerEvent) => {
      const now = performance.now(), dt = Math.max(16, now - mouse.at);
      if (mouse.at) {
        mouse.vx = ((event.clientX - mouse.x) / dt) * 16;
        mouse.vy = ((event.clientY - mouse.y) / dt) * 16;
      }
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      mouse.at = now;
    };
    const onLeave = () => {
      mouse.x = -999;
      mouse.y = -999;
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced.matches || document.hidden) {
        draw();
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const onResize = () => {
      size();
      draw();
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", start);
    reduced.addEventListener("change", start);
    start();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", start);
      reduced.removeEventListener("change", start);
    };
  }, [count]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
};

export default FallingSnow;
