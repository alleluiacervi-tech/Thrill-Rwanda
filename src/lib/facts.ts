/**
 * The facts registry (brief §6.1): every Rwanda travel number a page, a
 * title, structured data or a preview image states comes from here.
 *
 * Each fact keeps the sentence it was copied from, the page that sentence
 * is on, and the day it was read. A fact past its `reviewBy` date is
 * expired. An expired critical fact (a permit price, a visa fee, a park fee)
 * is withheld from every page, and the facts test fails, so a deploy cannot
 * publish it until someone re-reads the source and moves the dates on.
 * The nightly check (/api/cron/facts) lists what is due.
 *
 * Fees set by the Government of Rwanda in US dollars are quoted in dollars,
 * as published, and labelled as the official tariff. Thrill's own prices are
 * in francs.
 */

export type Audience =
  | "rwandan-eac-citizen"
  | "african-citizen-resident"
  | "foreign-resident"
  | "non-resident"
  | "au-commonwealth-francophonie"
  | "all";

export const AUDIENCE_LABELS: Record<Audience, string> = {
  "rwandan-eac-citizen": "Rwandan and EAC citizens",
  "african-citizen-resident": "African citizens and residents of Africa",
  "foreign-resident": "Foreign residents of Rwanda",
  "non-resident": "Foreign non-residents",
  "au-commonwealth-francophonie": "African Union, Commonwealth and Francophonie nationals",
  all: "Everyone",
};

export type Fact = {
  key: string;
  label: string;
  value: number | string;
  /** "USD", "RWF", "days", "visitors"… */
  unit: string;
  audience: Audience;
  /** The sentence on the source page, as it reads. */
  quote: string;
  sourceName: string;
  sourceUrl: string;
  /** official: a government or operator page. press: a Rwandan newspaper reporting the official announcement. */
  sourceKind: "official" | "press";
  /** The day the source page was read, YYYY-MM-DD (Kigali). */
  verifiedAt: string;
  /** Re-read the source by this day, YYYY-MM-DD. */
  reviewBy: string;
  /** Who re-reads it. */
  owner: string;
  /** Withheld from every page once past reviewBy. */
  critical: boolean;
  validFrom?: string;
  validTo?: string;
  note?: string;
};

const DESK = "Travel desk";

export const FACTS: Fact[] = [
  {
    key: "gorilla-permit-standard",
    label: "Gorilla trekking permit, standard rate",
    value: 1500,
    unit: "USD",
    audience: "non-resident",
    quote:
      "The Rwanda Development Board today announced an increase in the price of Gorilla Permits from US$ 750 to US $1,500 for all visitors effective immediately.",
    sourceName: "Rwanda Development Board, 6 May 2017",
    sourceUrl: "https://rdb.rw/?p=2972",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2026-12-31",
    owner: DESK,
    critical: true,
    validFrom: "2017-05-06",
    note: "The rate every visitor pays outside the promotions below. One hour with a habituated gorilla family in Volcanoes National Park.",
  },
  {
    key: "gorilla-permit-promo-rwandan-eac",
    label: "Gorilla trekking permit, 2026 promotional rate",
    value: 200,
    unit: "USD",
    audience: "rwandan-eac-citizen",
    quote:
      "Under the revised rates, Rwandan citizens and East African Community nationals will pay $200 for a gorilla trekking permit in Volcanoes National Park.",
    sourceName: "Taarifa Rwanda, reporting the Rwanda Development Board, 5 January 2026",
    sourceUrl: "https://taarifa.rw/2026/01/05/rdb-extends-promotional-gorilla-trekking-permit-rates-through-2026/",
    sourceKind: "press",
    verifiedAt: "2026-12-06",
    reviewBy: "2026-12-31",
    owner: DESK,
    critical: true,
    validTo: "2026-12-31",
    note: "Not valid June to October 2026. Bring a national ID, a valid passport or a birth certificate.",
  },
  {
    key: "gorilla-permit-promo-african",
    label: "Gorilla trekking permit, 2026 promotional rate",
    value: 500,
    unit: "USD",
    audience: "african-citizen-resident",
    quote: "Africans and African residents will benefit from a promotional rate of $500.",
    sourceName: "Taarifa Rwanda, reporting the Rwanda Development Board, 5 January 2026",
    sourceUrl: "https://taarifa.rw/2026/01/05/rdb-extends-promotional-gorilla-trekking-permit-rates-through-2026/",
    sourceKind: "press",
    verifiedAt: "2026-12-06",
    reviewBy: "2026-12-31",
    owner: DESK,
    critical: true,
    validTo: "2026-12-31",
    note: "Not valid June to October 2026. Residents show a resident ID, diplomatic card or a visa covering at least four consecutive months.",
  },
  {
    key: "visa-on-arrival-single",
    label: "Visa on arrival, single entry",
    value: 50,
    unit: "USD",
    audience: "all",
    quote: "Nationals of all countries are eligible to obtain a visa on arrival (V1) for a stay of up to 30 days single-entry on payment of the prescribed fee of USD 50",
    sourceName: "Embassy of the Republic of Rwanda in Türkiye (gov.rw)",
    sourceUrl: "https://www.rwandainturkey.gov.rw/services/service-details/tourist-and-business-visa",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-03-06",
    owner: DESK,
    critical: true,
    note: "Up to 30 days. Visa fees are non-refundable.",
  },
  {
    key: "visa-multiple-entry",
    label: "Visa, multiple entry",
    value: 70,
    unit: "USD",
    audience: "all",
    quote: "90 days multiple-entries on payment of the prescribed fee of USD 70",
    sourceName: "Embassy of the Republic of Rwanda in Türkiye (gov.rw)",
    sourceUrl: "https://www.rwandainturkey.gov.rw/services/service-details/tourist-and-business-visa",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-03-06",
    owner: DESK,
    critical: true,
    note: "Up to 90 days.",
  },
  {
    key: "visa-waiver-au-commonwealth-francophonie",
    label: "Visa fee waived, 30 days",
    value: 0,
    unit: "USD",
    audience: "au-commonwealth-francophonie",
    quote:
      "Nationals of countries who are members of the following international organisations are eligible to obtain a visa on arrival and waived visa fees for a stay of 30 days. African Union The Commonwealth La Francophonie",
    sourceName: "Embassy of the Republic of Rwanda in Türkiye (gov.rw)",
    sourceUrl: "https://www.rwandainturkey.gov.rw/services/service-details/tourist-and-business-visa",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-03-06",
    owner: DESK,
    critical: true,
  },
  {
    key: "visa-waiver-eac",
    label: "Visa fee waived, up to 6 months",
    value: 0,
    unit: "USD",
    audience: "rwandan-eac-citizen",
    quote:
      "Nationals of countries who are members of the East African Community are eligible to obtain a visa on arrival and waived visa fees for a stay of up to 6 months.",
    sourceName: "Embassy of the Republic of Rwanda in Türkiye (gov.rw)",
    sourceUrl: "https://www.rwandainturkey.gov.rw/services/service-details/tourist-and-business-visa",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-03-06",
    owner: DESK,
    critical: true,
  },
  {
    key: "tourism-revenue-2025",
    label: "Tourism revenue, 2025",
    value: 685,
    unit: "million USD",
    audience: "all",
    quote: "Tourism continued to deliver strong results, with revenues reaching USD 685 million, up from USD 647 million in 2024 (+6 YoY), supported by 1.49 million visitor arrivals (+9% YoY)",
    sourceName: "Rwanda Development Board, 2025 performance",
    sourceUrl: "https://rdb.rw/?p=14755",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-06-30",
    owner: DESK,
    critical: false,
  },
  {
    key: "visitor-arrivals-2025",
    label: "Visitor arrivals, 2025",
    value: 1.49,
    unit: "million visitors",
    audience: "all",
    quote: "supported by 1.49 million visitor arrivals (+9% YoY)",
    sourceName: "Rwanda Development Board, 2025 performance",
    sourceUrl: "https://rdb.rw/?p=14755",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-06-30",
    owner: DESK,
    critical: false,
  },
  {
    key: "mice-revenue-2025",
    label: "Meetings and events (MICE) revenue, 2025",
    value: 94.7,
    unit: "million USD",
    audience: "all",
    quote:
      "The Meetings, Incentives, Conferences and Exhibitions (MICE) segment generated USD 94.7 million, up from USD 84.8 million in 2024 (+11 YoY), driven by 165 international and regional events",
    sourceName: "Rwanda Development Board, 2025 performance",
    sourceUrl: "https://rdb.rw/?p=14755",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-06-30",
    owner: DESK,
    critical: false,
  },
  {
    key: "mice-events-2025",
    label: "International and regional events hosted, 2025",
    value: 165,
    unit: "events",
    audience: "all",
    quote: "driven by 165 international and regional events",
    sourceName: "Rwanda Development Board, 2025 performance",
    sourceUrl: "https://rdb.rw/?p=14755",
    sourceKind: "official",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-06-30",
    owner: DESK,
    critical: false,
  },
  {
    key: "fx-pricing-fine",
    label: "Fine for pricing in foreign currency without authorisation, first offence",
    value: 5_000_000,
    unit: "RWF",
    audience: "all",
    quote: "For pricing in foreign currency, the penalty is Rwf5 million for the first instance",
    sourceName: "The New Times, on the National Bank of Rwanda regulation",
    sourceUrl: "https://www.newtimes.co.rw/article/26944/news/finance/a-look-at-new-penalties-for-illegal-foreign-currency-operations-in-rwanda",
    sourceKind: "press",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-06-06",
    owner: DESK,
    critical: false,
    note: "Tourism entities and travel agencies holding a valid RDB Tourism Operating Licence, and air ticketing agencies, are authorised to transact in foreign currency (BNR directive, 2025).",
  },
  {
    key: "bugesera-airport-opening",
    label: "New Kigali airport at Bugesera, expected opening",
    value: "2028",
    unit: "year",
    audience: "all",
    quote: "Rwanda’s new airport in Bugesera District is expected to start operating in 2028, RwandAir CEO Yvonne Manzi Makolo announced",
    sourceName: "The New Times, 15 May 2024",
    sourceUrl: "https://www.newtimes.co.rw/article/16800/news/infrastructure/completion-of-rwandas-new-airport-extended-to-2028",
    sourceKind: "press",
    verifiedAt: "2026-12-06",
    reviewBy: "2027-03-06",
    owner: DESK,
    critical: false,
  },
];

/** Dated entries for /updates: what changed in Rwanda travel, and in our own records of it. */
export type FactChange = { date: string; title: string; body: string; keys?: string[]; href?: string };

export const FACT_CHANGES: FactChange[] = [
  {
    date: "2026-12-06",
    title: "Gorilla permit rates for the rest of 2026 recorded",
    body: "US$200 for Rwandan and EAC citizens and US$500 for African citizens and residents until 31 December 2026, except June to October; US$1,500 standard. No 2027 tariff had been published when we checked.",
    keys: ["gorilla-permit-standard", "gorilla-permit-promo-rwandan-eac", "gorilla-permit-promo-african"],
    href: "/guides/rwanda-gorilla-permit-price",
  },
  {
    date: "2026-12-06",
    title: "Rwanda visa fees checked",
    body: "Visa on arrival for every nationality: US$50 single entry (30 days), US$70 multiple entry (90 days). Fees waived for 30 days for African Union, Commonwealth and Francophonie nationals, and up to six months for EAC nationals.",
    keys: ["visa-on-arrival-single", "visa-multiple-entry", "visa-waiver-au-commonwealth-francophonie", "visa-waiver-eac"],
    href: "/guides/rwanda-visa-on-arrival",
  },
  {
    date: "2026-12-06",
    title: "ONOMO Hotel Kigali meeting rooms corrected",
    body: "The operator now lists iJuru 1 and iJuru 2 (up to 50 guests each, 100 combined) and Amahoro 3 (up to 30). Our directory had a single 80-person room.",
    href: "/venues/onomo-kigali",
  },
];

/* ------------------------------------------------------------------ rules */

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A fact is usable only with an https source, a quote, and real dates. */
export function validFact(fact: Partial<Fact>): fact is Fact {
  if (!fact.key || !fact.label || !fact.unit || !fact.quote || !fact.sourceName || !fact.owner || !fact.audience) return false;
  if (fact.value === undefined || (typeof fact.value === "number" && !Number.isFinite(fact.value))) return false;
  if (!fact.verifiedAt || !DATE.test(fact.verifiedAt) || !fact.reviewBy || !DATE.test(fact.reviewBy)) return false;
  if (fact.reviewBy < fact.verifiedAt) return false;
  try {
    if (new URL(fact.sourceUrl ?? "").protocol !== "https:") return false;
  } catch {
    return false;
  }
  return true;
}

/** Today in Kigali, YYYY-MM-DD. */
export const kigaliDay = (now: Date) => new Date(now.getTime() + 2 * 3_600_000).toISOString().slice(0, 10);

export const isExpired = (fact: Fact, now: Date) => fact.reviewBy < kigaliDay(now);

/** Facts past their review date, critical ones first. */
export function expiredFacts(now: Date, facts: Fact[] = FACTS) {
  return facts.filter((fact) => isExpired(fact, now)).sort((a, b) => Number(b.critical) - Number(a.critical) || a.reviewBy.localeCompare(b.reviewBy));
}

/**
 * The fact a page may state, or null. Null for an unknown key, an invalid
 * entry, or a critical fact past its review date.
 */
export function fact(key: string, now: Date, facts: Fact[] = FACTS): Fact | null {
  const found = facts.find((item) => item.key === key);
  if (!found || !validFact(found)) return null;
  if (found.critical && isExpired(found, now)) return null;
  return found;
}

/** Every fact a page may state now. */
export function publishedFacts(now: Date, facts: Fact[] = FACTS) {
  return facts.flatMap((item) => {
    const published = fact(item.key, now, facts);
    return published ? [published] : [];
  });
}

const usd = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const rwfNumber = new Intl.NumberFormat("en-GB");

/** "US$1,500", "RWF 5,000,000", "Free", "US$685 million", "2028". */
export function factValue(item: Fact) {
  if (typeof item.value === "string") return item.value;
  if (item.unit === "USD") return item.value === 0 ? "Free" : `US$${usd.format(item.value)}`;
  if (item.unit === "RWF") return `RWF ${rwfNumber.format(item.value)}`;
  if (item.unit === "million USD") return `US$${usd.format(item.value)} million`;
  if (item.unit === "million visitors") return `${usd.format(item.value)} million`;
  return `${usd.format(item.value)} ${item.unit}`;
}

export const factDate = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
