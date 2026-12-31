"use client";

import { useEffect, useRef, useState, type FC } from "react";

/** Long enough that it never pops up on the way past (owner, 2026-12-31: "hover for more than 4 or 5 seconds"). */
const REST_MS = 4000;
const WIDTH = 260;

/**
 * Rest on anything with `data-explain` for a few seconds, or stay on it with the keyboard, and it
 * says what it means. One listener for the whole page, so any server-rendered piece only needs the
 * attribute. ActivityTabs puts it on every Activity view.
 */
const Explainer: FC = () => {
  const [shown, setShown] = useState<{ text: string; left: number; top: number; above: boolean } | null>(null);
  const on = useRef<Element | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      clearTimeout(timer);
      on.current = null;
      setShown(null);
    };
    const rest = (event: Event) => {
      const target = event.target instanceof Element ? event.target.closest("[data-explain]") : null;
      if (target === on.current) return;
      stop();
      if (!target) return;
      on.current = target;
      timer = setTimeout(() => {
        const text = target.getAttribute("data-explain");
        if (!text || !target.isConnected) return;
        const box = target.getBoundingClientRect();
        const above = box.bottom + 120 > window.innerHeight;
        setShown({ text, left: Math.max(8, Math.min(box.left, window.innerWidth - WIDTH - 8)), top: above ? box.top - 8 : box.bottom + 8, above });
      }, REST_MS);
    };
    const key = (event: KeyboardEvent) => event.key === "Escape" && stop();
    document.addEventListener("pointerover", rest);
    document.addEventListener("focusin", rest);
    document.addEventListener("focusout", stop);
    document.addEventListener("pointerdown", stop);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", stop, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", rest);
      document.removeEventListener("focusin", rest);
      document.removeEventListener("focusout", stop);
      document.removeEventListener("pointerdown", stop);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", stop, true);
    };
  }, []);

  return (
    <div aria-live="polite">
      {shown ? (
        <div
          className="br-shadow pointer-events-none fixed z-50 rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-[#222325]"
          role="tooltip"
          style={{ left: shown.left, top: shown.top, maxWidth: WIDTH, transform: shown.above ? "translateY(-100%)" : undefined }}>
          {shown.text}
        </div>
      ) : null}
    </div>
  );
};

export default Explainer;
