"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, Plane } from "lucide-react";
import s from "./flight-shop.module.css";

const day = (iso: string | null) =>
  iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : "";
const code = (value: string | null) => (value && /^[A-Z]{3}$/.test(value) ? value : "");

const SEARCH = ["Asking the airlines for seats", "Comparing fares and fare families", "Adding taxes and fees, in francs"];
const FARE = ["Checking the price with the airline", "Reading the bag and refund rules", "Preparing your booking"];

/** The 1–3 seconds of a live search: the trip being searched and what is happening, then the fares. */
export function FlightWaiting() {
  const params = useSearchParams();
  const fare = usePathname().split("/").filter(Boolean).length > 2;
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = [900, 2000].map((ms, i) => window.setTimeout(() => setStep(i + 1), ms));
    return () => timers.forEach(window.clearTimeout);
  }, []);
  const from = code(params.get("from"));
  const to = code(params.get("to"));
  const adults = Number(params.get("adults") ?? 1) || 1;
  const others = Number(params.get("children") ?? 0) + Number(params.get("infants") ?? 0);
  const party = adults + others;
  const facts = [
    [day(params.get("depart")), day(params.get("return"))].filter(Boolean).join(" – ") || "",
    `${party} ${party === 1 ? "traveller" : "travellers"}`,
  ].filter(Boolean).join(" · ");
  const steps = fare ? FARE : SEARCH;

  return (
        <>
          <div className={s.waiting} role="status" aria-live="polite">
            <p className={s.waitingEyebrow}>{fare ? "Your flight" : "Searching live fares"}</p>
            {from && to ? (
              <div className={s.waitingRoute} aria-label={`${from} to ${to}`}>
                <b>{from}</b>
                <span className={s.waitingTrack} aria-hidden><Plane /></span>
                <b>{to}</b>
              </div>
            ) : null}
            {from && to ? <p className={s.waitingFacts}>{facts}</p> : null}
            <ol className={s.waitingSteps}>
              {steps.map((text, i) => (
                <li key={text} data-state={i < step ? "done" : i === step ? "now" : undefined}>
                  <span aria-hidden>{i < step ? <Check /> : null}</span>{text}
                </li>
              ))}
            </ol>
          </div>
          {fare ? null : [0, 1, 2].map(n => (
            <div key={n} className={s.ghost} aria-hidden>
              <span /><span /><span />
            </div>
          ))}
        </>
  );
}
