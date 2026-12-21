"use client";

import { useLocalPrice } from "@/components/currency/currency-context";
import { formatAmount, toMajor } from "@/lib/currency/display";
import { cn, formatMoney } from "@/lib/utils";

/**
 * A price, shown in the visitor's own currency when that differs from the one
 * it is stored and charged in: "≈ €2,240" first, the real price after it.
 * Before the visitor's currency is known, and for visitors who use the price's
 * own currency, it is the stored price alone, as the server rendered it.
 *
 * `amount` is in major units (dollars, francs). `original` sets where the
 * real price goes: beside it, on the next line, or only in the tooltip (tight
 * rows, such as the fares board).
 */
export function LocalPrice({
  amount,
  currency,
  label,
  original = "inline",
  className,
  originalClassName,
}: {
  amount: number;
  currency: string;
  /** The stored price as already formatted on the server; formatted here when left out. */
  label?: string;
  original?: "inline" | "below" | "title";
  className?: string;
  originalClassName?: string;
}) {
  const stored = label ?? formatAmount(amount, currency);
  const local = useLocalPrice(amount, currency);
  if (!local) return <span className={className}>{stored}</span>;
  const note = `${stored}, charged in ${currency}. ${local.slice(2)} is a guide at today's rate.`;
  if (original === "title") {
    return (
      <span className={className} title={note}>
        {local}
        <span className="sr-only"> ({stored})</span>
      </span>
    );
  }
  return (
    <span className={cn(original === "below" ? "inline-flex flex-col" : "inline", className)} title={note}>
      <span>{local}</span>
      <span
        className={cn(
          "text-[0.78em] font-normal opacity-75",
          original === "inline" ? "ml-1.5" : "mt-0.5 leading-tight",
          originalClassName,
        )}
      >
        {stored}
      </span>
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
