"use client";
import { useEffect, useState } from "react";

const key = "rww:resume-check-used";
function localUsed() {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function writeLocal(used: boolean) {
  try {
    if (used) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    /* Server remains authoritative. */
  }
}

// A hint for instant feedback across tabs. Revalidate with the server when
// the network changes. Never put the address or a resume in local storage.
export function useGuestCheck(guest: boolean) {
  const [used, setUsed] = useState(false);
  useEffect(() => {
    if (!guest) return;
    let latest = 0;
    const sync = async () => {
      const id = ++latest;
      setUsed(localUsed());
      try {
        const response = await fetch("/api/public/score", { cache: "no-store" });
        if (!response.ok) return;
        const value = (await response.json()).data?.used;
        if (id !== latest || typeof value !== "boolean") return;
        writeLocal(value);
        setUsed(value);
      } catch {
        /* The POST enforces the same limit. */
      }
    };
    const changed = () => {
      latest++;
      setUsed(localUsed());
    };
    const storage = (e: StorageEvent) => {
      if (e.key === key || !e.key) void sync();
    };
    void sync();
    window.addEventListener(key, changed);
    window.addEventListener("storage", storage);
    window.addEventListener("online", sync);
    return () => {
      latest++;
      window.removeEventListener(key, changed);
      window.removeEventListener("storage", storage);
      window.removeEventListener("online", sync);
    };
  }, [guest]);
  function markUsed() {
    writeLocal(true);
    window.dispatchEvent(new Event(key));
    setUsed(true);
  }
  return { used: guest && used, markUsed };
}
