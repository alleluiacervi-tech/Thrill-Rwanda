"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, CalendarHeart, Check, Landmark, UsersRound } from "lucide-react";
import { VENUE_STYLES } from "@/lib/journey-requests";
import { prefillWedding, venueKinds } from "@/lib/wedding-request";
import { Calendar, DropField, itineraryDate, latestDate } from "./flight-search-controls";
import { GuestCount } from "./wedding-request-form";
import s from "./journey-form.module.css";

/** "Save the date" in the hero: three answers, then on to the full request. */
export function WeddingDateChecker({ today }: { today: string }) {
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState("100");
  const [style, setStyle] = useState("");
  const [panel, setPanel] = useState<string | null>(null);
  const toggle = (id: string) => (open: boolean) => setPanel(open ? id : null);

  return (
    <div className={s.checker}>
      <p className={s.checkerTitle}>
        <span>Save the date</span>
        <small>Three answers, and we start checking venues</small>
      </p>
      <div className={s.checkerGrid}>
        <DropField id="checker-date" icon={<CalendarHeart />} label="The date" title="Choose the date of the day"
          value={date ? itineraryDate(date) : ""} placeholder="Choose a date" open={panel === "date"} onOpenChange={toggle("date")}>
          <Calendar value={date} min={today} max={latestDate(today)} onPick={(day) => { setDate(day); setPanel("guests"); }} />
        </DropField>
        <DropField id="checker-guests" icon={<UsersRound />} label="Guests" title="How many guests?" className={s.anchored}
          value={`${guests} guests`} placeholder="" open={panel === "guests"} onOpenChange={toggle("guests")}>
          <div className={s.popGuests}>
            <GuestCount value={guests} onChange={setGuests} />
            <button type="button" className={s.popDone} onClick={() => setPanel("style")}>Done</button>
          </div>
        </DropField>
        <DropField id="checker-style" icon={<Landmark />} label="Setting" title="The kind of venue" className={s.anchored} align="end"
          value={style} placeholder="Any kind of venue" open={panel === "style"} onOpenChange={toggle("style")}>
          <ul className={s.styleList}>
            {VENUE_STYLES.map((option) => (
              <li key={option}>
                <button type="button" aria-pressed={style === option} onClick={() => { setStyle(option); setPanel(null); }}>
                  {option}
                  {style === option ? <Check size={16} strokeWidth={3} aria-hidden /> : null}
                </button>
              </li>
            ))}
          </ul>
        </DropField>
        <button type="button" className={s.checkerGo}
          onClick={() => { setPanel(null); prefillWedding({ startDate: date, partySize: guests, venueStyle: style }); }}>
          Check this date <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** The four kinds of venue; choosing one starts the request with it. */
export function VenueKinds() {
  return (
    <ul className="grid grid-cols-2 gap-x-px lg:grid-cols-4">
      {venueKinds.map((kind) => (
        <li key={kind.style} className="row-span-2 grid grid-rows-subgrid">
          <button
            type="button"
            onClick={() => prefillWedding({ venueStyle: kind.style })}
            aria-label={`${kind.name}: ask about this kind of venue`}
            className="group row-span-2 grid cursor-pointer grid-rows-subgrid text-left"
          >
            <span className="block self-end px-4 pb-4 pt-6 sm:px-8 sm:pb-5 lg:px-10">
              <span className="block font-display text-[1.5rem] font-light leading-[1.02] tracking-[-0.02em] underline-offset-[0.18em] group-hover:underline sm:text-[2rem]">{kind.name}</span>
              <span className="mt-2 block text-sm leading-snug text-[var(--ink-muted)]">{kind.body}</span>
            </span>
            <span className="relative block aspect-[4/5] overflow-hidden bg-bone-200">
              <Image
                src={kind.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover transition-transform duration-[2s] ease-out group-hover:scale-[1.04]"
                style={kind.imagePosition ? { objectPosition: kind.imagePosition } : undefined}
              />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
