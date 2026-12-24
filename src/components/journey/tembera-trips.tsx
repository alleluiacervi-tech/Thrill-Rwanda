import { Money } from "@/components/currency/local-price";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Media } from "@/components/ui/media";
import { formatRun } from "@/lib/departure-rules";
import { tourDays } from "@/lib/tour-details";
import type { Departure, TemberaTrip } from "@/lib/departures";
import { cn } from "@/lib/utils";

/**
 * Tembera i Wacu as three products: 3, 5 and 10 days. Each has one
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
    <ul className="space-y-20 sm:space-y-28">
      {trips.map((trip, i) => {
        const direct = bookable && !trip.enquiryOnly;
        const days = tourDays(trip.itinerary);
        return (
          <li key={trip.slug}>
            <article className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-14">
              <div className={cn("relative aspect-[4/3] overflow-hidden bg-bone-200 lg:col-span-6 lg:aspect-[4/5]", i % 2 === 1 && "lg:order-last")}>
                <Media seed={trip.slug} src={trip.image} alt="" sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0" />
              </div>

              <div className="lg:col-span-6">
                <div className="flex items-end gap-5 border-b border-[#3b1c10] pb-5 text-[#6b2a16]">
                  <span className="font-display text-[clamp(5rem,3rem+7vw,9rem)] leading-[0.7]">{trip.durationDays}</span>
                  <span className="font-display text-3xl leading-none">days</span>
                </div>
                <h3 className="mt-7 text-[clamp(2rem,1.5rem+1.6vw,3rem)] leading-[1.02]">
                  <Link href={`/tours/${trip.slug}`} className="underline-offset-[0.16em] hover:underline">
                    {tripName(trip.name)}
                  </Link>
                </h3>
                <p className="mt-2 text-[var(--ink-muted)]">{trip.destination}</p>
                {trip.summary ? <p className="mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{trip.summary}</p> : null}

                <p className="mt-7">
                  <Money minor={trip.priceMinor} currency={trip.currency} className="tnum font-display text-[2.75rem] leading-none text-forest-950" />
                  <span className="mt-2 block text-sm text-[var(--ink-muted)]">per person, fixed, with everything on the plan included</span>
                </p>

                {days.length ? (
                  <details className="group mt-6 border-y border-[var(--line)]">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold text-forest-950 [&::-webkit-details-marker]:hidden">
                      Day by day
                      <Plus className="size-4 transition-transform duration-300 group-open:rotate-45" aria-hidden />
                    </summary>
                    <ol className="space-y-3 pb-5 text-[0.9375rem] leading-relaxed text-[var(--ink-muted)]">
                      {days.map((d) => (
                        <li key={d.day} className="grid grid-cols-[1.75rem_minmax(0,1fr)]">
                          <span className="font-display text-xl leading-tight text-[#6b2a16]">{d.day}</span>
                          <span>{d.title ? `${d.title}. ` : ""}{d.body}</span>
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : null}

                <h4 className="mt-7 font-sans text-sm font-semibold text-[var(--ink)]">{trip.departures.length ? "Next dates" : "Dates"}</h4>
                {trip.departures.length ? (
                  <ul className="mt-2 border-t border-[var(--line)]">
                    {trip.departures.slice(0, 4).map((d) => (
                      <li key={d.id} className="border-b border-[var(--line)]">
                        <Link
                          href={dateHref(trip, d, direct)}
                          data-service="TRIP"
                          data-placement="SERVICE_REQUEST"
                          className="group/date flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5"
                        >
                          <span className="min-w-0">
                            <span className="tnum block font-medium text-forest-950 underline-offset-4 group-hover/date:underline">{formatRun(d.startsOn, d.lastDay)}</span>
                            {d.note ? <span className="block text-sm text-[var(--ink-muted)]">{d.note}</span> : null}
                          </span>
                          <span className="flex shrink-0 items-center gap-4 text-sm">
                            <span className={cn("tnum", d.seatsLeft <= 5 ? "font-semibold text-clay-700" : "text-[var(--ink-muted)]")}>{seats(d.seatsLeft)}</span>
                            <span className="inline-flex items-center gap-1.5 font-semibold text-forest-800">
                              {direct && d.seatsLeft > 0 ? "Book" : "Request"}
                              <ArrowRight className="size-3.5 transition-transform group-hover/date:translate-x-0.5" aria-hidden />
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[var(--ink-muted)]">
                    The next dates are being set.{" "}
                    <a href="#request" className="font-semibold text-forest-800 underline underline-offset-4">
                      Tell me when they open
                    </a>
                  </p>
                )}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
