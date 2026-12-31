import Link from "next/link";
import { company } from "@/lib/site";
import { Armchair, ArrowRight, CalendarDays, Check, Headset, Luggage, Plane, Plug, ShieldCheck, Smartphone, Ticket, UsersRound, Wifi } from "lucide-react";
import { bagFacts } from "@/lib/flight-baggage";
import { PaymentLogos } from "@/components/ui/payment-logos";
import type { FareCard as FareResult } from "@/lib/flight-provider";
import { CABIN_LABEL, searchQuery, travellersText, type ShopSearch } from "@/lib/flight-shop-rules";
import s from "./flight-shop.module.css";

/* Plain, server-rendered pieces of the online booking pages. */

const dayText = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const timeOf = (local: string) => local.slice(11, 16);
/** Whole days between two airport-local times: "+1" for an overnight arrival. */
const daysLater = (from: string, to: string) =>
  Math.round((Date.parse(`${to.slice(0, 10)}T00:00:00Z`) - Date.parse(`${from.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

/** `action: false` leaves out the "Change search" link, for a page that has its own. */
export function SearchSummary({ search, place, action = true }: { search: ShopSearch; place: (code: string) => string; action?: boolean }) {
  return (
    <div className={s.summary}>
      <p className={s.summaryRoute}>
        <span>{place(search.from)}</span>
        <Plane aria-hidden className={s.summaryPlane} />
        <span>{place(search.to)}</span>
      </p>
      <ul className={s.summaryFacts}>
        <li><CalendarDays aria-hidden />{dayText(search.depart)}{search.return ? ` to ${dayText(search.return)}` : search.legs?.length ? `, ${search.legs.length + 1} flights` : ", one way"}</li>
        <li><UsersRound aria-hidden />{travellersText(search)}, {CABIN_LABEL[search.cabin].toLowerCase()}</li>
      </ul>
      {action ? <Link href={`/flights?${searchQuery(search)}#flight-request`} className={s.change}>Change search</Link> : null}
    </div>
  );
}

function Leg({ slice, label }: { slice: FareResult["slices"][number]; label?: string }) {
  const first = slice.segments[0];
  const last = slice.segments[slice.segments.length - 1];
  const via = slice.segments.slice(0, -1).map((seg) => seg.to);
  const later = first && last ? daysLater(first.departLocal, last.arriveLocal) : 0;
  if (!first || !last) return null;
  return (
    <div className={s.leg}>
      {label ? <span className={s.legLabel}>{label}</span> : null}
      <span className={s.time}>
        <b>{timeOf(first.departLocal)}</b>
        <small>{slice.from}</small>
      </span>
      <span className={s.track} aria-hidden>
        <small>{slice.duration}</small>
        <span className={s.line}>
          {via.map((code) => <i key={code} />)}
        </span>
        <small>{slice.stops === 0 ? "Nonstop" : `${slice.stops} stop${slice.stops > 1 ? "s" : ""}, ${via.join(", ")}`}</small>
      </span>
      <span className={s.time}>
        <b>{timeOf(last.arriveLocal)}{later > 0 ? <sup>+{later}</sup> : null}</b>
        <small>{slice.to}</small>
      </span>
      <span className="sr-only">
        {`Departs ${slice.from} ${timeOf(first.departLocal)}, arrives ${slice.to} ${timeOf(last.arriveLocal)}${later > 0 ? ` ${later} day${later > 1 ? "s" : ""} later` : ""}, ${slice.duration}, ${slice.stops === 0 ? "nonstop" : `via ${via.join(", ")}`}.`}
      </span>
    </div>
  );
}

export function AirlineMark({ airline }: { airline: FareResult["airline"] }) {
  return (
    <span className={s.airline}>
      {airline.logo ? (
        // Duffel serves each airline's mark; a plain img keeps remote images out of the optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={airline.logo} alt="" width={28} height={28} loading="lazy" />
      ) : (
        <span className={s.airlineCode} aria-hidden>{airline.code}</span>
      )}
      <span>{airline.name}</span>
    </span>
  );
}

export { aircraftName } from "@/lib/flight-aircraft";
import { aircraftName } from "@/lib/flight-aircraft";

/** Flight numbers, a codeshare's real operator, aircraft and cabin: "WB5943 operated by Qatar Airways · Boeing 777 · Economy". */
function FlightLine({ fare }: { fare: FareResult }) {
  const segments = fare.slices.flatMap(l => l.segments);
  const flights = fare.slices.map(l => l.segments.map(seg => seg.operating ? `${seg.flight} operated by ${seg.operating}` : seg.flight).join(" / ")).join(" · ");
  const aircraft = [...new Set(segments.flatMap(seg => seg.aircraft ? [aircraftName(seg.aircraft)] : []))];
  const cabins = [...new Set(segments.flatMap(seg => seg.cabin ? [CABIN_LABEL[seg.cabin]] : []))];
  return <p className={s.flightLine}>{[flights, aircraft.join(", "), cabins.join(", "), fare.issuedBy ? `Ticket issued by ${fare.issuedBy.name}` : ""].filter(Boolean).join(" · ")}</p>;
}

/** Bags, refunds and what is on board, one icon each. */
function FareFacts({ fare }: { fare: FareResult }) {
  const bags = bagFacts(fare);
  const onboard = fare.onboard;
  const items = [
    { icon: Luggage, text: bags?.short ?? fare.baggage, key: "bags" },
    fare.refundable === true ? { icon: Check, text: "Refund allowed, fees may apply", key: "refund" } : null,
    onboard?.legroom ? { icon: Armchair, text: `${onboard.legroom} in legroom`, key: "seat" } : null,
    onboard?.wifi ? { icon: Wifi, text: onboard.wifi === "free" ? "Free Wi-Fi" : "Wi-Fi (paid)", key: "wifi" } : null,
    onboard?.power ? { icon: Plug, text: "Power", key: "power" } : null,
  ].filter((x): x is NonNullable<typeof x> => !!x);
  return (
    <ul className={s.facts}>
      {fare.fareBrand ? <li className={s.brand}>{fare.fareBrand}</li> : null}
      {items.map(({ icon: Icon, text, key }) => <li key={key}><Icon aria-hidden />{text}</li>)}
    </ul>
  );
}

export type FareOption = { id: string; label: string; price: string; href: string; perks: string[]; extra: number | null; currency: string };

export function FareRow({ fare, href, returning, price, sub, badge, from = false, options }: {
  fare: FareResult;
  href: string;
  returning: boolean;
  /** What the traveller pays, already formatted. */
  price: string;
  /** A second line under the price, such as the airline's own dollar fare. */
  sub?: string;
  /** "Cheapest", "Fastest" or "Best choice". */
  badge?: string;
  /** The price is the lowest of several fares on these flights. */
  from?: boolean;
  /** The fares on these same flights, cheapest first: shown side by side. */
  options?: FareOption[];
}) {
  const more = (o: FareOption) => (o.extra === null ? "" : `+ ${new Intl.NumberFormat("en-GB", { style: "currency", currency: o.currency, maximumFractionDigits: 0 }).format(o.extra)}`);
  return (
    <li className={s.fare}>
      <div className={s.fareMain}>
        <span className={s.fareHead}>
          <AirlineMark airline={fare.airline} />
          {badge ? <span className={s.badge}>{badge}</span> : null}
        </span>
        {fare.slices.map((slice, i) => (
          <Leg key={i} slice={slice} label={fare.slices.length > 2 ? `Flight ${i + 1}` : returning ? `${i === 0 ? "Out" : "Back"}, ${dayText(slice.segments[0]?.departLocal ?? "")}` : undefined} />
        ))}
        <FlightLine fare={fare} />
        {options ? (
          <ul className={s.options} aria-label="Fares on these flights">
            {options.map((o) => (
              <li key={o.id}>
                <Link href={o.href} className={s.option} aria-label={`${o.label}, ${o.price}${o.perks.length ? `, ${o.perks.join(", ").toLowerCase()}` : ""}`}>
                  <span className={s.optionName}>{o.label}</span>
                  <span className={s.optionPerks}>{o.perks.length ? o.perks.map(p => <span key={p}>{p}</span>) : <span>See fare rules</span>}</span>
                  <span className={s.optionPrice}>{o.price}{o.extra ? <small>{more(o)}</small> : null}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <FareFacts fare={fare} />
        )}
      </div>
      <div className={s.fareBuy}>
        <span className={s.total}>
          {from ? <small>from</small> : null}
          <b>{price}</b>
          {sub ? <small>{sub}</small> : null}
        </span>
        <Link href={href} className={s.select} aria-label={`Select ${fare.airline.name}, ${price}${badge ? `, ${badge.toLowerCase()}` : ""}`}>
          Select <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </li>
  );
}

export function ShopNotice({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={s.notice} role="status">
      <p className={s.noticeTitle}>{title}</p>
      <div className={s.noticeBody}>{children}</div>
      {action}
    </div>
  );
}

export function StaffPreview({ missing }: { missing: string[] }) {
  return (
    <div className={s.test} role="note">
      <p>Staff preview. Travellers cannot book until:</p>
      <ul>{missing.map((line) => <li key={line}>{line}</li>)}</ul>
    </div>
  );
}

/** Why this booking is safe, beside the payment: each line is what the checkout really does. */
export function BookingAssurance({ phone, phoneHref, whatsapp, legalName }: { phone: string; phoneHref: string; whatsapp: string; legalName?: string }) {
  const items = [
    { icon: ShieldCheck, title: "Price checked with the airline", body: "We confirm the fare again before you pay. If it has changed, you see the new total first." },
    { icon: Smartphone, title: "Pay in francs", body: "MTN MoMo, Airtel Money or a Visa or Mastercard card, through UrubutoPay." },
    { icon: Ticket, title: "Your airline e-ticket by email", body: "With the airline's ticket numbers once payment clears, and in My Bookings." },
    { icon: Headset, title: "A Kigali desk on your booking", body: "Changes, name corrections and refunds, raised with the airline for you." },
  ];
  return (
    <section className={s.assure} aria-label="Booking with Thrill Rwanda">
      <ul className={s.assureList}>
        {items.map(({ icon: Icon, title, body }) => (
          <li key={title}><Icon aria-hidden /><b>{title}</b><small>{body}</small></li>
        ))}
      </ul>
      <div className={s.assureFoot}>
        <p className={s.assureHelp}>
          Questions before you pay? Call <a href={phoneHref}>{phone}</a> or <a href={whatsapp} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a>.
          {legalName ? <> You are paying {legalName}, Kigali, Rwanda (RDB company code {company.companyCode}).</> : null}
        </p>
        <PaymentLogos marks={["urubuto", "mtn", "airtel", "visa", "mastercard"]} className="gap-2 [&>span]:h-9 [&>span]:px-2.5 [&>span]:border-white/0" />
      </div>
    </section>
  );
}
