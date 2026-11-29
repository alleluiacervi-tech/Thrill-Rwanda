"use client";

import { useState } from "react";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { FareRow } from "./flight-shop";
import type { FareCard } from "@/lib/flight-provider";
import { CABINS, CABIN_LABEL } from "@/lib/flight-shop-rules";
import { bagFacts, onboardShort } from "@/lib/flight-baggage";
import s from "./flight-shop.module.css";

export type FlightResultRow = { fare: FareCard; price: string; amount: number; currency: string; href: string; displayOnly: boolean };
const minutes = (text: string) => text ? Number(/(\d+)h/.exec(text)?.[1] ?? 0) * 60 + Number(/(\d+)m/.exec(text)?.[1] ?? 0) : Infinity;
const totalMinutes = (f: FareCard) => f.slices.reduce((n, l) => n + (l.minutes ?? minutes(l.duration)), 0);
const departure = (f: FareCard) => f.slices[0]?.segments[0]?.departLocal ?? "";
const arrival = (f: FareCard) => f.slices.at(-1)?.segments.at(-1)?.arriveLocal ?? "";
const mostStops = (f: FareCard) => Math.max(...f.slices.map(l => l.stops));
/** The same flights at the same times: one card, its fares (Saver, Classic, Flex) as options. */
const itinerary = (f: FareCard) => f.slices.map(l => l.segments.map(seg => `${seg.flight}@${seg.departLocal}`).join("+")).join("|");
const hours = (m: number) => (Number.isFinite(m) ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : "");

type Sort = "best" | "cheapest" | "fastest" | "earliest" | "latest";
const SORTS: { id: Sort; label: string; hint: string }[] = [
  { id: "best", label: "Best", hint: "Price and journey time together" },
  { id: "cheapest", label: "Cheapest", hint: "Lowest total first" },
  { id: "fastest", label: "Fastest", hint: "Shortest journey first" },
];
const EMPTY = { airlines: [] as string[], stops: [] as number[], currency: "", max: "", duration: "", layover: "", departure: "", arrival: "", cabin: "", bags: false, refundable: false };

/**
 * The results list: three ways to rank the fares, each showing its own top
 * price and time, one-tap filters for stops and airlines (with the lowest
 * price behind each), and the rarer filters folded away.
 */
export function FlightResults({ rows, returning, priceNote }: { rows: FlightResultRow[]; returning: boolean; priceNote: string }) {
  const [sort, setSort] = useState<Sort>("best");
  const [filters, setFilters] = useState(EMPTY);
  const [more, setMore] = useState(false);
  const [limit, setLimit] = useState(15);
  const currencies = [...new Set(rows.map(x => x.currency))];
  const currency = filters.currency || (currencies.length === 1 ? currencies[0] : "");
  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setLimit(15);
  };
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter(x => x !== item) : [...list, item]);
  const active = JSON.stringify(filters) !== JSON.stringify(EMPTY);

  const visible = rows.filter(row => {
    const { fare } = row;
    const segments = fare.slices.flatMap(l => l.segments);
    const connections = fare.slices.flatMap(l => l.segments.slice(1));
    return (!currency || row.currency === currency) &&
      (!filters.airlines.length || filters.airlines.includes(fare.airline.code)) &&
      (!filters.stops.length || filters.stops.includes(Math.min(mostStops(fare), 2))) &&
      (!currency || !filters.max || row.amount <= Number(filters.max)) &&
      (!filters.duration || totalMinutes(fare) <= Number(filters.duration) * 60) &&
      (!filters.layover || connections.every(l => l.connectionMinutes !== undefined && l.connectionMinutes <= Number(filters.layover) * 60)) &&
      (!filters.departure || departure(fare).slice(11, 16) >= filters.departure) &&
      (!filters.arrival || (arrival(fare) && arrival(fare).slice(11, 16) <= filters.arrival)) &&
      (!filters.cabin || segments.every(l => l.cabin === filters.cabin)) &&
      (!filters.bags || fare.checkedBag === true) && (!filters.refundable || fare.refundable === true);
  });

  // "Best": price and time each scaled 0 to 1 across what is shown, price weighing more.
  const score = (() => {
    const prices = visible.map(r => r.amount);
    const times = visible.map(r => totalMinutes(r.fare)).filter(Number.isFinite);
    const [pLo, pHi, tLo, tHi] = [Math.min(...prices), Math.max(...prices), Math.min(...times), Math.max(...times)];
    return (r: FlightResultRow) => {
      const t = totalMinutes(r.fare);
      return 0.65 * ((r.amount - pLo) / (pHi - pLo || 1)) + 0.35 * (Number.isFinite(t) ? (t - tLo) / (tHi - tLo || 1) : 1);
    };
  })();
  const rank = (by: Sort) => (a: FlightResultRow, b: FlightResultRow) => {
    const desk = Number(a.displayOnly) - Number(b.displayOnly);
    if (desk) return desk;
    switch (by) {
      case "cheapest": return a.currency.localeCompare(b.currency) || a.amount - b.amount;
      case "fastest": return totalMinutes(a.fare) - totalMinutes(b.fare) || a.amount - b.amount;
      case "earliest": return departure(a.fare).localeCompare(departure(b.fare));
      case "latest": return departure(b.fare).localeCompare(departure(a.fare));
      default: return score(a) - score(b);
    }
  };
  const top = Object.fromEntries(SORTS.map(({ id }) => [id, [...visible].sort(rank(id))[0]])) as Record<Sort, FlightResultRow | undefined>;
  // One card per itinerary, ranked by its cheapest fare.
  const groups = new Map<string, FlightResultRow[]>();
  for (const row of visible) {
    const key = `${row.displayOnly}:${itinerary(row.fare)}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const cards = [...groups.values()].map((list) => list.sort((a, b) => a.amount - b.amount));
  const sorted = cards.sort((a, b) => rank(sort)(a[0], b[0]));

  // Lowest price behind each one-tap filter, from all fares, so a choice never hides its own price.
  const lowest = (pick: (r: FlightResultRow) => boolean) => rows.filter(r => !r.displayOnly && pick(r)).sort((a, b) => a.amount - b.amount)[0];
  const stopOptions = [0, 1, 2].map(n => ({ n, row: lowest(r => Math.min(mostStops(r.fare), 2) === n) })).filter(o => o.row);
  const airlineOptions = [...new Map(rows.map(({ fare }) => [fare.airline.code, fare.airline.name]))]
    .map(([code, name]) => ({ code, name, row: lowest(r => r.fare.airline.code === code) }))
    .sort((a, b) => (a.row?.amount ?? Infinity) - (b.row?.amount ?? Infinity));
  const hasLayovers = rows.some(r => r.fare.slices.some(l => l.segments.some(seg => seg.connectionMinutes !== undefined)));

  return <>
    <div className={s.sorts} role="radiogroup" aria-label="Rank fares">
      {SORTS.map(({ id, label, hint }) => {
        const best = top[id];
        return (
          <button key={id} type="button" role="radio" aria-checked={sort === id} className={s.sortTab} onClick={() => setSort(id)} title={hint}>
            <span className={s.sortLabel}>{label}</span>
            {best ? <span className={s.sortPrice}>{best.price}</span> : <span className={s.sortPrice}>—</span>}
            {best ? <span className={s.sortMeta}>{hours(totalMinutes(best.fare))}{best.fare.slices.length > 1 ? " in all" : ""}, {mostStops(best.fare) === 0 ? "nonstop" : `${mostStops(best.fare)} stop${mostStops(best.fare) > 1 ? "s" : ""}`}</span> : null}
          </button>
        );
      })}
    </div>

    <div className={s.quick}>
      {stopOptions.length > 1 && stopOptions.map(({ n, row }) => (
        <button key={`s${n}`} type="button" className={s.chip} aria-pressed={filters.stops.includes(n)} onClick={() => set("stops", toggle(filters.stops, n))}>
          {filters.stops.includes(n) ? <Check aria-hidden /> : null}
          {n === 0 ? "Nonstop" : n === 1 ? "1 stop" : "2+ stops"}
          <small>{row!.price}</small>
        </button>
      ))}
      {airlineOptions.length > 1 && airlineOptions.map(({ code, name, row }) => (
        <button key={code} type="button" className={s.chip} aria-pressed={filters.airlines.includes(code)} onClick={() => set("airlines", toggle(filters.airlines, code))}>
          {filters.airlines.includes(code) ? <Check aria-hidden /> : null}
          {name}
          {row ? <small>{row.price}</small> : null}
        </button>
      ))}
      {rows.some(r => r.fare.checkedBag === true) && rows.some(r => r.fare.checkedBag !== true) && (
        <button type="button" className={s.chip} aria-pressed={filters.bags} onClick={() => set("bags", !filters.bags)}>
          {filters.bags ? <Check aria-hidden /> : null}Bag included
        </button>
      )}
      {rows.some(r => r.fare.refundable === true) && rows.some(r => r.fare.refundable !== true) && (
        <button type="button" className={s.chip} aria-pressed={filters.refundable} onClick={() => set("refundable", !filters.refundable)}>
          {filters.refundable ? <Check aria-hidden /> : null}Refunds allowed
        </button>
      )}
      <button type="button" className={s.moreToggle} aria-expanded={more} aria-controls="more-filters" onClick={() => setMore(!more)}>
        <SlidersHorizontal aria-hidden /> {more ? "Fewer filters" : "More filters"}
      </button>
      {active ? (
        <button type="button" className={s.clear} onClick={() => { setFilters(EMPTY); setLimit(15); }}>
          <X aria-hidden /> Clear filters
        </button>
      ) : null}
    </div>

    {more ? (
      <fieldset id="more-filters" className={s.filters}>
        <legend className="sr-only">More filters</legend>
        {currencies.length > 1 && <label>Currency<select value={filters.currency} onChange={e => set("currency", e.target.value)}>
          <option value="">All currencies</option>{currencies.map(c => <option key={c}>{c}</option>)}
        </select></label>}
        {currency && <label>Highest total ({currency})<input type="number" inputMode="numeric" min="0" step="any" value={filters.max} onChange={e => set("max", e.target.value)} /></label>}
        <label>Longest journey, hours<input type="number" inputMode="numeric" min="0" step="any" value={filters.duration} onChange={e => set("duration", e.target.value)} /></label>
        {hasLayovers && <label>Longest layover, hours<input type="number" inputMode="numeric" min="0" step="any" value={filters.layover} onChange={e => set("layover", e.target.value)} /></label>}
        <label>Leave after<input type="time" value={filters.departure} onChange={e => set("departure", e.target.value)} /></label>
        <label>Arrive by<input type="time" value={filters.arrival} onChange={e => set("arrival", e.target.value)} /></label>
        {rows.some(r => r.fare.slices.some(l => l.segments.some(seg => seg.cabin))) && <label>Cabin<select value={filters.cabin} onChange={e => set("cabin", e.target.value)}>
          <option value="">Any cabin</option>{CABINS.map(c => <option key={c} value={c}>{CABIN_LABEL[c]}</option>)}
        </select></label>}
        <label>Order<select value={sort} onChange={e => setSort(e.target.value as Sort)}>
          <option value="best">Best</option><option value="cheapest">Cheapest</option><option value="fastest">Fastest</option>
          <option value="earliest">Earliest departure</option><option value="latest">Latest departure</option>
        </select></label>
      </fieldset>
    ) : null}

    <p className={s.count} aria-live="polite">
      {visible.length ? `${cards.length} ${cards.length === 1 ? "flight" : "flights"}${active ? " match your filters" : ""}. ${priceNote}` : "No flights match your filters."}
    </p>
    {visible.length ? (
      <ul className={s.fares}>{sorted.slice(0, limit).map((list, i) => {
        const row = list[0];
        return (
          <FareRow key={row.fare.id} fare={row.fare} returning={returning} price={row.price} href={row.href}
            sub={row.displayOnly ? "Desk booking" : undefined}
            from={list.length > 1}
            options={list.length > 1 ? list.map((option) => ({
              id: option.fare.id, label: option.fare.fareBrand || "Economy", price: option.price, href: option.href,
              extra: option === row ? null : option.amount - row.amount, currency: option.currency,
              perks: [
                bagFacts(option.fare)?.short ?? (option.fare.checkedBag === true ? "Checked bag" : option.fare.checkedBag === false ? "No checked bag" : ""),
                option.fare.refundable === true ? "Refund allowed, fees may apply" : option.fare.refundable === false ? "No refunds" : "",
                ...onboardShort(option.fare.onboard).slice(0, 2),
              ].filter(Boolean),
            })) : undefined}
            badge={i === 0 && sort === "best" ? "Best choice" : list.includes(top.cheapest!) ? "Cheapest" : list.includes(top.fastest!) ? "Fastest" : undefined} />
        );
      })}</ul>
    ) : (
      <button type="button" className={s.secondary} onClick={() => { setFilters(EMPTY); setLimit(15); }}>Clear filters</button>
    )}
    {cards.length > limit && <button type="button" className={s.more} onClick={() => setLimit(limit + 15)}>Show {Math.min(15, cards.length - limit)} more flights</button>}
  </>;
}
