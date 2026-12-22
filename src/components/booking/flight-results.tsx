"use client";

import { useEffect, useRef, useState } from "react";
import { CurrencyNote } from "@/components/currency/currency-note";
import { LocalPrice } from "@/components/currency/local-price";
import Link from "next/link";
import { Briefcase, ChevronRight, Luggage, SlidersHorizontal, X } from "lucide-react";
import type { FareCard } from "@/lib/flight-provider";
import { bagFacts, onboardShort } from "@/lib/flight-baggage";
import {
  carrierOf, dayShort, daysLater, directionName, fareMinutes, hourOf, hoursText, itineraryKey, mostStops, sliceMinutes, stopsText, timeOf,
} from "@/lib/flight-itinerary";
import { CarrierLogo, carrierName } from "./flight-carrier";
import { countFilters, DAY_PARTS, FilterPanel, NO_FILTERS, type Facets, type Filters } from "./flight-filters";
import { TripPanel, type FareChoice, type FarePerk } from "./flight-trip-panel";
import s from "./flight-results.module.css";

export type FlightResultRow = {
  fare: FareCard; price: string; amount: number; currency: string; href: string; displayOnly: boolean;
  rules?: { change: string; refund: string };
};

type Sort = "best" | "cheapest" | "fastest";
const SORTS: { id: Sort; label: string; hint: string }[] = [
  { id: "best", label: "Best", hint: "Price and journey time together" },
  { id: "cheapest", label: "Cheapest", hint: "Lowest total first" },
  { id: "fastest", label: "Fastest", hint: "Shortest journey first" },
];
const PAGE = 15;
const longestSlice = (f: FareCard) => Math.max(...f.slices.map(sliceMinutes));
const money = (currency: string, n: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

/** What a fare includes, for comparing fare types side by side. */
function perksOf(row: FlightResultRow): FarePerk[] {
  const { fare } = row;
  const bags = bagFacts(fare);
  const list: FarePerk[] = [];
  if (bags) {
    list.push({ text: bags.cabin === "As the airline allows" ? "Cabin bag as the airline allows" : bags.cabin, included: !/^No cabin bag/.test(bags.cabin) });
    list.push({ text: bags.short === "No checked bag" ? "No checked bag" : bags.checked === "Ask the desk" ? "Checked bags: ask the desk" : `Checked: ${bags.checked.toLowerCase()}`, included: bags.short === "No checked bag" ? false : bags.short ? true : null });
  } else if (fare.baggage) list.push({ text: fare.baggage, included: null });
  if (row.rules?.change) list.push({ text: `Changes: ${row.rules.change.replace(/\.$/, "").toLowerCase()}`, included: /not (allowed|permitted|changeable)/i.test(row.rules.change) ? false : null });
  if (fare.refundable === true) list.push({ text: "Refund allowed, fees may apply", included: true });
  else if (fare.refundable === false) list.push({ text: "No refund", included: false });
  for (const extra of onboardShort(fare.onboard)) list.push({ text: extra, included: true });
  return list;
}

/** Cabin and checked bags as two icons with counts, the way they are checked at the airport. */
function BagIcons({ fare }: { fare: FareCard }) {
  const cabin = fare.bags?.cabin;
  const checked = fare.bags?.checked;
  if (cabin == null && checked == null) return null;
  const kg = bagFacts(fare)?.short?.match(/× (\d+) kg/)?.[1];
  const label = [
    cabin != null ? `${cabin} cabin ${cabin === 1 ? "bag" : "bags"}` : "",
    checked != null ? `${checked} checked ${checked === 1 ? "bag" : "bags"}${kg ? ` of ${kg} kg` : ""}` : "",
  ].filter(Boolean).join(", ");
  return (
    <ul className={s.bags} aria-label={`Included per traveller: ${label}`} title={`Included per traveller: ${label}`}>
      {cabin != null ? <li data-none={cabin === 0 || undefined}><Briefcase aria-hidden />{cabin}</li> : null}
      {checked != null ? <li data-none={checked === 0 || undefined}><Luggage aria-hidden />{checked}{kg ? <small>× {kg} kg</small> : null}</li> : null}
    </ul>
  );
}

function Direction({ slice, label, places, fare }: { slice: FareCard["slices"][number]; label: string; places: Record<string, string>; fare: FareCard }) {
  const first = slice.segments[0];
  const last = slice.segments.at(-1);
  if (!first || !last) return null;
  const via = slice.segments.slice(0, -1).map(seg => seg.to);
  const later = daysLater(first.departLocal, last.arriveLocal);
  const carriers = [...new Set(slice.segments.map(seg => carrierOf(seg.flight)))];
  const place = (code: string) => places[code] ?? code;
  return (
    <div className={s.direction}>
      <p className={s.directionHead}><b>{label}</b> {dayShort(first.departLocal)}</p>
      <div className={s.directionRow}>
        <span className={s.logos}>
          {carriers.slice(0, 2).map(code => <CarrierLogo key={code} code={code} logo={code === fare.airline.code ? fare.airline.logo : null} />)}
        </span>
        <span className={s.end}>
          <b>{timeOf(first.departLocal)}</b>
          <small><abbr title={place(slice.from)}>{slice.from}</abbr> {place(slice.from)}</small>
        </span>
        <span className={s.path} aria-hidden>
          <small>{hoursText(sliceMinutes(slice))}</small>
          <span className={s.pathLine}>{via.map((code, i) => <i key={`${code}-${i}`} />)}</span>
          <small data-stops={slice.stops > 0 || undefined}>{slice.stops === 0 ? "Nonstop" : `${stopsText(slice.stops)}, ${via.join(", ")}`}</small>
        </span>
        <span className={`${s.end} ${s.endArrive}`}>
          <b>{timeOf(last.arriveLocal)}{later > 0 ? <sup>+{later}</sup> : null}</b>
          <small><abbr title={place(slice.to)}>{slice.to}</abbr> {place(slice.to)}</small>
        </span>
        <span className="sr-only">
          {`${label}: leaves ${place(slice.from)} at ${timeOf(first.departLocal)}, arrives ${place(slice.to)} at ${timeOf(last.arriveLocal)}${later > 0 ? `, ${later} day${later > 1 ? "s" : ""} later` : ""}. ${hoursText(sliceMinutes(slice))}, ${slice.stops === 0 ? "nonstop" : `via ${via.map(place).join(", ")}`}. ${carriers.map(c => carrierName(c, fare.airline)).join(" and ")}.`}
        </span>
      </div>
    </div>
  );
}

function ResultCard({ list, returning, places, badge, onOpen }: {
  list: FlightResultRow[]; returning: boolean; places: Record<string, string>; badge?: string; onOpen: (id?: string) => void;
}) {
  const row = list[0];
  const { fare } = row;
  const carriers = [...new Set(fare.slices.flatMap(l => l.segments.map(seg => carrierOf(seg.flight))))];
  const codeshare = fare.slices.flatMap(l => l.segments).find(seg => seg.operating)?.operating;
  return (
    <li className={s.card}>
      <div className={s.cardMain}>
        {badge || list.length > 1 || row.displayOnly ? (
          <p className={s.tags}>
            {badge ? <span className={s.tag} data-kind={badge === "Best choice" ? "best" : undefined}>{badge}</span> : null}
            {row.displayOnly ? <span className={s.tag}>Booked by our desk</span> : null}
          </p>
        ) : null}
        {fare.slices.map((slice, i) => (
          <Direction key={i} slice={slice} fare={fare} places={places} label={directionName(i, fare.slices.length, returning)} />
        ))}
        <p className={s.cardFoot}>
          <span>{carriers.map(c => carrierName(c, fare.airline)).join(", ")}{codeshare ? `, operated by ${codeshare}` : ""}</span>
          <button type="button" className={s.details} onClick={() => onOpen()}>Flight details <ChevronRight aria-hidden /></button>
        </p>
      </div>
      <div className={s.cardBuy}>
        <BagIcons fare={fare} />
        <p className={s.price}>
          {list.length > 1 ? <small>from</small> : null}
          <b><LocalPrice amount={row.amount} currency={row.currency} label={row.price} /></b>
          <small>{list.length > 1 ? `${list.length} fare types` : fare.fareBrand || "Total price"}</small>
        </p>
        {/* Without script the link still goes to the fare; with it, the trip panel opens first. */}
        <Link href={row.href} className={s.cta} onClick={(e) => { e.preventDefault(); onOpen(); }}
          aria-label={`Select ${fare.airline.name}, ${list.length > 1 ? "from " : ""}${row.price}`}>
          Select
        </Link>
      </div>
    </li>
  );
}

/**
 * Live results: filters in a column (a sheet on phones), three rankings each
 * with its top price, one card per itinerary with its fare types folded in,
 * and the whole trip in a side panel before the traveller commits.
 */
export function FlightResults({ rows, returning, priceNote, places, heading }: {
  rows: FlightResultRow[];
  returning: boolean;
  /** "Prices are totals for 2 adults, taxes and fees included." */
  priceNote: string;
  /** Airport code to city, for every airport in the results. */
  places: Record<string, string>;
  heading: React.ReactNode;
}) {
  const [sort, setSort] = useState<Sort>("best");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<{ key: string; start?: string } | null>(null);
  const [sheet, setSheet] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const update = (next: Partial<Filters>) => { setFilters(prev => ({ ...prev, ...next })); setLimit(PAGE); };

  useEffect(() => {
    const node = sheetRef.current;
    if (!node) return;
    if (sheet && !node.open) node.showModal();
    if (!sheet && node.open) node.close();
  }, [sheet]);

  const currencies = [...new Set(rows.map(r => r.currency))];
  const currency = currencies.length === 1 ? currencies[0] : "";
  const visible = rows.filter(({ fare, amount, displayOnly }) =>
    (filters.stops === "any" || mostStops(fare) <= Number(filters.stops)) &&
    !filters.hidden.includes(fare.airline.code) &&
    (filters.maxPrice === null || !currency || displayOnly || amount <= filters.maxPrice) &&
    (filters.maxHours === null || longestSlice(fare) <= filters.maxHours * 60) &&
    fare.slices.every((slice, i) => {
      const parts = filters.times[i];
      const at = slice.segments[0]?.departLocal;
      return !parts?.length || (!!at && parts.some(k => hourOf(at) >= DAY_PARTS[k].from && hourOf(at) < DAY_PARTS[k].to));
    }) &&
    (!filters.bags || fare.checkedBag === true) && (!filters.refundable || fare.refundable === true));

  // "Best": price and time each scaled 0 to 1 across what is shown, price weighing more.
  const score = (() => {
    const prices = visible.map(r => r.amount);
    const times = visible.map(r => fareMinutes(r.fare)).filter(Number.isFinite);
    const [pLo, pHi, tLo, tHi] = [Math.min(...prices), Math.max(...prices), Math.min(...times), Math.max(...times)];
    return (r: FlightResultRow) => {
      const t = fareMinutes(r.fare);
      return 0.65 * ((r.amount - pLo) / (pHi - pLo || 1)) + 0.35 * (Number.isFinite(t) ? (t - tLo) / (tHi - tLo || 1) : 1);
    };
  })();
  const rank = (by: Sort) => (a: FlightResultRow, b: FlightResultRow) => {
    const desk = Number(a.displayOnly) - Number(b.displayOnly);
    if (desk) return desk;
    if (by === "cheapest") return a.currency.localeCompare(b.currency) || a.amount - b.amount;
    if (by === "fastest") return fareMinutes(a.fare) - fareMinutes(b.fare) || a.amount - b.amount;
    return score(a) - score(b);
  };
  const top = Object.fromEntries(SORTS.map(({ id }) => [id, [...visible].sort(rank(id))[0]])) as Record<Sort, FlightResultRow | undefined>;
  const groups = new Map<string, FlightResultRow[]>();
  for (const row of visible) {
    const key = `${row.displayOnly}:${itineraryKey(row.fare)}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const cards = [...groups.entries()].map(([key, list]) => ({ key, list: list.sort((a, b) => a.amount - b.amount) }))
    .sort((a, b) => rank(sort)(a.list[0], b.list[0]));
  const allCards = new Set(rows.map(r => `${r.displayOnly}:${itineraryKey(r.fare)}`)).size;

  // The lowest price behind each filter option, from every fare, so a choice never hides its own price.
  const cheapestOf = (pick: (r: FlightResultRow) => boolean) => rows.filter(r => !r.displayOnly && pick(r)).sort((a, b) => a.amount - b.amount)[0];
  const lowest = (pick: (r: FlightResultRow) => boolean) => cheapestOf(pick)?.price ?? null;
  const has = (pick: (r: FlightResultRow) => boolean) => rows.some(pick);
  const first = rows[0]?.fare.slices;
  const amounts = rows.filter(r => !r.displayOnly).map(r => r.amount);
  const longest = rows.map(r => longestSlice(r.fare)).filter(Number.isFinite);
  const facets: Facets = {
    stops: [
      { value: "any" as const, label: "Any number of stops", price: lowest(() => true) },
      { value: "0" as const, label: "Nonstop only", price: lowest(r => mostStops(r.fare) === 0) },
      { value: "1" as const, label: "1 stop at most", price: lowest(r => mostStops(r.fare) <= 1) },
    ].filter(o => o.value === "any" ||
      (o.value === "0" ? has(r => mostStops(r.fare) === 0) && has(r => mostStops(r.fare) > 0) : has(r => mostStops(r.fare) <= 1) && has(r => mostStops(r.fare) > 1))),
    airlines: [...new Map(rows.map(({ fare }) => [fare.airline.code, fare.airline]))]
      .map(([code, a]) => ({ code, name: a.name, logo: a.logo, row: cheapestOf(r => r.fare.airline.code === code) }))
      .sort((a, b) => (a.row?.amount ?? Infinity) - (b.row?.amount ?? Infinity))
      .map(({ row, ...a }) => ({ ...a, price: row?.price ?? null })),
    price: currency && amounts.length ? { min: Math.floor(Math.min(...amounts)), max: Math.ceil(Math.max(...amounts)), format: (n) => money(currency, n) } : null,
    hours: longest.length ? { min: Math.ceil(Math.min(...longest) / 60), max: Math.ceil(Math.max(...longest) / 60) } : null,
    directions: (first ?? []).map((slice, i) => `${directionName(i, first!.length, returning)}: leaving ${places[slice.from] ?? slice.from}`),
    bags: rows.some(r => r.fare.checkedBag === true) && rows.some(r => r.fare.checkedBag !== true),
    refundable: rows.some(r => r.fare.refundable === true) && rows.some(r => r.fare.refundable !== true),
  };
  const active = countFilters(filters);
  const clear = () => { setFilters(NO_FILTERS); setLimit(PAGE); };
  const openCard = open ? cards.find(c => c.key === open.key) ?? [...groups.entries()].map(([key, list]) => ({ key, list })).find(c => c.key === open.key) : null;

  return (
    <div className={s.layout}>
      <aside className={s.aside} aria-label="Filters">
        <div className={s.asideHead}>
          <p>{active ? `${cards.length} of ${allCards} flights` : `${allCards} ${allCards === 1 ? "flight" : "flights"}`}</p>
          {active ? <button type="button" onClick={clear}>Clear all</button> : null}
        </div>
        <FilterPanel filters={filters} facets={facets} update={update} />
      </aside>

      <div className={s.main}>
        {heading}
        <div className={s.toolbar}>
          <button type="button" className={s.filterButton} onClick={() => setSheet(true)} aria-haspopup="dialog">
            <SlidersHorizontal aria-hidden /> Filters{active ? <span>{active}</span> : null}
          </button>
          <p className={s.count} aria-live="polite">
            {visible.length ? `${cards.length} ${cards.length === 1 ? "flight" : "flights"}${active ? ` of ${allCards}` : ""}` : "No flights match"}
          </p>
        </div>

        <div className={s.sorts} role="radiogroup" aria-label="Order flights by">
          {SORTS.map(({ id, label, hint }) => {
            const best = top[id];
            return (
              <button key={id} type="button" role="radio" aria-checked={sort === id} className={s.sort} onClick={() => setSort(id)} title={hint}>
                <span>{label}</span>
                <b>{best?.price ?? "–"}</b>
                {best ? <small>{hoursText(fareMinutes(best.fare))}{best.fare.slices.length > 1 ? " in all" : ""}, {stopsText(mostStops(best.fare)).toLowerCase()}</small> : null}
              </button>
            );
          })}
        </div>

        <p className={s.note}>{priceNote}</p>
        {rows[0] ? <CurrencyNote charge={rows[0].currency} className={s.note} /> : null}

        {visible.length ? (
          <ul className={s.cards}>
            {cards.slice(0, limit).map(({ key, list }, i) => (
              <ResultCard key={key} list={list} returning={returning} places={places}
                badge={i === 0 && sort === "best" ? "Best choice" : list.includes(top.cheapest!) ? "Cheapest" : list.includes(top.fastest!) ? "Fastest" : undefined}
                onOpen={(start) => setOpen({ key, start })} />
            ))}
          </ul>
        ) : (
          <div className={s.empty}>
            <p><b>No flights match these filters.</b> Clear one or more to see the other fares on this route.</p>
            <button type="button" className={s.secondaryButton} onClick={clear}>Clear filters</button>
          </div>
        )}
        {cards.length > limit ? (
          <button type="button" className={s.more} onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, cards.length - limit)} more flights</button>
        ) : null}
      </div>

      <dialog ref={sheetRef} className={s.sheet} aria-label="Filters" onClose={() => setSheet(false)}>
        <header className={s.sheetHead}>
          <h2>Filters</h2>
          {active ? <button type="button" className={s.sheetClear} onClick={clear}>Clear all</button> : null}
          <button type="button" className={s.panelClose} onClick={() => setSheet(false)} aria-label="Close filters"><X aria-hidden /></button>
        </header>
        <div className={s.sheetBody}><FilterPanel filters={filters} facets={facets} update={update} /></div>
        <footer className={s.sheetFoot}>
          <button type="button" className={s.cta} onClick={() => setSheet(false)}>
            {visible.length ? `Show ${cards.length} ${cards.length === 1 ? "flight" : "flights"}` : "No flights match"}
          </button>
        </footer>
      </dialog>

      {openCard ? (
        <TripPanel fare={openCard.list[0].fare} returning={returning} places={places} start={open?.start}
          note={priceNote.replace(/^Prices are totals/, "Total")}
          choices={openCard.list.map((r): FareChoice => ({
            id: r.fare.id, label: r.fare.fareBrand || "Standard fare", price: r.price, href: r.href, perks: perksOf(r),
            extra: r === openCard.list[0] ? null : `+ ${money(r.currency, r.amount - openCard.list[0].amount)}`,
          }))}
          onClose={() => setOpen(null)} />
      ) : null}
    </div>
  );
}
