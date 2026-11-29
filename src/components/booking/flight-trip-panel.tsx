"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, Clock, Minus, X } from "lucide-react";
import type { FareCard } from "@/lib/flight-provider";
import { CABIN_LABEL } from "@/lib/flight-shop-rules";
import {
  carrierOf, connectionWarnings, dayLong, directionName, daysLater, hoursText, legMinutes, sliceMinutes, stopsText, timeOf,
} from "@/lib/flight-itinerary";
import { aircraftName } from "@/lib/flight-aircraft";
import { CarrierLogo, carrierName } from "./flight-carrier";
import s from "./flight-results.module.css";

export type FarePerk = { text: string; included: boolean | null };
export type FareChoice = { id: string; label: string; price: string; extra: string | null; href: string; perks: FarePerk[] };


/**
 * The whole trip in a side panel: every flight on a timeline with its
 * connections, then the fares sold on these flights to choose from, and the
 * price of the chosen one at the foot, always in view.
 */
export function TripPanel({ fare, choices, places, returning, note, start, onClose }: {
  fare: FareCard;
  choices: FareChoice[];
  places: Record<string, string>;
  returning: boolean;
  /** "Total for 2 adults, taxes and fees included." */
  note: string;
  /** The fare to start on. */
  start?: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(start ?? choices[0]?.id);
  const choice = choices.find(c => c.id === picked) ?? choices[0];
  const place = (code: string) => places[code] ?? code;
  const first = fare.slices[0];
  const last = fare.slices.at(-1);

  useEffect(() => {
    const node = dialog.current;
    // Removing the dialog closes it; closing it here would report a close the traveller never asked for.
    if (node && !node.open) node.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={s.panel} aria-labelledby="trip-title" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={s.panelInner}>
        <header className={s.panelHead}>
          <div>
            <h2 id="trip-title">{place(first?.from ?? "")} to {place(returning ? first?.to ?? "" : last?.to ?? "")}</h2>
            <p>{returning ? "Return trip" : fare.slices.length > 1 ? `${fare.slices.length} flights` : "One way"}, {fare.airline.name}</p>
          </div>
          <button type="button" className={s.panelClose} onClick={onClose} aria-label="Close trip details"><X aria-hidden /></button>
        </header>

        <div className={s.panelBody}>
          {fare.slices.map((slice, i) => (
            <section key={i} className={s.journey} aria-label={directionName(i, fare.slices.length, returning)}>
              <div className={s.journeyHead}>
                <h3>{directionName(i, fare.slices.length, returning)}</h3>
                <p>{dayLong(slice.segments[0]?.departLocal ?? "")}</p>
                <span>{hoursText(sliceMinutes(slice))}, {stopsText(slice.stops).toLowerCase()}</span>
              </div>
              <ol className={s.timeline}>
                {slice.segments.map((seg, j) => {
                  const previous = slice.segments[j - 1];
                  const code = carrierOf(seg.flight);
                  const flying = legMinutes(seg);
                  const later = daysLater(seg.departLocal, seg.arriveLocal);
                  return (
                    <li key={`${seg.flight}-${seg.departLocal}`} className={s.timelineGroup}>
                      {previous ? (
                        <div className={s.layover}>
                          <Clock aria-hidden />
                          <div>
                            <b>{seg.connectionMinutes !== undefined ? `${hoursText(seg.connectionMinutes)} connection` : "Connection"} in {place(previous.to)}</b>
                            {connectionWarnings(previous, seg).map(w => <span key={w} className={s.warn}><AlertTriangle aria-hidden />{w}</span>)}
                          </div>
                        </div>
                      ) : null}
                      <div className={s.stop}>
                        <time>{timeOf(seg.departLocal)}</time>
                        <div>
                          <b>{place(seg.from)}</b>
                          <span>{seg.fromName ? `${seg.fromName} (${seg.from})` : seg.from}{seg.terminal ? `, terminal ${seg.terminal}` : ""}</span>
                        </div>
                      </div>
                      <div className={s.hop}>
                        <CarrierLogo code={code} logo={code === fare.airline.code ? fare.airline.logo : null} size="sm" />
                        <div>
                          <b>{carrierName(code, fare.airline)} {seg.flight}{flying ? <small> {hoursText(flying)}</small> : null}</b>
                          {seg.operating ? <span>Operated by {seg.operating}</span> : null}
                          <span>{[seg.cabin && CABIN_LABEL[seg.cabin], seg.aircraft && aircraftName(seg.aircraft)].filter(Boolean).join(", ")}</span>
                        </div>
                      </div>
                      <div className={s.stop}>
                        <time>{timeOf(seg.arriveLocal)}{later > 0 ? <sup>+{later}</sup> : null}</time>
                        <div>
                          <b>{place(seg.to)}</b>
                          <span>{seg.toName ? `${seg.toName} (${seg.to})` : seg.to}{seg.arrivalTerminal ? `, terminal ${seg.arrivalTerminal}` : ""}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          {fare.issuedBy ? <p className={s.panelNote}>The ticket is issued by {fare.issuedBy.name}, whose rules govern the fare. You check in with the airlines above.</p> : null}

          {choices.length ? (
            <fieldset className={s.choices}>
              <legend>{choices.length > 1 ? "Choose your fare" : "Your fare"}</legend>
              {choices.map((c) => (
                <label key={c.id} className={s.choice}>
                  <input type="radio" name="fare-choice" value={c.id} checked={choice?.id === c.id} onChange={() => setPicked(c.id)} />
                  <span className={s.choiceHead}>
                    <b>{c.label}</b>
                    <span>{c.price}{c.extra ? <small>{c.extra}</small> : null}</span>
                  </span>
                  <ul className={s.perks}>
                    {c.perks.map(p => (
                      <li key={p.text} data-included={p.included === null ? undefined : String(p.included)}>
                        {p.included === false ? <Minus aria-hidden /> : <Check aria-hidden />}{p.text}
                      </li>
                    ))}
                  </ul>
                </label>
              ))}
            </fieldset>
          ) : null}
        </div>

        {choice ? (
          <footer className={s.panelFoot}>
            <div>
              <span>{choice.label}</span>
              <b>{choice.price}</b>
              <small>{note}</small>
            </div>
            <Link href={choice.href} className={s.cta}>Continue <ArrowRight aria-hidden /></Link>
          </footer>
        ) : null}
      </div>
    </dialog>
  );
}
