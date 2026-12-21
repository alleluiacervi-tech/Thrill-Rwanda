import { Money } from "@/components/currency/local-price";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import { Media } from "@/components/ui/media";
import { formatRun } from "@/lib/departure-rules";
import type { Departure, TemberaTrip } from "@/lib/departures";
import { cn } from "@/lib/utils";

/**
 * Tembera i Wacu as three products: 3, 5 and 10 days. Each card has one
 * fixed price per person and the group dates it runs on. While trips are
 * "request only" (Admin → Launch) a date leads to a request for a place;
 * nothing is booked or charged until the desk confirms it in writing.
 */

const tripName = (name: string) => name.replace(/^Tembera i Wacu:\s*/, "");

const dateHref = (trip: TemberaTrip, d: Departure, direct: boolean) =>
  direct && d.seatsLeft > 0
    ? `/tours/${trip.slug}?from=${d.startsOn}#book`
    : `/enquire?journey=TEMBERA&subject=${encodeURIComponent(`${trip.name}, ${formatRun(d.startsOn, d.lastDay)}`)}`;

function seats(left: number) {
  if (left < 1) return "Full, waiting list";
  if (left <= 5) return `${left} ${left === 1 ? "place" : "places"} left`;
  return `${left} places`;
}

export function TemberaTrips({ trips, bookable }: { trips: TemberaTrip[]; bookable: boolean }) {
  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {trips.map((trip) => {
        const direct = bookable && !trip.enquiryOnly;
        const days = trip.itinerary.split("\n").map((d) => d.trim()).filter(Boolean);
        return (
          <li key={trip.slug} className="min-w-0">
            <article className="flex h-full flex-col overflow-hidden rounded-[var(--radius-panel)] border border-[var(--line)] bg-white shadow-[0_1px_2px_rgb(15_58_44/0.05)]">
              <div className="relative aspect-[16/10] overflow-hidden bg-forest-950">
                <Media seed={trip.slug} src={trip.image} alt="" sizes="(min-width: 1024px) 33vw, 100vw" className="absolute inset-0" />
                <div aria-hidden className="scrim-b absolute inset-0" />
                <span className="absolute left-4 top-4 rounded-full bg-sun-500 px-3.5 py-1.5 font-display text-lg leading-none text-forest-950">
                  {trip.durationDays} days
                </span>
                <p className="on-media absolute inset-x-4 bottom-4 flex items-center gap-1.5 text-sm text-white/90">
                  <MapPin className="size-4 shrink-0 text-sun-400" aria-hidden />
                  {trip.destination}
                </p>
              </div>

              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-2xl leading-tight">
                  <Link href={`/tours/${trip.slug}`} className="hover:underline hover:decoration-sun-500 hover:underline-offset-4">
                    {tripName(trip.name)}
                  </Link>
                </h3>
                {trip.summary ? <p className="mt-2 text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">{trip.summary}</p> : null}

                <p className="mt-5 border-y border-dashed border-[var(--line-strong)] py-4">
                  <span className="block text-2xs font-semibold uppercase tracking-[0.14em] text-bone-600">Fixed price, all-inclusive</span>
                  <Money minor={trip.priceMinor} currency={trip.currency} original="below" className="tnum mt-1 font-display text-3xl leading-none" />
                  <span className="mt-1 block text-sm text-[var(--ink-muted)]">per person, everything on the plan included</span>
                </p>

                {days.length ? (
                  <details className="group mt-4 text-sm">
                    <summary className="cursor-pointer list-none font-semibold text-forest-800 [&::-webkit-details-marker]:hidden">
                      <span className="group-open:hidden">Day by day</span>
                      <span className="hidden group-open:inline">Hide the days</span>
                    </summary>
                    <ol className="mt-3 space-y-2 text-[var(--ink-muted)]">
                      {days.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ol>
                  </details>
                ) : null}

                <div className="mt-5 flex-1">
                  <p className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-[0.14em] text-bone-600">
                    <CalendarDays className="size-3.5" aria-hidden />
                    {trip.departures.length ? "Next dates" : "Dates"}
                  </p>
                  {trip.departures.length ? (
                    <ul className="mt-2 divide-y divide-[var(--line)] rounded-[var(--radius-inset)] border border-[var(--line)]">
                      {trip.departures.slice(0, 4).map((d) => (
                        <li key={d.id}>
                          <Link
                            href={dateHref(trip, d, direct)}
                            data-service="TRIP"
                            data-placement="SERVICE_REQUEST"
                            className="group/date flex items-center justify-between gap-3 px-3.5 py-3 text-sm transition-colors hover:bg-forest-50"
                          >
                            <span className="min-w-0">
                              <span className="tnum block font-medium">{formatRun(d.startsOn, d.lastDay)}</span>
                              {d.note ? <span className="block text-xs text-[var(--ink-muted)]">{d.note}</span> : null}
                            </span>
                            <span className="flex shrink-0 items-center gap-2">
                              <span className={cn("tnum inline-flex items-center gap-1 text-xs", d.seatsLeft < 1 ? "text-clay-700" : d.seatsLeft <= 5 ? "text-sun-900" : "text-[var(--ink-muted)]")}>
                                <Users className="size-3.5" aria-hidden />
                                {seats(d.seatsLeft)}
                              </span>
                              <span className="inline-flex items-center gap-1 font-semibold text-forest-800">
                                {direct && d.seatsLeft > 0 ? "Book" : "Request"}
                                <ArrowRight className="size-3.5 transition-transform group-hover/date:translate-x-0.5" aria-hidden />
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-[var(--ink-muted)]">
                      The next dates are being set.{" "}
                      <a href="#request" className="font-semibold text-forest-800 hover:underline">
                        Tell me when they open
                      </a>
                    </p>
                  )}
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
