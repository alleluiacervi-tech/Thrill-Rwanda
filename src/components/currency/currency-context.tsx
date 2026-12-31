"use client";

import * as React from "react";
import {
  convert,
  CURRENCY_COOKIE,
  currencyForCountry,
  formatAmount,
  isDisplayCurrency,
  roundGuide,
  type DisplayCurrency,
  type Rates,
} from "@/lib/currency/display";

/**
 * The visitor's display currency, settled once per visit:
 *
 * 1. the currency they chose (header or footer picker, kept for a year);
 * 2. else their country from the IP address (Cloudflare's CF-IPCountry,
 *    read by /api/visitor-currency);
 * 3. else the region in their browser's language setting ("en-US" → US$);
 * 4. else US dollars.
 *
 * Prices wait, invisible, until this settles (at most WAIT_MS), so a visitor
 * sees one price once instead of francs turning into dollars. Pages stay the
 * same HTML for everyone, so they can be cached.
 */

type State = {
  currency: DisplayCurrency | null;
  rates: Rates | null;
  updatedAt: string | null;
  /** True once the currency is settled, or the wait ran out: prices may show. */
  ready: boolean;
  choose: (currency: DisplayCurrency) => void;
};

// Outside a provider (tests, isolated renders) prices show as stored at once.
const CurrencyContext = React.createContext<State>({ currency: null, rates: null, updatedAt: null, ready: true, choose: () => {} });

const STORE = "tr-display-currency-v2";
const FRESH_MS = 6 * 3600_000;
/** The longest a price stays hidden on a slow connection before the stored price shows. */
const WAIT_MS = 900;

type Settled = { currency: DisplayCurrency; rates: Rates | null; updatedAt: string | null };
type Stored = Settled & { at: number };

function readStore(): Settled | null {
  try {
    const raw = sessionStorage.getItem(STORE);
    if (!raw) return null;
    const value = JSON.parse(raw) as Stored;
    return isDisplayCurrency(value.currency) && Date.now() - value.at < FRESH_MS ? value : null;
  } catch {
    return null;
  }
}

function writeStore(value: Settled) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify({ ...value, at: Date.now() }));
  } catch {
    // Private mode or storage blocked: the next page asks again.
  }
}

/** The country in the browser's language setting, e.g. "en-US" → "US". */
function browserCountry(): string | null {
  for (const tag of navigator.languages ?? [navigator.language]) {
    try {
      const region = new Intl.Locale(tag).maximize().region;
      if (region && /^[A-Z]{2}$/.test(region)) return region;
    } catch {
      // Not a valid tag; try the next.
    }
  }
  return null;
}

type Answer = { currency?: string; chosen?: boolean; country?: string | null; rates?: Rates | null; updatedAt?: string | null };

async function settle(): Promise<Settled | null> {
  const stored = readStore();
  if (stored) return stored;
  const res = await fetch("/api/visitor-currency", { credentials: "same-origin" });
  const json = (res.ok ? await res.json() : null) as Answer | null;
  if (!json) return null;
  // No choice and no country from the IP: the browser's language setting decides.
  const currency = json.chosen || json.country ? json.currency : currencyForCountry(browserCountry());
  if (!isDisplayCurrency(currency)) return null;
  const next = { currency, rates: json.rates ?? null, updatedAt: json.updatedAt ?? null };
  writeStore(next);
  return next;
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<Omit<State, "choose">>({ currency: null, rates: null, updatedAt: null, ready: false });

  React.useEffect(() => {
    let live = true;
    const giveUp = setTimeout(() => live && setState((s) => (s.ready ? s : { ...s, ready: true })), WAIT_MS);
    settle()
      .then((next) => {
        if (live) setState(next ? { ...next, ready: true } : (s) => ({ ...s, ready: true }));
      })
      .catch(() => {
        if (live) setState((s) => ({ ...s, ready: true }));
      });
    return () => {
      live = false;
      clearTimeout(giveUp);
    };
  }, []);

  const choose = React.useCallback((currency: DisplayCurrency) => {
    // Read by /api/visitor-currency on later visits.
    document.cookie = `${CURRENCY_COOKIE}=${currency}; path=/; max-age=31536000; samesite=lax`;
    setState((prev) => {
      const next = { ...prev, currency, ready: true };
      writeStore({ currency, rates: prev.rates, updatedAt: prev.updatedAt });
      return next;
    });
  }, []);

  const value = React.useMemo(() => ({ ...state, choose }), [state, choose]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export const useDisplayCurrency = () => React.useContext(CurrencyContext);

/**
 * The price in the visitor's currency, rounded as a guide ("US$166"), or null
 * when it is the price's own currency or no rate is known.
 */
export function useLocalPrice(amount: number, currency: string): string | null {
  const { currency: target, rates } = useDisplayCurrency();
  if (!target || !rates || target === currency) return null;
  const value = convert(amount, currency, target, rates);
  return value === null ? null : formatAmount(roundGuide(value), target);
}
