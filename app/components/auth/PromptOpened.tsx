"use client";

import { useEffect } from "react";
import { promptOf, promptOpened } from "@/app/lib/tracking/journey";

/**
 * On /login and /signup: counts the sign-in prompt that sent them here (`?via=`) as opened, once,
 * and notes it for the backend (app/lib/tracking/journey.ts). Nothing renders. Without `via`
 * nothing is counted: someone who typed the address was not sent by a prompt.
 */
export default function PromptOpened({ via }: { via?: string | string[] }) {
  const prompt = promptOf(Array.isArray(via) ? via[0] : via);
  useEffect(() => {
    if (!prompt) return;
    const key = `rww:prompt-opened:${prompt}`;
    try {
      // A reload or the switch between sign in and sign up is not a second opening.
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* Storage can be disabled; count it anyway. */
    }
    promptOpened(prompt);
  }, [prompt]);
  return null;
}
