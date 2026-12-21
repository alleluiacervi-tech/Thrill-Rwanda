/**
 * Showing prices in the visitor's own currency.
 *
 * Every price is stored and charged in its own currency (trips in USD, flights
 * and Tembera in RWF). For reading only, a visitor abroad also sees roughly
 * what that is in their money, marked "≈", with the real price beside it.
 * Checkout and payment pages never convert: they show what is charged.
 *
 * No server or database code here, so client components share it.
 */

/** Currencies a visitor can choose, roughly in the order our visitors come from. */
export const DISPLAY_CURRENCIES = [
  "RWF", "USD", "EUR", "GBP", "KES", "UGX", "TZS", "BIF", "CDF", "ZAR", "NGN", "GHS", "ETB",
  "AED", "QAR", "SAR", "INR", "CNY", "JPY", "CAD", "AUD", "CHF", "SEK", "NOK", "DKK", "PLN", "TRY", "EGP", "MAD", "XOF", "XAF",
] as const;
export type DisplayCurrency = (typeof DISPLAY_CURRENCIES)[number];

export const isDisplayCurrency = (value: unknown): value is DisplayCurrency =>
  typeof value === "string" && (DISPLAY_CURRENCIES as readonly string[]).includes(value);

const EURO = ["AT", "BE", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES", "MC", "SM", "VA", "AD", "ME", "XK"];
const CFA_WEST = ["BJ", "BF", "CI", "GW", "ML", "NE", "SN", "TG"];
const CFA_CENTRAL = ["CM", "CF", "TD", "CG", "GQ", "GA"];

const BY_COUNTRY: Record<string, DisplayCurrency> = {
  RW: "RWF", US: "USD", GB: "GBP", KE: "KES", UG: "UGX", TZ: "TZS", BI: "BIF", CD: "CDF", ZA: "ZAR", NG: "NGN",
  GH: "GHS", ET: "ETB", AE: "AED", QA: "QAR", SA: "SAR", IN: "INR", CN: "CNY", JP: "JPY", CA: "CAD", AU: "AUD",
  CH: "CHF", LI: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", TR: "TRY", EG: "EGP", MA: "MAD",
  ...Object.fromEntries(EURO.map((c) => [c, "EUR" as const])),
  ...Object.fromEntries(CFA_WEST.map((c) => [c, "XOF" as const])),
  ...Object.fromEntries(CFA_CENTRAL.map((c) => [c, "XAF" as const])),
};

/** The visitor's currency from their country code (Cloudflare's CF-IPCountry); US dollars when unknown. */
export function currencyForCountry(country: string | null | undefined): DisplayCurrency {
  const code = country?.trim().toUpperCase();
  return (code && BY_COUNTRY[code]) || "USD";
}

/** Units of each currency per one US dollar. */
export type Rates = Record<string, number>;

/** Converts an amount (major units) between currencies through the dollar. Null when a rate is missing. */
export function convert(amount: number, from: string, to: string, rates: Rates): number | null {
  if (from === to) return amount;
  const a = from === "USD" ? 1 : rates[from];
  const b = to === "USD" ? 1 : rates[to];
  if (!a || !b || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return (amount / a) * b;
}

/**
 * Rounds a converted guide figure so it does not look more exact than it is:
 * whole units under 1,000, then three significant figures (€2,236 → €2,240,
 * KES 319,437 → KES 319,000).
 */
export function roundGuide(value: number): number {
  const abs = Math.abs(value);
  if (abs < 1000) return Math.round(value);
  const step = 10 ** (Math.floor(Math.log10(abs)) - 2);
  return Math.round(value / step) * step;
}

/** "€2,240", "US$2,450", "KES 319,000", "RWF 246,300": an unambiguous sign where there is one, else the code. */
export function formatAmount(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      currencyDisplay: "symbol",
      maximumFractionDigits: 0,
    })
      .format(value)
      .replace(/^([A-Z]{3})(\d)/, "$1 $2");
  } catch {
    return `${currency} ${Math.round(value).toLocaleString("en-GB")}`;
  }
}

/** Stored minor units to major units: RWF has no minor unit in this system. */
export const toMajor = (amountMinor: number, currency: string) => amountMinor / (currency === "RWF" ? 1 : 100);

export const CURRENCY_COOKIE = "tr_currency";
