"use client";

import { useDisplayCurrency } from "@/components/currency/currency-context";
import { cn } from "@/lib/utils";

const names = (() => {
  try {
    return new Intl.DisplayNames(["en-GB"], { type: "currency" });
  } catch {
    return null;
  }
})();

/**
 * One line per page, beside the prices, for a visitor who sees them converted:
 * "Prices in US dollars at today's rate. You pay the exact amount in RWF at
 * checkout." Nothing shows when the prices are already in the currency charged.
 */
export function CurrencyNote({
  charge,
  atCheckout = true,
  className,
}: {
  charge: string;
  /** False where nothing is paid online, such as the art gallery. */
  atCheckout?: boolean;
  className?: string;
}) {
  const { currency, rates, ready } = useDisplayCurrency();
  if (!ready || !currency || !rates || currency === charge) return null;
  const name = names?.of(currency);
  return (
    <p className={cn("text-xs leading-relaxed opacity-80", className)}>
      Prices shown in {currency}
      {name ? ` (${name})` : ""} at today&apos;s rate.{" "}
      {atCheckout ? `You pay the exact amount in ${charge} at checkout.` : `The price itself is in ${charge}.`}
    </p>
  );
}
