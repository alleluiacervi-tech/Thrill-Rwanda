import { Armchair, Briefcase, Check, Clapperboard, Luggage, Minus, Plug, RefreshCcw, Undo2, Wifi } from "lucide-react";
import type { FlightFare } from "@/lib/flight-provider";
import { bagFacts } from "@/lib/flight-baggage";
import { dayShort, daysLater, directionName, hoursText, sliceMinutes, stopsText, timeOf } from "@/lib/flight-itinerary";
import { CarrierLogo } from "./flight-carrier";
import { TripDetailsButton } from "./flight-trip-details";
import s from "./flight-checkout.module.css";

/* The fare page's own pieces: where the traveller is, what the fare includes, and the trip they are paying for. */

const STEPS = ["Flight", "Travellers", "Payment", "E-ticket"];

/** Flight chosen, travellers now, then payment and the e-ticket. */
export function CheckoutSteps({ current }: { current: number }) {
  return (
    <ol className={s.steps} aria-label="Booking steps">
      {STEPS.map((label, i) => (
        <li key={label} data-state={i < current ? "done" : i === current ? "now" : undefined} aria-current={i === current ? "step" : undefined}>
          <span>{i < current ? <Check aria-hidden /> : i + 1}</span>
          {label}
          {i < current ? <span className="sr-only">, done</span> : null}
        </li>
      ))}
    </ol>
  );
}

type Row = { icon: typeof Check; title: string; detail?: React.ReactNode; included: boolean | null };

/** Bags, changes, refunds and what is on board, each with whether it is included, like the airline's fare table. */
export function FareIncludes({ fare, extraBags }: { fare: FlightFare; extraBags?: string[] }) {
  const bags = bagFacts(fare);
  const rows: Row[] = [];
  if (bags) {
    rows.push({ icon: Briefcase, title: "Cabin bag", detail: bags.cabin, included: !/^No cabin bag/.test(bags.cabin) && bags.cabin !== "As the airline allows" ? true : bags.cabin === "As the airline allows" ? null : false });
    rows.push({
      icon: Luggage, title: "Checked baggage", included: bags.short === "No checked bag" ? false : bags.short ? true : null,
      detail: <>{bags.checked}{bags.short && bags.short !== "No checked bag" ? <small>{bags.source
        ? <>From the airline&apos;s <a href={bags.source} target="_blank" rel="noopener noreferrer">baggage rules</a>. Your e-ticket confirms the allowance.</>
        : "The airline sets the weight of each bag and prints it on your e-ticket. The desk can confirm it before you pay."}</small> : null}</>,
    });
  } else rows.push({ icon: Luggage, title: "Baggage", detail: fare.baggage, included: null });
  rows.push({ icon: RefreshCcw, title: "Changes", detail: fare.changeRule, included: /not (allowed|permitted|changeable)/i.test(fare.changeRule) ? false : null });
  rows.push({ icon: Undo2, title: "Refunds", detail: fare.refundRule, included: fare.refundable === true ? true : fare.refundable === false ? false : null });
  if (extraBags?.length) rows.push({ icon: Luggage, title: "Extra bags", included: null, detail: <>{extraBags.join("; ")}<small>The desk adds extra bags and confirms which travellers and flights they cover.</small></> });
  const onboard = fare.onboard;
  if (onboard?.legroom) rows.push({ icon: Armchair, title: "Seat", detail: `${onboard.legroom}-inch seat pitch`, included: true });
  if (onboard?.wifi) rows.push({ icon: Wifi, title: "Wi-Fi", detail: onboard.wifi === "free" ? "Free on board" : "Available, paid on board", included: onboard.wifi === "free" ? true : null });
  if (onboard?.power) rows.push({ icon: Plug, title: "Power", detail: "At the seat", included: true });
  if (onboard?.entertainment) rows.push({ icon: Clapperboard, title: "Entertainment", detail: "Screens or streaming on board", included: true });

  return (
    <section className={s.card} aria-labelledby="fare-includes">
      <header className={s.cardHead}>
        <h2 id="fare-includes">What your fare includes</h2>
        {fare.fareBrand ? <span className={s.brand}>{fare.fareBrand}</span> : null}
      </header>
      <ul className={s.includes}>
        {rows.map(({ icon: Icon, title, detail, included }) => (
          <li key={title}>
            <span className={s.includeIcon}><Icon aria-hidden /></span>
            <div><b>{title}</b>{detail ? <span>{detail}</span> : null}</div>
            <span className={s.status} data-included={included === null ? undefined : String(included)}>
              {included === true ? <><Check aria-hidden />Included</> : included === false ? <><Minus aria-hidden />Not included</> : "See rule"}
            </span>
          </li>
        ))}
      </ul>
      {onboard ? <p className={s.fine}>On-board details are as the airline describes this fare. Aircraft can change.</p> : null}
    </section>
  );
}

/** The trip being paid for, the price and a way back into the full flight details; stays in view on wide screens. */
export function TripSummary({ fare, places, returning, lines, total, note, children }: {
  fare: FlightFare;
  places: Record<string, string>;
  returning: boolean;
  lines: { label: string; amount: string }[];
  total: string;
  note: string;
  children?: React.ReactNode;
}) {
  const place = (code: string) => places[code] ?? code;
  return (
    <aside className={s.summary} aria-label="Your trip">
      <header className={s.summaryHead}>
        <CarrierLogo code={fare.airline.code} logo={fare.airline.logo} />
        <div>
          <h2>Your trip</h2>
          <p>{fare.airline.name}{fare.fareBrand ? `, ${fare.fareBrand}` : ""}</p>
        </div>
      </header>
      <ol className={s.legs}>
        {fare.slices.map((slice, i) => {
          const first = slice.segments[0];
          const last = slice.segments.at(-1);
          if (!first || !last) return null;
          const later = daysLater(first.departLocal, last.arriveLocal);
          return (
            <li key={i}>
              <p className={s.legHead}><b>{directionName(i, fare.slices.length, returning)}</b> {dayShort(first.departLocal)}</p>
              <p className={s.legTimes}>
                <span>{timeOf(first.departLocal)}</span>
                <i aria-hidden />
                <span>{timeOf(last.arriveLocal)}{later > 0 ? <sup>+{later}</sup> : null}</span>
              </p>
              <p className={s.legRoute}>{place(slice.from)} to {place(slice.to)}</p>
              <p className={s.legMeta}>{hoursText(sliceMinutes(slice))}, {stopsText(slice.stops).toLowerCase()}{slice.stops ? ` via ${slice.segments.slice(0, -1).map(seg => place(seg.to)).join(", ")}` : ""}</p>
            </li>
          );
        })}
      </ol>
      <TripDetailsButton places={places} returning={returning}
        fare={{ id: fare.id, airline: fare.airline, slices: fare.slices, baggage: fare.baggage, fareBrand: fare.fareBrand, issuedBy: fare.issuedBy }} />
      <dl className={s.price}>
        {lines.map(line => <div key={line.label}><dt>{line.label}</dt><dd>{line.amount}</dd></div>)}
        <div className={s.total}><dt>Total</dt><dd>{total}</dd></div>
      </dl>
      <p className={s.fine}>{note}</p>
      {children}
    </aside>
  );
}
