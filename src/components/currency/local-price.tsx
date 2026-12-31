"use client";

import { useDisplayCurrency, useLocalPrice } from "@/components/currency/currency-context";
import { formatAmount, toMajor } from "@/lib/currency/display";
import { cn, formatMoney } from "@/lib/utils";

/**
 * A price in the visitor's own currency: one figure, "US$166" for a visitor
 * in the USA, "RWF 246,300" in Rwanda. The note on the page (CurrencyNote)
 * says these are converted at today's rate and what checkout charges.
 *
 * Until the visitor's currency is settled the figure is held invisible, so it
 * appears once instead of changing under the reader (at most ~1 s; without
 * JavaScript the stored price shows, see the noscript rule in the layout).
 *
 * `mode="about"` is for checkout and payment: the exact charged amount
 * first, then "(about US$166)" for a visitor who uses another currency.
 */
export function LocalPrice({
  amount,
  currency,
  label,
  mode = "local",
  className,
}: {
  /** Major units: dollars, francs. */
  amount: number;
  currency: string;
  /** The stored price as already formatted on the server; formatted here when left out. */
  label?: string;
  mode?: "local" | "about";
  className?: string;
}) {
  const { ready } = useDisplayCurrency();
  const stored = label ?? formatAmount(amount, currency);
  const local = useLocalPrice(amount, currency);

  if (mode === "about") {
    return (
      <span className={className}>
        {stored}
        {local ? <span className="font-normal opacity-80"> (about {local})</span> : null}
      </span>
    );
  }
  return (
    <span
      className={cn(className, !ready && "price-pending")}
      // The exact price stays one hover away for anyone who wants it.
      title={local ? `${stored}, converted at today's rate` : undefined}
      // React would otherwise warn: the server renders the stored price, the browser may not.
      suppressHydrationWarning
    >
      {local ?? stored}
    </span>
  );
}

/** LocalPrice for an amount in stored minor units (cents; francs for RWF), labelled as formatMoney does. */
export function Money({
  minor,
  currency,
  ...rest
}: { minor: number; currency: string } & Omit<Parameters<typeof LocalPrice>[0], "amount" | "currency" | "label">) {
  return <LocalPrice amount={toMajor(minor, currency)} currency={currency} label={formatMoney(minor, currency)} {...rest} />;
}
