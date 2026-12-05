"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { chooseResidency, useResidency } from "@/components/booking/residency-price";
import { ArrowRight, Clock3, MapPin, ShieldCheck, Users } from "lucide-react";
import { Media } from "@/components/ui/media";
import { dateParts, formatRun } from "@/lib/departure-rules";
import type { Edition } from "@/lib/departures";
import { RESIDENCIES, RESIDENCY_LABELS, hasTieredPricing, rateFor } from "@/lib/residency";
import { cn, formatMoney } from "@/lib/utils";
import { bookHref, requestHref } from "./editions";
import s from "./editions-explorer.module.css";

const monthName = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const monthOf = (day: string) => day.slice(0, 7);
const monthLabel = (month: string) => monthName.format(new Date(`${month}-01T00:00:00Z`));

function seats(left: number) {
  if (left < 1) return "Full";
  if (left <= 5) return `Only ${left} left`;
  return `${left} places left`;
}

/**
 * The editions, with a month filter and a "my rate" switch. Each card shows
 * the one price that applies to the visitor instead of all three.
 */
export function EditionsExplorer({ editions, bookable }: { editions: Edition[]; bookable: boolean }) {
  const months = useMemo(() => [...new Set(editions.map((e) => monthOf(e.departure.startsOn)))], [editions]);
  const [month, setMonth] = useState("");
  // Tembera is sold to Rwandans first: the citizen rate until the visitor says otherwise.
  // The choice is shared with every other price on the site.
  const rate = useResidency("CITIZEN");
  const tiered = editions.some((e) => hasTieredPricing(e.tour));
  const shown = month ? editions.filter((e) => monthOf(e.departure.startsOn) === month) : editions;

  return (
    <div>
      <div className={s.controls}>
        {months.length > 1 ? (
          <div className={s.months} role="group" aria-label="Filter by month">
            <button type="button" aria-pressed={month === ""} onClick={() => setMonth("")}>
              All dates <span>{editions.length}</span>
            </button>
            {months.map((m) => (
              <button key={m} type="button" aria-pressed={month === m} onClick={() => setMonth(m)}>
                {monthLabel(m)} <span>{editions.filter((e) => monthOf(e.departure.startsOn) === m).length}</span>
              </button>
            ))}
          </div>
        ) : <span />}
        {tiered ? (
          <fieldset className={s.rates}>
            <legend>Show my rate</legend>
            <div>
              {RESIDENCIES.map((residency) => (
                <label key={residency}>
                  <input type="radio" name="tembera-rate" checked={rate === residency} onChange={() => chooseResidency(residency)} />
                  <span>{RESIDENCY_LABELS[residency]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>

      <ul className={s.grid} aria-live="polite">
        {shown.map((edition) => {
          const { tour, departure } = edition;
          const date = dateParts(departure.startsOn);
          const full = departure.seatsLeft < 1;
          const direct = bookable && !tour.enquiryOnly;
          const ownRate = hasTieredPricing(tour);
          return (
            <li key={departure.id}>
              <article className={s.card}>
                <div className={s.media}>
                  <Media seed={tour.slug} src={tour.image} alt="" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="absolute inset-0" />
                  <span className={s.scrim} aria-hidden />
                  <div className={s.leaf}>
                    <p>{date.month}</p>
                    <b>{date.day}</b>
                    <small>{date.weekday}</small>
                  </div>
                  <span className={cn(s.seats, full ? s.seatsFull : departure.seatsLeft <= 5 && s.seatsLow)}>
                    <Users size={14} aria-hidden /> {seats(departure.seatsLeft)}
                  </span>
                  <p className={s.place}><MapPin size={15} aria-hidden /> {tour.destination}</p>
                </div>
                <div className={s.body}>
                  <p className={s.run}>{formatRun(departure.startsOn, departure.lastDay)}</p>
                  <h3><Link href={`/tours/${tour.slug}`}>{tour.name}</Link></h3>
                  {departure.note ? <p className={s.note}>{departure.note}</p> : null}
                  {tour.summary ? <p className={s.summary}>{tour.summary}</p> : null}
                  <p className={s.length}><Clock3 size={15} aria-hidden /> {tour.durationDays} {tour.durationDays === 1 ? "day" : "days"}, all-inclusive</p>
                  {tour.minToRun ? <Guarantee min={tour.minToRun} booked={departure.seatsTotal - departure.seatsLeft} /> : null}
                  <div className={s.foot}>
                    <p className={s.price}>
                      <small>{ownRate ? RESIDENCY_LABELS[rate] : "Per person"}{direct ? "" : " · guide price"}</small>
                      <b>{formatMoney(rateFor(tour, ownRate ? rate : "CITIZEN"), tour.currency)}</b>
                      <span>per person, everything included</span>
                    </p>
                    <Link href={direct && !full ? bookHref(edition) : requestHref(edition)}
                      className={cn(s.cta, direct && !full ? s.ctaBook : s.ctaAsk)} data-service="TRIP" data-placement="SERVICE_REQUEST">
                      {full ? "Join the waiting list" : direct ? "Book this edition" : "Request a place"}
                      <ArrowRight size={16} aria-hidden />
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * A guaranteed departure: the edition runs once enough people book, and
 * nobody loses money if it does not. Takes away the fear of paying for a trip
 * that might be cancelled.
 */
function Guarantee({ min, booked }: { min: number; booked: number }) {
  const sure = booked >= min;
  return (
    <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-forest-800">
      <ShieldCheck size={14} aria-hidden className="mt-px shrink-0" />
      <span>
        {sure ? (
          <strong>Guaranteed to run.</strong>
        ) : (
          <>
            <strong>Runs once {min} book</strong> ({min - booked} more needed).
          </>
        )}{" "}
        If it ever does not run, you get a full refund or a free move to the next date.
      </span>
    </p>
  );
}
