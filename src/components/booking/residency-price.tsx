"use client";

import * as React from "react";
import { isResidency, rateFor, RESIDENCIES, type Residency, type TourRates } from "@/lib/residency";
import { cn, formatMoney } from "@/lib/utils";
import { LocalPrice } from "@/components/currency/local-price";
import { toMajor } from "@/lib/currency/display";

/**
 * The visitor's residency, chosen once and remembered in this browser, so
 * every price on the site is the one they will actually pay. Park fees make
 * the citizen and international rates very different: showing the cheapest
 * to everyone means an overseas visitor meets a quote two or three times
 * higher than the card, which costs the sale.
 *
 * Until a visitor chooses, prices show the international rate (the honest
 * default: nobody is surprised upward). Pages whose audience is mostly
 * Rwandan, such as Tembera i Wacu, pass their own fallback.
 */

const KEY = "thrill:residency";
const EVENT = "thrill:residency";

export const VISITOR_LABELS: Record<Residency, string> = {
  CITIZEN: "East African citizen",
  RESIDENT: "Resident in East Africa",
  NON_RESIDENT: "International visitor",
};

function read(): Residency | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return isResidency(value) ? value : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The residency this visitor chose, or null before they have chosen. */
export function useChosenResidency(): Residency | null {
  return React.useSyncExternalStore(subscribe, read, () => null);
}

/** The residency to price for: their choice, else the page's fallback. */
export function useResidency(fallback: Residency = "NON_RESIDENT"): Residency {
  return useChosenResidency() ?? fallback;
}

export function chooseResidency(residency: Residency) {
  try {
    window.localStorage.setItem(KEY, residency);
  } catch {
    // Private windows can refuse storage; the choice then lasts this page only.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** One price, for the visitor's residency. */
export function ResidencyPrice({
  rates,
  currency = "USD",
  fallback,
  className,
}: {
  rates: TourRates;
  currency?: string;
  fallback?: Residency;
  className?: string;
}) {
  const residency = useResidency(fallback);
  const minor = rateFor(rates, residency);
  return <LocalPrice amount={toMajor(minor, currency)} currency={currency} label={formatMoney(minor, currency)} className={cn("tnum", className)} />;
}

/** "Prices for: International visitor ▾", wherever prices are shown. */
export function ResidencySwitch({
  fallback,
  className,
  tone = "light",
}: {
  fallback?: Residency;
  className?: string;
  tone?: "light" | "dark";
}) {
  const residency = useResidency(fallback);
  const id = React.useId();
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", className)}>
      <label htmlFor={id} className={tone === "dark" ? "text-white/70" : "text-[var(--ink-faint)]"}>
        Prices for
      </label>
      <select
        id={id}
        value={residency}
        onChange={(e) => isResidency(e.target.value) && chooseResidency(e.target.value)}
        className={cn(
          "cursor-pointer rounded-[2px] border px-2.5 py-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-sun-400",
          tone === "dark"
            ? "border-white/25 bg-white/10 text-white [&>option]:text-forest-950"
            : "border-[var(--line-strong)] bg-[var(--paper-raised)] text-[var(--ink)]",
        )}
      >
        {RESIDENCIES.map((r) => (
          <option key={r} value={r}>
            {VISITOR_LABELS[r]}
          </option>
        ))}
      </select>
    </span>
  );
}
