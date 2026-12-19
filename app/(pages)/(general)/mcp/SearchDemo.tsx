"use client";
import { useState } from "react";
import { Check, MapPin, Pause, Play, RotateCcw, Search, Sparkles } from "lucide-react";
import styles from "./demo.module.css";

export default function SearchDemo({ prompt }: { prompt: string }) {
  const [paused, pause] = useState(false);
  const [run, replay] = useState(0);
  const [done, finish] = useState(false);
  return (
    <section aria-label="Example MCP search" className={"rw-box " + styles.demo} data-paused={paused}>
      <div className="flex items-center justify-between gap-2">
        <small className="!inline-flex items-center gap-2">
          <Sparkles size={17} /> Example search
        </small>
        <div className="flex gap-1 motion-reduce:hidden">
          {!done && (
            <button type="button" aria-label={paused ? "Resume demo" : "Pause demo"} onClick={() => pause(!paused)}>
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          )}
          <button
            type="button"
            aria-label="Replay demo"
            onClick={() => {
              pause(false);
              finish(false);
              replay(run + 1);
            }}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
      <div key={run}>
        <div className={styles.prompt}>
          {prompt.split(" ").map((word, i) => (
            <span key={i} style={{ animationDelay: i * 55 + "ms" }}>
              {word}{" "}
            </span>
          ))}
        </div>
        <div className={styles.filters}>
          <span>
            <Search size={14} /> Product
          </span>
          <span>
            <MapPin size={14} /> Portugal
          </span>
          <span>
            <Check size={14} /> Score 80+
          </span>
        </div>
        <div className={styles.track}>
          <i onAnimationEnd={() => finish(true)} />
        </div>
        <div className={styles.result}>
          <div className={styles.score} aria-label="Sample hiring score 92 out of 100">
            92
          </div>
          <div>
            <strong className="text-lg">Product designer</strong>
            <p className="text-sm">Sample employer · Remote, EU</p>
            <p className="mt-1 flex items-center gap-1 text-emerald-800 font-semibold text-sm">
              <Check size={16} /> Open to applicants in Portugal
            </p>
          </div>
        </div>
        <p className="text-xs mt-4 text-primary/75">The circle shows the employer’s hiring score. Every company starts at 100.</p>
      </div>
    </section>
  );
}
