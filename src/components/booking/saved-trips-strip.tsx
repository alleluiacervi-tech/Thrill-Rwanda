"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, X } from "lucide-react";
import { toggleSavedTrip, useSavedTrips } from "@/lib/saved-trips";

export type SavedTripSummary = { slug: string; name: string; image: string | null; days: number };

/** The trips this visitor saved, as a short row above the list. Nothing shows until one is saved. */
export function SavedTripsStrip({ trips }: { trips: SavedTripSummary[] }) {
  const saved = useSavedTrips();
  const list = saved.map((slug) => trips.find((t) => t.slug === slug)).filter((t): t is SavedTripSummary => !!t);
  if (!list.length) return null;
  return (
    <section aria-labelledby="saved-trips" className="mb-10 rounded-[var(--radius-card)] border border-[var(--line)] bg-bone-50 p-5">
      <h2 id="saved-trips" className="flex items-center gap-2 text-lg">
        <Heart className="size-4 fill-sun-400 text-sun-500" aria-hidden /> Your saved trips
      </h2>
      <ul className="no-bar mt-4 flex gap-3 overflow-x-auto pb-1">
        {list.map((t) => (
          <li key={t.slug} className="relative flex w-64 shrink-0 items-center gap-3 rounded-xl bg-white p-2 pr-9 ring-1 ring-[var(--line)]">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-bone-200">
              {t.image ? <Image src={t.image} alt="" fill sizes="56px" className="object-cover" /> : null}
            </span>
            <Link href={`/tours/${t.slug}`} className="min-w-0 text-sm font-semibold leading-tight after:absolute after:inset-0">
              <span className="line-clamp-2">{t.name}</span>
              <span className="mt-0.5 block text-xs font-normal text-[var(--ink-muted)]">{t.days} {t.days === 1 ? "day" : "days"}</span>
            </Link>
            <button
              type="button"
              onClick={() => toggleSavedTrip(t.slug)}
              aria-label={`Remove ${t.name} from saved trips`}
              className="absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-full text-[var(--ink-muted)] hover:bg-bone-100"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
