"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import s from "./flight-shop.module.css";

type Day = { depart: string; return?: string; price: string | null; amount: number | null };

const dayLabel = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Seven days across the top of the results: the chosen one in the middle and
 * the lowest total on the days either side (/api/flights/day-prices), loaded
 * after the results. A tap searches that day. Hidden when nothing comes back.
 */
export function PriceStrip({ query, current }: { query: string; current: Day }) {
  const [days, setDays] = useState<Day[] | null>(null);
  const strip = useRef<HTMLElement>(null);
  // On a phone the strip scrolls: keep the chosen day in the middle.
  useEffect(() => {
    const box = strip.current;
    const chosen = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && chosen && box.scrollWidth > box.clientWidth) box.scrollLeft = chosen.offsetLeft - (box.clientWidth - chosen.clientWidth) / 2;
  }, [days]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/flights/day-prices?${query}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { days: [] }))
      .then((body: { days: Day[] }) => setDays(body.days))
      .catch(() => {});
    return () => controller.abort();
  }, [query]);

  const href = (day: Day) => {
    const params = new URLSearchParams(query);
    params.set("depart", day.depart);
    if (day.return) params.set("return", day.return);
    params.delete("flexible");
    return `/flights/book?${params}`;
  };
  if (days && !days.some((d) => d.price)) return null;
  const all = [...(days ?? []), current].sort((a, b) => a.depart.localeCompare(b.depart));
  const priced = all.filter((d) => d.amount !== null);
  const lowest = priced.length > 1 ? Math.min(...priced.map((d) => d.amount!)) : null;

  return (
    <nav ref={strip} className={s.strip} aria-label="Prices on nearby dates">
      {days === null
        ? [-3, -2, -1, 0, 1, 2, 3].map((n) => (n === 0 ? <Cell key={n} day={current} current lowest={false} /> : <span key={n} className={s.stripLoading} aria-hidden />))
        : all.map((day) => (
          day.depart === current.depart
            ? <Cell key={day.depart} day={day} current lowest={day.amount !== null && day.amount === lowest} />
            : <Link key={day.depart} href={href(day)} className={s.stripDay} data-lowest={day.amount !== null && day.amount === lowest ? "" : undefined}>
              <Body day={day} lowest={day.amount !== null && day.amount === lowest} />
            </Link>
        ))}
    </nav>
  );
}

function Cell({ day, current, lowest }: { day: Day; current: boolean; lowest: boolean }) {
  return (
    <span className={s.stripDay} aria-current={current ? "date" : undefined} data-lowest={lowest ? "" : undefined}>
      <Body day={day} lowest={lowest} />
    </span>
  );
}

function Body({ day, lowest }: { day: Day; lowest: boolean }) {
  return <>
    <span className={s.stripDate}>{dayLabel(day.depart)}</span>
    <span className={s.stripPrice}>{day.price ?? "No fares"}</span>
    {lowest ? <span className={s.stripTag}>Lowest</span> : null}
  </>;
}
