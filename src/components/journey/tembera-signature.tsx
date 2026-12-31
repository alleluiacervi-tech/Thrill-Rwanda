import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Money } from "@/components/currency/local-price";
import { Button } from "@/components/ui/button";
import { formatRun } from "@/lib/departure-rules";
import type { TemberaTrip } from "@/lib/departures";
import { TEMBERA, journeyImages } from "@/lib/journeys";
import { TEMBERA_LENGTHS, TEMBERA_WHO } from "@/lib/tembera";

const tripName = (name: string) => name.replace(/^Tembera i Wacu:\s*/, "");

/**
 * Our own product, first on Tours & Experiences (owner, 31 Dec 2026: it left
 * the menu bar and took this place instead). The three lengths are always
 * named; a length gains its route, price and next date once that trip is live.
 */
export function TemberaSignature({ trips }: { trips: TemberaTrip[] }) {
  return (
    <section id="tembera" aria-labelledby="tembera-signature" className="on-dark scroll-mt-24 bg-[#3b1c10]">
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="relative min-h-[20rem] overflow-hidden sm:min-h-[28rem]">
          <Image src={journeyImages.tembera} alt="Intore dancers leaping, with drummers behind them" fill sizes="(min-width: 1024px) 42vw, 100vw" className="object-cover" />
        </div>

        <div className="px-5 py-14 sm:px-8 sm:py-16 lg:px-16 lg:py-20 xl:px-24">
          <h2 id="tembera-signature" lang="rw" className="font-display text-hero text-white">
            Tembera <span className="italic text-[#ecdcc4]">i Wacu</span>
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85">
            &ldquo;{TEMBERA.meaning}.&rdquo; The group trips we created ourselves: one bus, one guide, and one fixed price that covers transport, meals, stays and entries.
          </p>

          {trips.length === 0 ? (
            <div className="mt-10 border-y border-white/25 py-7">
              <ul className="flex flex-wrap items-baseline gap-x-6 gap-y-3 sm:gap-x-10">
                {TEMBERA_LENGTHS.map((days) => (
                  <li key={days} className="font-display text-[1.75rem] leading-none text-[#ecdcc4] sm:text-[2.125rem]">{days} days</li>
                ))}
              </ul>
              <p className="mt-4 text-white/80">The next routes and group dates are being set. Tell us which length suits you and we will write when it opens.</p>
            </div>
          ) : (
          <ul className="mt-10 border-t border-white/25">
            {TEMBERA_LENGTHS.map((days) => {
              const trip = trips.find((t) => t.durationDays === days);
              const next = trip?.departures.find((d) => d.seatsLeft > 0);
              return (
                <li key={days} className="border-b border-white/25">
                  <Link
                    href={trip ? `/tours/${trip.slug}` : TEMBERA.href}
                    className="group grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-x-4 py-5 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:gap-x-6"
                  >
                    <span className="font-display text-[1.75rem] leading-none text-[#ecdcc4] sm:text-[2.125rem]">{days} days</span>
                    <span className="min-w-0">
                      <span className="block text-pretty font-semibold text-white underline-offset-4 group-hover:underline">
                        {trip ? tripName(trip.name) : "Route and dates being set"}
                      </span>
                      {trip ? (
                        <span className="tnum mt-0.5 block text-sm text-white/80">
                          <Money minor={trip.priceMinor} currency={trip.currency} /> per person
                          {next ? <span className="block">Next: {formatRun(next.startsOn, next.lastDay)}</span> : null}
                        </span>
                      ) : null}
                    </span>
                    <ArrowRight className="size-5 text-[#ecdcc4] transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
          )}

          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Button href={TEMBERA.href} variant="accent" size="lg" data-service="TRIP" data-placement="SERVICE_REQUEST">
              Discover Tembera i Wacu
            </Button>
            <p className="max-w-xs text-sm leading-relaxed text-white/80">For {TEMBERA_WHO}.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
