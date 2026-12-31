"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Clock3, Compass, MapPin, Plane, Search, Users } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The homepage's search, docked in the film as the best travel and airline
 * sites do: trips first, flights second, each asking only what its next page
 * uses. Trips open the trip list already filtered; flights open the flight
 * search already filled in (from Kigali, to, date, travellers).
 */

export type SearchPlace = { code: string; city: string; country: string };

const PLACES = ["Volcanoes National Park", "Nyungwe National Park", "Akagera National Park", "Lake Kivu", "Kigali", "Nyanza"] as const;
const LENGTHS = [
  { value: "", label: "Any length" },
  { value: "day", label: "A day" },
  { value: "short", label: "2 to 3 days" },
  { value: "long", label: "4 days or more" },
] as const;

function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function Field({ label, icon: Icon, children, className }: { label: string; icon: React.ElementType; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1 px-4 py-3 transition-colors focus-within:bg-bone-100/70 hover:bg-bone-100/70 sm:px-5", className)}>
      <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
        <Icon className="size-3.5 text-forest-700" aria-hidden />
        {label}
      </span>
      {children}
    </label>
  );
}

const control = "w-full min-w-0 appearance-none bg-transparent text-[0.9375rem] font-semibold text-[var(--ink)] outline-none";

export function HomeSearch({
  trips,
  flights,
  places,
  flightAction,
}: {
  trips: boolean;
  flights: boolean;
  places: SearchPlace[];
  /** "Search flights" while the shop sells online, else "Get a flight quote" (offer()). */
  flightAction: string;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"trips" | "flights">(trips ? "trips" : "flights");
  const [where, setWhere] = React.useState("");
  const [length, setLength] = React.useState("");
  const [to, setTo] = React.useState("");
  const [depart, setDepart] = React.useState(() => inDays(21));
  const [adults, setAdults] = React.useState("1");

  if (!trips && !flights) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === "trips") {
      const q = new URLSearchParams();
      if (where) q.set("destination", where);
      if (length) q.set("duration", length);
      router.push(`/tours${q.size ? `?${q}` : ""}`);
    } else {
      const q = new URLSearchParams({ from: "KGL", adults });
      if (to) q.set("to", to);
      if (depart) q.set("depart", depart);
      router.push(`/flights?${q}#flight-request`);
    }
  };

  const tabs = [
    trips && { key: "trips" as const, label: "Trips", icon: Compass },
    flights && { key: "flights" as const, label: "Flights", icon: Plane },
  ].filter(Boolean) as { key: "trips" | "flights"; label: string; icon: React.ElementType }[];

  return (
    <form
      onSubmit={submit}
      className="on-light w-full max-w-4xl rounded-[2px] bg-white p-2 text-[var(--ink)] shadow-[0_30px_60px_-24px_rgb(4_14_10/0.6)] ring-1 ring-black/5"
      data-placement="HOME_SEARCH"
    >
      {tabs.length > 1 ? (
        <div role="tablist" aria-label="What are you looking for?" className="flex gap-1 p-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-[2px] px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lake-600",
                tab === key ? "bg-forest-900 text-white" : "text-[var(--ink-muted)] hover:bg-bone-100",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-1 grid overflow-hidden rounded-xl border border-[var(--line)] sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))_auto] sm:divide-x sm:divide-[var(--line)] max-sm:divide-y max-sm:divide-[var(--line)]"
        style={{ "--cols": tab === "trips" ? 2 : 3 } as React.CSSProperties}
      >
        {tab === "trips" ? (
          <>
            <Field label="Where" icon={MapPin}>
              <select value={where} onChange={(e) => setWhere(e.target.value)} className={control}>
                <option value="">Anywhere in Rwanda</option>
                {PLACES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="How long" icon={Clock3}>
              <select value={length} onChange={(e) => setLength(e.target.value)} className={control}>
                {LENGTHS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </Field>
          </>
        ) : (
          <>
            <Field label="Kigali to" icon={Plane}>
              <select value={to} onChange={(e) => setTo(e.target.value)} className={control}>
                <option value="">Choose a city</option>
                {places.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.city} ({p.code})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Departure" icon={CalendarDays}>
              <input
                type="date"
                value={depart}
                min={inDays(1)}
                onChange={(e) => setDepart(e.target.value)}
                className={control}
                // The server and the visitor's browser may be on different days around midnight.
                suppressHydrationWarning
              />
            </Field>
            <Field label="Travellers" icon={Users}>
              <select value={adults} onChange={(e) => setAdults(e.target.value)} className={control}>
                {Array.from({ length: 9 }, (_, i) => String(i + 1)).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === "1" ? "adult" : "adults"}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}
        <div className="p-2">
          <button
            type="submit"
            data-service={tab === "trips" ? "TRIP" : "FLIGHT"}
            className="inline-flex h-full min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-sun-500 px-6 text-sm font-semibold text-forest-950 transition-colors hover:bg-sun-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-800"
          >
            <Search className="size-4" aria-hidden />
            {tab === "trips" ? "Find trips" : flightAction}
          </button>
        </div>
      </div>

      <p className="px-3 pb-1.5 pt-2.5 text-xs text-[var(--ink-muted)]">
        {tab === "trips" ? (
          <>
            Rather have it planned for you?{" "}
            <Link href="/enquire" className="font-semibold text-forest-800 underline underline-offset-2">
              Plan your journey
            </Link>
          </>
        ) : (
          <>Fares from Kigali across airlines, shown in your own currency.</>
        )}
      </p>
    </form>
  );
}
