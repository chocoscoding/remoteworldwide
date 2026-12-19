"use client";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

type Access = { tier: "free" | "basic" | "pro" | "ultra"; limits: { fit: number | null }; fitUsed: number };
export function useFeatureAccess() {
  const { status, data } = useSession();
  const account = data?.user?.email;
  const [access, setAccess] = useState<Access>();
  useEffect(() => {
    let disposed = false;
    const refresh = async () => {
      if (status !== "authenticated") {
        setAccess(undefined);
        return;
      }
      try {
        const response = await fetch("/api/billing/access", { cache: "no-store" });
        const result = response.ok ? (await response.json()).data : undefined;
        if (!disposed) setAccess(result);
      } catch {
        if (!disposed) setAccess(undefined);
      }
    };
    void refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("rww-fit-used", refresh);
    return () => {
      disposed = true;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("rww-fit-used", refresh);
    };
  }, [status, account]);
  const tier = status === "authenticated" ? access?.tier : undefined;
  return {
    tier,
    paid: !!tier && tier !== "free",
    pro: tier === "pro" || tier === "ultra",
    remaining: access?.limits.fit == null ? null : Math.max(0, access.limits.fit - access.fitUsed),
  };
}
