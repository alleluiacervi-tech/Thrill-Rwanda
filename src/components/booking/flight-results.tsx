"use client";

import { useState } from "react";
import { FareRow } from "./flight-shop";
import type { FareCard } from "@/lib/flight-provider";
import { CABINS, CABIN_LABEL } from "@/lib/flight-shop-rules";
import s from "./flight-shop.module.css";

export type FlightResultRow = { fare: FareCard; price: string; amount: number; currency: string; href: string; displayOnly: boolean };
const minutes = (text: string) => text ? Number(/(\d+)h/.exec(text)?.[1] ?? 0) * 60 + Number(/(\d+)m/.exec(text)?.[1] ?? 0) : Infinity;
const totalMinutes = (f: FareCard) => f.slices.reduce((n, l) => n + (l.minutes ?? minutes(l.duration)), 0);
const departure = (f: FareCard) => f.slices[0]?.segments[0]?.departLocal ?? "";
const arrival = (f: FareCard) => f.slices.at(-1)?.segments.at(-1)?.arriveLocal ?? "";

export function FlightResults({ rows, returning }: { rows: FlightResultRow[]; returning: boolean }) {
  const [filters, setFilters] = useState({ sort: "recommended", airline: "", currency: "", stops: "", min: "", max: "", duration: "", layover: "", departure: "", arrival: "", cabin: "", bags: false, refundable: false });
  const [limit, setLimit] = useState(15);
  const currencies = [...new Set(rows.map(x => x.currency))];
  const currency = filters.currency || (currencies.length === 1 ? currencies[0] : "");
  const airlines = [...new Map(rows.map(({ fare }) => [fare.airline.code, fare.airline.name]))];
  const set = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setLimit(15);
  };
  const visible = rows.filter(row => {
    const { fare } = row;
    const segments = fare.slices.flatMap(l => l.segments);
    const connections = fare.slices.flatMap(l => l.segments.slice(1));
    return (!currency || row.currency === currency) &&
      (!filters.airline || fare.airline.code === filters.airline) &&
      (!filters.stops || Math.max(...fare.slices.map(l => l.stops)) === Number(filters.stops)) &&
      (!currency || ((!filters.min || row.amount >= Number(filters.min)) && (!filters.max || row.amount <= Number(filters.max)))) &&
      (!filters.duration || totalMinutes(fare) <= Number(filters.duration) * 60) &&
      (!filters.layover || connections.every(l => l.connectionMinutes !== undefined && l.connectionMinutes <= Number(filters.layover) * 60)) &&
      (!filters.departure || departure(fare).slice(11, 16) >= filters.departure) &&
      (!filters.arrival || (arrival(fare) && arrival(fare).slice(11, 16) <= filters.arrival)) &&
      (!filters.cabin || segments.every(l => l.cabin === filters.cabin)) &&
      (!filters.bags || fare.checkedBag === true) && (!filters.refundable || fare.refundable === true);
  });
  visible.sort((a, b) => {
    switch (filters.sort) {
      case "cheapest": return a.currency.localeCompare(b.currency) || a.amount - b.amount;
      case "fastest": return totalMinutes(a.fare) - totalMinutes(b.fare);
      case "earliest": return departure(a.fare).localeCompare(departure(b.fare));
      case "latest": return departure(b.fare).localeCompare(departure(a.fare));
      default: return Number(a.displayOnly) - Number(b.displayOnly);
    }
  });
  const field = (key: "min" | "max" | "duration" | "layover", label: string) => (
    <label>{label}<input type="number" min="0" step="any" value={filters[key]} onChange={e => set(key, e.target.value)} /></label>
  );

  return <>
    <fieldset className={s.filters}>
      <legend>Filter and sort fares</legend>
      <label>Sort<select value={filters.sort} onChange={e => set("sort", e.target.value)}>
        <option value="recommended">Recommended</option><option value="cheapest">Cheapest{currencies.length > 1 ? " by currency" : ""}</option><option value="fastest">Fastest</option>
        <option value="earliest">Earliest departure</option><option value="latest">Latest departure</option>
      </select></label>
      <label>Airline<select value={filters.airline} onChange={e => set("airline", e.target.value)}>
        <option value="">All airlines</option>{airlines.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select></label>
      <label>Most stops on any leg<select value={filters.stops} onChange={e => set("stops", e.target.value)}>
        <option value="">Any</option>{[...new Set(rows.map(r => Math.max(...r.fare.slices.map(l => l.stops))))].sort((a,b) => a-b).map(n => <option key={n} value={n}>{n === 0 ? "Nonstop" : n}</option>)}
      </select></label>
      {currencies.length > 1 && <label>Currency<select value={filters.currency} onChange={e => set("currency", e.target.value)}>
        <option value="">All currencies</option>{currencies.map(c => <option key={c}>{c}</option>)}
      </select></label>}
      {currency && field("min", `Minimum price (${currency})`)}
      {currency && field("max", `Maximum price (${currency})`)}
      {field("duration", "Maximum total hours")}
      {rows.some(r => r.fare.slices.some(l => l.segments.some(seg => seg.connectionMinutes !== undefined))) && field("layover", "Maximum hours per layover")}
      <label>Depart after<input type="time" value={filters.departure} onChange={e => set("departure", e.target.value)} /></label>
      <label>Final arrival by<input type="time" value={filters.arrival} onChange={e => set("arrival", e.target.value)} /></label>
      {rows.some(r => r.fare.slices.some(l => l.segments.some(seg => seg.cabin))) && <label>Cabin<select value={filters.cabin} onChange={e => set("cabin", e.target.value)}>
        <option value="">Any cabin</option>{CABINS.map(c => <option key={c} value={c}>{CABIN_LABEL[c]}</option>)}
      </select></label>}
      {rows.some(r => r.fare.checkedBag !== undefined) && <label><input type="checkbox" checked={filters.bags} onChange={e => set("bags", e.target.checked)} /> Checked baggage included</label>}
      {rows.some(r => r.fare.refundable !== undefined) && <label><input type="checkbox" checked={filters.refundable} onChange={e => set("refundable", e.target.checked)} /> Refundable before departure</label>}
    </fieldset>
    <p className={s.count} aria-live="polite">{visible.length ? `Showing ${Math.min(limit, visible.length)} of ${visible.length} matching fares` : "No fares match your filters."}</p>
    <ul className={s.fares}>{visible.slice(0, limit).map(row => (
      <FareRow key={row.fare.id} fare={row.fare} returning={returning} price={row.price} sub={row.displayOnly ? "Desk booking" : "All travellers"} href={row.href} />
    ))}</ul>
    {visible.length > limit && <button type="button" className={s.secondary} onClick={() => setLimit(limit + 15)}>Show more fares</button>}
  </>;
}
