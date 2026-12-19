"use client";
import { useState } from "react";
import { Copy, Check } from "lucide-react";
export default function Examples({ prompts }: { prompts: string[][] }) {
  const [copied, set] = useState("");
  return (
    <div className="rw-prompts">
      {prompts.map(([id, title, prompt]) => (
        <article key={id}>
          <div className="flex items-center justify-between">
            <small>{id}</small>
            <button
              type="button"
              aria-label={"Copy prompt · " + title}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(prompt);
                  set(id);
                } catch {
                  set("manual" + id);
                }
              }}
            >
              {copied === id ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <h3>{title}</h3>
          <p>“{prompt}”</p>
          <span role="status" className="text-sm">
            {copied === id ? "Copied" : copied === "manual" + id ? "Select the prompt above to copy it." : ""}
          </span>
        </article>
      ))}
    </div>
  );
}
