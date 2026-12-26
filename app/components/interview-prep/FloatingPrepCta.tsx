"use client";

import { useEffect, useState, type FC } from "react";
import FreePrepCta from "./FreePrepCta";
import s from "./freePrep.module.css";

/**
 * The call to action that rides along once the hero's own button has scrolled away. It steps aside
 * while another button is on screen (anything marked `data-own-cta`, such as the reel's), and from
 * the page's last act (`#prep-ask`, which has its own) down to the footer.
 */
const FloatingPrepCta: FC = () => {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("prep-hero");
    const ask = document.getElementById("prep-ask");
    if (!hero) return;
    const others = Array.from(document.querySelectorAll("[data-own-cta]"));
    let heroGone = false;
    let askShown = false;
    const othersShown = new Set<Element>();
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === hero) heroGone = !entry.isIntersecting;
        // On screen, or already scrolled past (the footer below has no button of its own to clash with).
        else if (entry.target === ask) askShown = entry.isIntersecting || entry.boundingClientRect.top < 0;
        else if (entry.isIntersecting) othersShown.add(entry.target);
        else othersShown.delete(entry.target);
      }
      setOn(heroGone && !askShown && othersShown.size === 0);
    });
    seen.observe(hero);
    if (ask) seen.observe(ask);
    for (const el of others) seen.observe(el);
    return () => seen.disconnect();
  }, []);

  return (
    <div className={s.float} data-on={on} aria-hidden={!on}>
      <FreePrepCta placement="floating" pulse tabIndex={on ? undefined : -1}>
        Start your free interview
      </FreePrepCta>
    </div>
  );
};

export default FloatingPrepCta;
