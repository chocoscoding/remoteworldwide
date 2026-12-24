"use client";

import { useSearchParams } from "next/navigation";

// The board's heading follows the address in the browser: the cached page cannot read ?status=.
export default function BoardHeading() {
  return useSearchParams().get("status") === "archived" ? "Archived remote jobs" : "Remote jobs worldwide";
}
