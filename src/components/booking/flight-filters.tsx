"use client";

import { useId } from "react";
import { Moon, Sun, Sunrise, Sunset } from "lucide-react";
import { CarrierLogo } from "./flight-carrier";
import s from "./flight-results.module.css";

export type Filters = {
  stops: "any" | "0" | "1";
  /** Airlines unticked: every airline shows until the traveller takes one away. */
  hidden: string[];
  maxPrice: number | null;
  maxHours: number | null;
  /** Times of day chosen for each direction; none chosen means any time. */
  times: number[][];
  bags: boolean;
  refundable: boolean;
};
export const NO_FILTERS: Filters = { stops: "any", hidden: [], maxPrice: null, maxHours: null, times: [], bags: false, refundable: false };
export const countFilters = (f: Filters) =>
  Number(f.stops !== "any") + Number(f.hidden.length > 0) + Number(f.maxPrice !== null) + Number(f.maxHours !== null) +
  f.times.filter(t => t?.length).length + Number(f.bags) + Number(f.refundable);

export const DAY_PARTS = [
  { label: "Night", range: "00:00 to 05:59", from: 0, to: 6, icon: Moon },
  { label: "Morning", range: "06:00 to 11:59", from: 6, to: 12, icon: Sunrise },
  { label: "Afternoon", range: "12:00 to 17:59", from: 12, to: 18, icon: Sun },
  { label: "Evening", range: "18:00 to 23:59", from: 18, to: 24, icon: Sunset },
];

export type Facets = {
  stops: { value: Filters["stops"]; label: string; price: string | null }[];
  airlines: { code: string; name: string; logo: string | null; price: string | null }[];
  price: { min: number; max: number; format: (n: number) => string } | null;
  hours: { min: number; max: number } | null;
  /** "Leaving Kigali", "Leaving Nairobi". */
  directions: string[];
  bags: boolean;
  refundable: boolean;
};

function Section({ title, children, onReset }: { title: string; children: React.ReactNode; onReset?: () => void }) {
  return (
    <fieldset className={s.filterSection}>
      <legend>{title}</legend>
      {onReset ? <button type="button" className={s.filterReset} onClick={onReset}>Reset</button> : null}
      {children}
    </fieldset>
  );
}

/** Every filter with what choosing it costs: the lowest price behind each option. */
export function FilterPanel({ filters, facets, update }: { filters: Filters; facets: Facets; update: (next: Partial<Filters>) => void }) {
  const id = useId();
  const priceMax = filters.maxPrice ?? facets.price?.max ?? 0;
  const hoursMax = filters.maxHours ?? facets.hours?.max ?? 0;
  return (
    <div className={s.filterPanel}>
      {facets.stops.length > 1 ? (
        <Section title="Stops" onReset={filters.stops !== "any" ? () => update({ stops: "any" }) : undefined}>
          {facets.stops.map(o => (
            <label key={o.value} className={s.filterRow}>
              <input type="radio" name={`${id}-stops`} checked={filters.stops === o.value} onChange={() => update({ stops: o.value })} />
              <span>{o.label}</span>
              {o.price ? <small>{o.price}</small> : null}
            </label>
          ))}
        </Section>
      ) : null}

      {facets.bags || facets.refundable ? (
        <Section title="Fare includes">
          {facets.bags ? (
            <label className={s.filterRow}>
              <input type="checkbox" checked={filters.bags} onChange={e => update({ bags: e.target.checked })} />
              <span>A checked bag</span>
            </label>
          ) : null}
          {facets.refundable ? (
            <label className={s.filterRow}>
              <input type="checkbox" checked={filters.refundable} onChange={e => update({ refundable: e.target.checked })} />
              <span>Refunds allowed</span>
            </label>
          ) : null}
        </Section>
      ) : null}

      {facets.price && facets.price.max > facets.price.min ? (
        <Section title="Price" onReset={filters.maxPrice !== null ? () => update({ maxPrice: null }) : undefined}>
          <label className={s.range}>
            <span className="sr-only">Highest total price</span>
            <input type="range" min={facets.price.min} max={facets.price.max} step={Math.max(1, Math.round((facets.price.max - facets.price.min) / 100))}
              value={priceMax} onChange={e => { const n = Number(e.target.value); update({ maxPrice: n >= facets.price!.max ? null : n }); }} />
            <span className={s.rangeScale}><span>{facets.price.format(facets.price.min)}</span><b>Up to {facets.price.format(priceMax)}</b></span>
          </label>
        </Section>
      ) : null}

      {facets.airlines.length > 1 ? (
        <Section title="Airlines" onReset={filters.hidden.length ? () => update({ hidden: [] }) : undefined}>
          {facets.airlines.map(a => {
            const shown = !filters.hidden.includes(a.code);
            return (
              <div key={a.code} className={s.airlineRow}>
                <label className={s.filterRow}>
                  <input type="checkbox" checked={shown}
                    onChange={() => update({ hidden: shown ? [...filters.hidden, a.code] : filters.hidden.filter(c => c !== a.code) })} />
                  <CarrierLogo code={a.code} logo={a.logo} size="sm" />
                  <span>{a.name}</span>
                  {a.price ? <small>{a.price}</small> : null}
                </label>
                <button type="button" className={s.only} onClick={() => update({ hidden: facets.airlines.filter(x => x.code !== a.code).map(x => x.code) })}
                  aria-label={`Show only ${a.name}`}>Only</button>
              </div>
            );
          })}
        </Section>
      ) : null}

      {facets.directions.map((label, i) => (
        <Section key={label} title={label} onReset={filters.times[i]?.length ? () => update({ times: filters.times.map((t, j) => (j === i ? [] : t)) }) : undefined}>
          <div className={s.dayParts}>
            {DAY_PARTS.map(({ label: part, range, icon: Icon }, k) => {
              const on = !!filters.times[i]?.includes(k);
              return (
                <button key={part} type="button" aria-pressed={on} className={s.dayPart} title={range}
                  onClick={() => {
                    const times = Array.from({ length: Math.max(filters.times.length, i + 1) }, (_, j) => filters.times[j] ?? []);
                    times[i] = on ? times[i].filter(x => x !== k) : [...times[i], k];
                    update({ times });
                  }}>
                  <Icon aria-hidden />
                  <b>{part}</b>
                  <small>{range.replace(" to ", "–").replace(/:00|:59/g, "")}</small>
                </button>
              );
            })}
          </div>
        </Section>
      ))}

      {facets.hours && facets.hours.max > facets.hours.min ? (
        <Section title="Journey time" onReset={filters.maxHours !== null ? () => update({ maxHours: null }) : undefined}>
          <label className={s.range}>
            <span className="sr-only">Longest journey in hours</span>
            <input type="range" min={facets.hours.min} max={facets.hours.max} step={1} value={hoursMax}
              onChange={e => { const n = Number(e.target.value); update({ maxHours: n >= facets.hours!.max ? null : n }); }} />
            <span className="sr-only">{hoursMax} hours</span>
            <span className={s.rangeScale}><span>{facets.hours.min}h</span><b>Up to {hoursMax}h each way</b></span>
          </label>
        </Section>
      ) : null}
    </div>
  );
}
