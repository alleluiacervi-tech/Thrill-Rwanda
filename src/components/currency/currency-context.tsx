"use client";

import * as React from "react";
import {
  convert,
  CURRENCY_COOKIE,
  formatAmount,
  isDisplayCurrency,
  roundGuide,
  type DisplayCurrency,
  type Rates,
} from "@/lib/currency/display";

/**
 * The visitor's display currency, loaded once per visit from
 * /api/visitor-currency (their country, or the currency they chose). Until it
 * arrives, and wherever a rate is missing, prices show as stored, exactly as
 * the server rendered them.
 */

type State = {
  currency: DisplayCurrency | null;
  rates: Rates | null;
  updatedAt: string | null;
  choose: (currency: DisplayCurrency) => void;
};

const CurrencyContext = React.createContext<State>({ currency: null, rates: null, updatedAt: null, choose: () => {} });

const STORE = "tr-display-currency-v1";
const FRESH_MS = 6 * 3600_000;

type Stored = { currency: DisplayCurrency; rates: Rates | null; updatedAt: string | null; at: number };

function readStore(): Stored | null {
  try {
    const raw = sessionStorage.getItem(STORE);
    if (!raw) return null;
    const value = JSON.parse(raw) as Stored;
    return isDisplayCurrency(value.currency) && Date.now() - value.at < FRESH_MS ? value : null;
  } catch {
    return null;
  }
}

function writeStore(value: Omit<Stored, "at">) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify({ ...value, at: Date.now() }));
  } catch {
    // Private mode or storage blocked: the next page asks again.
  }
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<Omit<State, "choose">>({ currency: null, rates: null, updatedAt: null });

  React.useEffect(() => {
    let live = true;
    const load = async (): Promise<Omit<Stored, "at"> | null> => {
      const stored = readStore();
      if (stored) return stored;
      const res = await fetch("/api/visitor-currency", { credentials: "same-origin" });
      const json = (res.ok ? await res.json() : null) as { currency?: string; rates?: Rates | null; updatedAt?: string | null } | null;
      if (!json || !isDisplayCurrency(json.currency)) return null;
      const next = { currency: json.currency, rates: json.rates ?? null, updatedAt: json.updatedAt ?? null };
      writeStore(next);
      return next;
    };
    load()
      .then((next) => {
        if (live && next) setState({ currency: next.currency, rates: next.rates, updatedAt: next.updatedAt });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const choose = React.useCallback((currency: DisplayCurrency) => {
    // A year, so the choice holds across visits; read by /api/visitor-currency.
    document.cookie = `${CURRENCY_COOKIE}=${currency}; path=/; max-age=31536000; samesite=lax`;
    setState((prev) => {
      const next = { ...prev, currency };
      writeStore(next as Omit<Stored, "at">);
      return next;
    });
  }, []);

  const value = React.useMemo(() => ({ ...state, choose }), [state, choose]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export const useDisplayCurrency = () => React.useContext(CurrencyContext);

/**
 * The price in the visitor's currency, when it differs from the stored one:
 * "≈ €2,240", rounded as a guide. Null when no conversion is needed or possible.
 */
export function useLocalPrice(amount: number, currency: string): string | null {
  const { currency: target, rates } = useDisplayCurrency();
  if (!target || !rates || target === currency) return null;
  const value = convert(amount, currency, target, rates);
  return value === null ? null : `≈ ${formatAmount(roundGuide(value), target)}`;
}
