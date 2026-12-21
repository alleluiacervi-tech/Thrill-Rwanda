"use client";

import { useDisplayCurrency } from "@/components/currency/currency-context";
import { DISPLAY_CURRENCIES, isDisplayCurrency } from "@/lib/currency/display";
import { cn } from "@/lib/utils";

const names = (() => {
  try {
    return new Intl.DisplayNames(["en-GB"], { type: "currency" });
  } catch {
    return null;
  }
})();

/** "Show prices in": the visitor's choice, kept for a year. Charges stay in each price's own currency. */
export function CurrencyPicker({ className, credit }: { className?: string; credit?: { label: string; url: string } }) {
  const { currency, choose, rates } = useDisplayCurrency();
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm", className)}>
      <label className="flex items-center gap-2">
        <span>Show prices in</span>
        <select
          value={currency ?? ""}
          onChange={(e) => isDisplayCurrency(e.target.value) && choose(e.target.value)}
          className="rounded-full border border-white/25 bg-transparent px-3 py-1.5 text-sm text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun-300 [&>option]:text-[var(--ink)]"
        >
          {currency ? null : <option value="">As listed</option>}
          {DISPLAY_CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code}
              {names ? ` · ${names.of(code)}` : ""}
            </option>
          ))}
        </select>
      </label>
      <span className="text-xs opacity-80">
        Guide only; you pay in the price&apos;s own currency.
        {rates && credit ? (
          <>
            {" "}
            <a href={credit.url} className="underline underline-offset-2" target="_blank" rel="noopener noreferrer">
              {credit.label}
            </a>
          </>
        ) : null}
      </span>
    </div>
  );
}
