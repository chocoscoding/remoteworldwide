"use client";
import { LocateFixed, Search } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { countryName } from "@/app/lib/jobs/locationChoice";
import { confirmedCountry, setCountry, subscribe } from "@/app/lib/jobs/countryPreference";
import CountrySelect from "./CountrySelect";

export function useCountry() {
  return useSyncExternalStore(subscribe, confirmedCountry, () => "");
}

type LocationStatus = "idle" | "pending" | "found" | "unavailable";

async function timeZoneCountry() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone || !zone.includes("/") || zone.startsWith("Etc/")) return "";
    const { getTimezone } = await import("countries-and-timezones");
    // Shared zones list the representative country first, e.g. NG for Africa/Lagos.
    const code = getTimezone(zone)?.countries[0];
    return code && countryName(code) ? code : "";
  } catch {
    return "";
  }
}

function LocationButton({ country, chooseManually }: { country: string; chooseManually: () => void }) {
  const [status, setStatus] = useState<LocationStatus>("idle");
  const request = useRef(0);
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => {
    function cancel() {
      request.current++;
      window.clearTimeout(timeout.current);
    }
    const unsubscribe = subscribe(() => {
      cancel();
      setStatus("idle");
    });
    return () => {
      cancel();
      unsubscribe();
    };
  }, []);

  async function locate() {
    const id = ++request.current;
    setStatus("pending");
    function finish(code = "") {
      if (id !== request.current) return;
      window.clearTimeout(timeout.current);
      request.current++;
      if (code) {
        setCountry(code);
        setStatus("found");
      } else {
        setStatus("unavailable");
      }
    }

    timeout.current = window.setTimeout(() => finish(), 3000);
    const zone = await timeZoneCountry();
    if (id !== request.current) return;
    if (zone) return finish(zone);
    if (!navigator.geolocation) return finish();

    try {
      const [position, { iso1A2Code }] = await Promise.all([
        new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 2800, maximumAge: 0 }),
        ),
        import("@rapideditor/country-coder"),
      ]);
      const { longitude, latitude, accuracy } = position.coords;
      const device = iso1A2Code([longitude, latitude]);
      finish(device && countryName(device) && accuracy <= 100000 ? device : "");
    } catch {
      finish();
    }
  }

  const found = status === "found" && countryName(country);
  return (
    <div className="rw-locate" aria-live="polite">
      <button type="button" className="rw-pill" disabled={status === "pending"} onClick={found ? chooseManually : locate}>
        <LocateFixed size={15} aria-hidden />
        {found || (status === "pending" ? "Finding location…" : "Use my location")}
      </button>
      {status === "unavailable" && <span>Location unavailable. Pick your country above.</span>}
    </div>
  );
}

export function HomeJobSearch() {
  const country = useCountry();
  const [open, setOpen] = useState(false);
  return (
    <>
      <form action="/jobs" role="search" className="rw-search">
        <label>
          <Search size={20} />
          <input name="search" aria-label="Search jobs" placeholder="Job title, skill or company" maxLength={120} />
        </label>
        <CountrySelect value={countryName(country) ? country : ""} open={open} onOpenChange={setOpen} />
        <button type="submit">Search</button>
      </form>
      <LocationButton country={country} chooseManually={() => setOpen(true)} />
    </>
  );
}
