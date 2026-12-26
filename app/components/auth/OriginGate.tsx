"use client";

import { type FormEvent, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HeardFrom } from "@/app/lib/tracking/journey";
import { AuthLogo } from "./AuthIcons";
import { CountryField, HeardFromField, useCountryGuess } from "./OriginFields";
import { AuthFormError, authSubmit, brutalistLogoTile } from "./authStyles";

// Every signed-in account says which country it is from before it goes on (owner, 2026-12-26: "they
// must actually fill that answer before they can continue using the app. It's going to block them").
// Accounts made with Google or GitHub never saw the sign-up form, so a new one is also asked where it
// heard about us; older accounts get the country only. The backend decides what to ask
// (GET /api/account/origin) and checks the answer (PUT). The pop-up has no close button, ignores
// Escape and clicks outside, and comes back on the next page until it is answered.

/** Pages a person must still reach with the pop-up unanswered: reading the terms, confirming the address, leaving. */
const OPEN = /^\/(login|signup|verify-email|forgot-password|reset-password|account-deletion|privacy-policy|terms|print|probes|go|open|j)(\/|$)/;
const DONE_KEY = "rww:origin-done";

type Ask = { country: boolean; heardFrom: boolean };

export default function OriginGate() {
  const pathname = usePathname() ?? "/";
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;
  const [ask, setAsk] = useState<Ask | null>(null);

  useEffect(() => {
    if (status !== "authenticated" || !userId) {
      setAsk(null);
      return;
    }
    try {
      if (sessionStorage.getItem(DONE_KEY) === userId) return;
    } catch {
      /* Storage can be disabled: ask the backend each page instead. */
    }
    let cancelled = false;
    fetch("/api/account/origin", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { data?: { ask?: Ask } } | null) => {
        if (cancelled || !body?.data?.ask) return;
        if (!body.data.ask.country) {
          try {
            sessionStorage.setItem(DONE_KEY, userId);
          } catch {
            /* fine */
          }
          return;
        }
        setAsk(body.data.ask);
      })
      // A failed check never locks anyone out; the next page asks again.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [status, userId]);

  if (!ask || !userId || OPEN.test(pathname)) return null;
  return (
    <OriginDialog
      ask={ask}
      onDone={() => {
        try {
          sessionStorage.setItem(DONE_KEY, userId);
        } catch {
          /* fine */
        }
        setAsk(null);
      }}
    />
  );
}

function OriginDialog({ ask, onDone }: { ask: Ask; onDone: () => void }) {
  const guess = useCountryGuess();
  const [countryPick, setCountryPick] = useState("");
  const country = countryPick || guess || "";
  const [heardFrom, setHeardFrom] = useState<HeardFrom | "">("");
  const [heardOther, setHeardOther] = useState("");
  const [fieldError, setFieldError] = useState<{ country?: string; heardFrom?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!country) return setFieldError({ country: "Choose the country you are from" });
    if (ask.heardFrom && (!heardFrom || (heardFrom === "other" && !heardOther.trim()))) {
      return setFieldError({ heardFrom: "Tell us where you heard about us" });
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/account/origin", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          ...(ask.heardFrom ? { heardFrom, heardFromOther: heardFrom === "other" ? heardOther.trim() : undefined } : {}),
        }),
      });
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        setError(body?.message ?? "That didn't save. Try again.");
        return;
      }
      onDone();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogPrimitive.Root open modal>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-black/60" />
        <DialogPrimitive.Content
          aria-describedby="origin-gate-why"
          className="fixed top-1/2 left-1/2 z-[61] flex max-h-[calc(100dvh-1.5rem)] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto rounded-lg border-2 border-black bg-white p-6 text-primary drop-shadow-primary2 sm:p-8"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}>
          <div className="mb-5 flex flex-col items-center gap-3 text-center">
            <div className={brutalistLogoTile}>
              <AuthLogo aria-hidden={true} className="h-8 w-8 text-primary" />
            </div>
            <DialogPrimitive.Title className="text-balance font-bold text-xl leading-7">
              {ask.heardFrom ? "Welcome! Two quick questions" : "Which country are you from?"}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description id="origin-gate-why" className="-mt-2.5 text-pretty text-gray-600 text-sm">
              It helps us serve you better.
            </DialogPrimitive.Description>
          </div>
          <form className="space-y-4" noValidate onSubmit={submit}>
            <CountryField
              error={fieldError.country}
              id="origin-gate-country"
              label="Country"
              onChange={(code) => {
                setCountryPick(code);
                setFieldError({});
              }}
              value={country}
            />
            {ask.heardFrom && (
              <HeardFromField
                error={fieldError.heardFrom}
                id="origin-gate-heard"
                onChange={(value) => {
                  setHeardFrom(value);
                  setFieldError({});
                }}
                onOtherChange={(text) => {
                  setHeardOther(text);
                  setFieldError({});
                }}
                other={heardOther}
                value={heardFrom}
              />
            )}
            <AuthFormError message={error} />
            <Button className={cn("w-full rounded-md disabled:opacity-50", authSubmit)} disabled={saving} size="lg" type="submit" variant="brutalist-accent">
              {saving ? "Saving…" : "Continue"}
            </Button>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
