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

/** Pages that state several facts. Each was read on the fact's own `verifiedAt` day. */
type Source = Pick<Fact, "sourceName" | "sourceUrl" | "sourceKind">;
const official = (sourceName: string, sourceUrl: string): Source => ({ sourceName, sourceUrl, sourceKind: "official" });

const RDB_GORILLA = official("Rwanda Development Board, tourist permit booking site", "https://visitrwandabookings.rdb.rw/rdbportal/mountain-gorilla-tracking");
const RDB_LOW_SEASON = official("Rwanda Development Board, low season discount", "https://visitrwandabookings.rdb.rw/rdbportal/web/rdb/low-season-discount");
const RDB_ADVANCE = official("Rwanda Development Board, advance booking of tourist permit", "https://visitrwandabookings.rdb.rw/rdbportal/web/rdb/advbooking");
const RDB_GOLDEN_MONKEYS = official("Rwanda Development Board, golden monkeys permit", "https://visitrwandabookings.rdb.rw/rdbportal/golden-monkeys");
const VR_GORILLAS = official("Visit Rwanda, gorilla tracking", "https://visitrwanda.com/interests/gorilla-tracking/");
const VR_WEATHER = official("Visit Rwanda, weather", "https://visitrwanda.com/facts/weather/");
const VR_WEAR = official("Visit Rwanda, what to wear", "https://visitrwanda.com/facts/what-to-wear/");
const VR_MONEY = official("Visit Rwanda, money", "https://visitrwanda.com/facts/money/");
const VR_HEALTH = official("Visit Rwanda, health", "https://visitrwanda.com/facts/health/");
const VR_PLASTIC = official("Visit Rwanda, plastic ban", "https://visitrwanda.com/facts/plastic-ban/");
const VR_CONNECTIVITY = official("Visit Rwanda, connectivity", "https://visitrwanda.com/facts/connectivity/");
const VR_GETTING_AROUND = official("Visit Rwanda, getting around", "https://visitrwanda.com/facts/getting-around/");
const VR_PRIMATES = official("Visit Rwanda, primate tracking", "https://visitrwanda.com/interests/primate-tracking/");
const VR_CANOPY = official("Visit Rwanda, canopy walkway", "https://visitrwanda.com/interests/canopy-walkway/");
const VR_VISAS = official("Visit Rwanda, immigration and visas", "https://visitrwanda.com/facts/immigration-visas/");
const VR_KIVU = official("Visit Rwanda, Lake Kivu", "https://visitrwanda.com/destinations/lake-kivu/");
const VR_RUBAVU = official("Visit Rwanda, Rubavu", "https://visitrwanda.com/destinations/rubavu/");
const VR_MUSANZE = official("Visit Rwanda, Musanze", "https://visitrwanda.com/destinations/musanze/");
const VR_ITINERARIES = official("Visit Rwanda, itineraries", "https://visitrwanda.com/tourism/plan-a-trip/itineraries/");
const AKAGERA_PRICES = official(
  "Akagera Management Company, pricing for Akagera National Park 2026-2027",
  "https://visitakagera.org/sites/default/files/akagera/documents/Akagera-NP-Pricing-List-2026-2027-2.pdf",
);
const AKAGERA_FAQ = official("Akagera National Park, visiting Akagera and FAQs", "https://visitakagera.org/sites/default/files/2026-12/FAQ_Akagera-NP%20%281%29.pdf");
const NYUNGWE_PRICES = official(
  "Nyungwe National Park, pricing scheme 2025-2026",
  "https://visitnyungwe.org/sites/default/files/nyungwe/documents/Nyungwe-Pricing-Scheme-Rates-2025_2026.pdf",
);
const NYUNGWE_FAQ = official("Nyungwe National Park, frequently asked questions", "https://visitnyungwe.org/sites/default/files/nyungwe/documents/Frequently-Asked-Questions.pdf");
const UWA_LETTER = official("Uganda Wildlife Authority, letter of 26 February 2026", "https://ugandawildlife.org/wp-content/uploads/2026/03/Tariff-changes-2026-2027.pdf");
const UWA_TARIFF = official("Uganda Wildlife Authority, conservation tariff 2024-2026", "https://ugandawildlife.org/wp-content/uploads/2026/10/UWA-Conservation-Tariff-July-2024-June-2026.pdf");
const UK_ADVICE = official("UK Foreign, Commonwealth & Development Office, Rwanda travel advice", "https://www.gov.uk/foreign-travel-advice/rwanda");
const UK_SAFETY = official("UK Foreign, Commonwealth & Development Office, Rwanda: safety and security", "https://www.gov.uk/foreign-travel-advice/rwanda/safety-and-security");
const UK_ENTRY = official("UK Foreign, Commonwealth & Development Office, Rwanda: entry requirements", "https://www.gov.uk/foreign-travel-advice/rwanda/entry-requirements");
const US_ADVISORY = official(
  "US Department of State, Rwanda travel advisory",
  "https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Rwanda.html",
);
const AU_ADVICE = official("Australian Government, Smartraveller: Rwanda", "https://www.smartraveller.gov.au/destinations/africa/rwanda");
const EMBASSY_VISA = official("Embassy of the Republic of Rwanda in Türkiye (gov.rw)", "https://www.rwandainturkey.gov.rw/services/service-details/tourist-and-business-visa");
const KGM_VISIT = official("Kigali Genocide Memorial, visit", "https://kgm.rw/visit/");
const KIGALI_CITY = official("City of Kigali, what to visit in Kigali", "https://www.kigalicity.gov.rw/1/city-guide/what-to-visit-in-kigali");

const VR_KINGS_PALACE = official("Visit Rwanda, King's Palace", "https://visitrwanda.com/interests/kings-palace/");
const RCHA_MUSEUMS = official(
  "Rwanda Cultural Heritage Academy, museums",
  "https://www.rwandaheritage.gov.rw/ishami-rishinzwe-guteza-imbere-inganda-zubuhanzi-na-ndangamuco",
);
const RCHA_VISIT = official("Rwanda Cultural Heritage Academy, visiting the museums", "https://www.rwandaheritage.gov.rw/default-title/gusura-ingoro-ndangamurage");

const READ = "2026-12-10";
/** Fees and travel advice tied to the calendar year: re-read before the year ends. */
const YEAR_END = "2026-12-31";
/** Rules and descriptions that change rarely. */
const MID_2027 = "2027-06-10";

/** A fact read at its source on 10 December 2026. */
const read = (
  source: Source,
  reviewBy: string,
  critical: boolean,
  entry: Omit<Fact, keyof Source | "verifiedAt" | "reviewBy" | "owner" | "critical">,
): Fact => ({ ...entry, ...source, verifiedAt: READ, reviewBy, owner: DESK, critical });

export const FACTS: Fact[] = [
  {
    key: "gorilla-permit-standard",
    label: "Gorilla trekking permit, standard rate",
    value: 1500,
    unit: "USD",
    audience: "non-resident",
    quote: "Tourist Permit Fee. Visitor Category: Foreigner. Fee for Adult: $ 1500",
    ...RDB_GORILLA,
    verifiedAt: "2026-12-10",
    reviewBy: "2027-01-31",
    owner: DESK,
    critical: true,
    validFrom: "2017-05-06",
    note: "The rate every visitor pays outside the promotions below, unchanged since the Board announced it on 6 May 2017.",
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
    verifiedAt: "2026-12-10",
    reviewBy: "2026-12-31",
    owner: DESK,
    critical: true,
    validTo: "2026-12-31",
    note: "Not valid June to October 2026. Bring a national ID, a valid passport or a birth certificate. The Board's booking site listed the same rate on 10 December 2026.",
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
    verifiedAt: "2026-12-10",
    reviewBy: "2026-12-31",
    owner: DESK,
    critical: true,
    validTo: "2026-12-31",
    note: "Not valid June to October 2026. Residents show a resident ID, diplomatic card or a visa covering at least four consecutive months. The Board's booking site listed the same rate, for foreign residents of Rwanda too, on 10 December 2026.",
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
    verifiedAt: "2026-12-10",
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
    verifiedAt: "2026-12-10",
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
    verifiedAt: "2026-12-10",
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
    verifiedAt: "2026-12-10",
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

  /* ---- Gorilla trekking rules, from the Board's booking site and Visit Rwanda (read 10 December 2026) ---- */
  read(RDB_GORILLA, MID_2027, false, {
    key: "gorilla-minimum-age",
    label: "Gorilla trekking, minimum age",
    value: 15,
    unit: "years",
    audience: "all",
    quote: "The minimum age for Gorilla tracking is 15 years.",
  }),
  read(RDB_GORILLA, MID_2027, false, {
    key: "gorilla-briefing-time",
    label: "Gorilla trekking, briefing at Kinigi",
    value: "7:00 am",
    unit: "time",
    audience: "all",
    quote:
      "On the day of you are scheduled to trek, you must present yourself for briefing at the RDB Tourism & Conservation offices situated at the prefecture offices in Kinigi at 7:00 AM.",
  }),
  read(RDB_GORILLA, MID_2027, false, {
    key: "gorilla-group-size",
    label: "Gorilla trekking, visitors per gorilla family",
    value: 8,
    unit: "visitors",
    audience: "all",
    quote: "Maximum of 8 visitors per group.",
  }),
  read(RDB_GORILLA, MID_2027, false, {
    key: "gorilla-viewing-time",
    label: "Gorilla trekking, time with the gorillas",
    value: "one hour",
    unit: "duration",
    audience: "all",
    quote: "Viewing time is limited to one hour.",
  }),
  read(RDB_GORILLA, MID_2027, false, {
    key: "gorilla-distance",
    label: "Gorilla trekking, distance to keep from the gorillas",
    value: 7,
    unit: "metres",
    audience: "all",
    quote:
      "To minimize possible transmission of human diseases, visitors are Asked to Maintain a distance of 7 meters (about 22 feet) from the gorillas.",
  }),
  read(RDB_GORILLA, MID_2027, false, {
    key: "gorilla-refund-no-contact",
    label: "Gorilla permit, refund after a full day without finding the gorillas",
    value: 75,
    unit: "%",
    audience: "all",
    quote:
      "those who would have tracked the whole day and failed to make contact with a gorilla family for one reason or another will be refunded 75% of the tracking fee.",
    note: "No refund for late arrival, a delayed flight, absence or a cancelled trip.",
  }),
  read(RDB_GORILLA, YEAR_END, true, {
    key: "gorilla-promo-excluded-months",
    label: "Gorilla permit, months the promotional rates do not apply",
    value: "June to October",
    unit: "months",
    audience: "all",
    quote: "Please note that these are promotional rates. They are NOT applicable for the period from JUNE to OCTOBER 2026.",
    validTo: "2026-12-31",
  }),
  read(RDB_GORILLA, MID_2027, false, {
    key: "kigali-musanze-drive",
    label: "Drive from Kigali to Musanze",
    value: 90,
    unit: "minutes",
    audience: "all",
    quote: "Muzanze is 90 minute drive from Rwanda's capital city, Kigali.",
  }),
  read(RDB_LOW_SEASON, MID_2027, true, {
    key: "gorilla-low-season-discount",
    label: "Gorilla permit, low season discount",
    value: 30,
    unit: "%",
    audience: "all",
    quote:
      "30% Discount requirements are: * For combined trips to other National Parks in Rwanda (Akagera NP and/or Nyungwe NP) - Two nights from one of the mentioned parks (Confirmation Payment receipt from the hotel and one activity paid).",
    note: "Or one night in Akagera and one in Nyungwe, consecutive, with an activity. One discounted permit per person for each stay.",
  }),
  read(RDB_LOW_SEASON, MID_2027, true, {
    key: "gorilla-low-season-months",
    label: "Gorilla permit, months of the low season discount",
    value: "November to May",
    unit: "months",
    audience: "all",
    quote: "Only Applicable: From November to May",
  }),
  read(RDB_ADVANCE, MID_2027, false, {
    key: "gorilla-advance-deposit",
    label: "Gorilla permit, deposit for an advance booking",
    value: 40,
    unit: "%",
    audience: "all",
    quote:
      "user should book the permit by paying 40% to 99% of the visiting fee and confirm their permit before 30 days by paying rest of the fee.",
    note: "The Board addresses this to travel and tour operators.",
  }),
  read(RDB_ADVANCE, MID_2027, false, {
    key: "gorilla-balance-deadline",
    label: "Gorilla permit, days before the trek to pay the balance",
    value: 30,
    unit: "days",
    audience: "all",
    quote:
      "user should book the permit by paying 40% to 99% of the visiting fee and confirm their permit before 30 days by paying rest of the fee.",
  }),
  read(VR_GORILLAS, MID_2027, false, {
    key: "gorilla-permits-per-day",
    label: "Gorilla permits issued each day in Rwanda",
    value: 96,
    unit: "permits",
    audience: "all",
    quote:
      "With only 96 permits available each day in Rwanda, it is highly recommended to book in advance, either online or via a reputable tour operator.",
  }),
  read(VR_GORILLAS, MID_2027, false, {
    key: "gorilla-families",
    label: "Habituated gorilla families visitors can track",
    value: 12,
    unit: "families",
    audience: "all",
    quote: "There are twelve gorilla families living in the Volcanoes National Park, which are fully habituated, with a few others habituated solely for scientific research.",
  }),
  read(VR_GORILLAS, MID_2027, false, {
    key: "gorilla-trek-length",
    label: "Gorilla trekking, length of the walk",
    value: "30 minutes to four or more hours",
    unit: "duration",
    audience: "all",
    quote: "Hikes up to their various locations can last anything from 30 minutes to four or more hours, reaching an altitude of between 2,500m and 4,000m.",
  }),
  read(VR_GORILLAS, MID_2027, false, {
    key: "gorilla-community-share",
    label: "Share of gorilla permit revenue that goes to local communities",
    value: 10,
    unit: "%",
    audience: "all",
    quote: "10% of the revenue from the permits is channelled towards local communities, to build schools and health centres, as well as roads.",
  }),
  read(RDB_GOLDEN_MONKEYS, MID_2027, true, {
    key: "golden-monkey-permit",
    label: "Golden monkey tracking permit, Volcanoes National Park",
    value: 100,
    unit: "USD",
    audience: "non-resident",
    quote: "Visitor Category: Foreigner. Adult: $ 100",
  }),
  read(RDB_GOLDEN_MONKEYS, MID_2027, true, {
    key: "golden-monkey-permit-rwandan",
    label: "Golden monkey tracking permit, Volcanoes National Park, Rwandan citizens",
    value: 4000,
    unit: "RWF",
    audience: "rwandan-eac-citizen",
    quote: "Visitor Category: Rwandan citizen. Adult: RWF 4000",
    note: "Rwandan citizens. The Board lists East African citizens at US$65.",
  }),
  read(RDB_GOLDEN_MONKEYS, MID_2027, false, {
    key: "golden-monkey-minimum-age",
    label: "Golden monkey tracking, minimum age",
    value: 12,
    unit: "years",
    audience: "all",
    quote: "The minimum age for Golden Monkeys tracking is 12 years.",
  }),

  /* ---- Uganda, for the comparison (Uganda Wildlife Authority) ---- */
  read(UWA_LETTER, "2027-06-30", true, {
    key: "uganda-gorilla-permit",
    label: "Uganda gorilla tracking permit",
    value: 800,
    unit: "USD",
    audience: "non-resident",
    quote: "UWA is also announcing the following tariff adjustments that will take effect on 1st January 2027: Gorilla Tracking, FNR ($) 800",
    note: "Foreign non-residents, in Bwindi and Mgahinga. The Authority's 2024-2026 tariff gives the same US$800.",
  }),
  read(UWA_LETTER, "2027-06-30", true, {
    key: "uganda-gorilla-permit-low-season",
    label: "Uganda gorilla tracking permit, low season",
    value: 600,
    unit: "USD",
    audience: "non-resident",
    quote: "UWA has introduced discounted low season rates applicable during the months of April, May, and November as follows: Gorilla Tracking, FNR (USD) 600",
    note: "The Authority adds that low season permits cannot be rescheduled.",
  }),
  read(UWA_LETTER, "2027-06-30", true, {
    key: "uganda-low-season-months",
    label: "Uganda gorilla permit, low season months",
    value: "April, May and November",
    unit: "months",
    audience: "all",
    quote: "UWA has introduced discounted low season rates applicable during the months of April, May, and November",
  }),
  read(UWA_TARIFF, "2027-06-30", false, {
    key: "uganda-gorilla-distance",
    label: "Uganda gorilla tracking, distance to keep from the gorillas",
    value: 10,
    unit: "metres",
    audience: "all",
    quote: "Maintain a 10m (32.8ft) distance from the gorilla",
  }),
  read(UWA_TARIFF, "2027-06-30", false, {
    key: "uganda-gorilla-minimum-age",
    label: "Uganda gorilla tracking, minimum age",
    value: 15,
    unit: "years",
    audience: "all",
    quote: "Minimum age for tracking is 15 years",
  }),
  read(UWA_TARIFF, "2027-06-30", false, {
    key: "uganda-gorilla-group-size",
    label: "Uganda gorilla tracking, visitors per gorilla group",
    value: 8,
    unit: "visitors",
    audience: "all",
    quote: "Maximum number of visitors is eight persons per gorilla group",
  }),

  /* ---- Akagera National Park (Akagera Management Company, 2026-2027 list) ---- */
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-entry-citizen",
    label: "Akagera National Park entry, Rwandan and EAC citizens, one day or night",
    value: 15_000,
    unit: "RWF",
    audience: "rwandan-eac-citizen",
    quote: "Entry fee / self-drive permit. 1 Day/Night. Rwandan/EAC Citizen, per person: RWF 15,000",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-entry-citizen-child",
    label: "Akagera National Park entry, Rwandan and EAC citizen children aged 6 to 12",
    value: 10_000,
    unit: "RWF",
    audience: "rwandan-eac-citizen",
    quote: "Rwandan/EAC Citizen children 6-12: RWF 10,000",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-entry-foreign-resident",
    label: "Akagera National Park entry, foreign residents of Rwanda and the EAC, one day or night",
    value: 50,
    unit: "USD",
    audience: "foreign-resident",
    quote: "Foreign Residents Rwanda/EAC: USD 50",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-entry-foreign-resident-child",
    label: "Akagera National Park entry, foreign resident children aged 6 to 12",
    value: 30,
    unit: "USD",
    audience: "foreign-resident",
    quote: "Foreign Residents Rwanda/EAC children 6-12: USD 30",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-entry-african",
    label: "Akagera National Park entry, African citizens from outside the EAC, one day or night",
    value: 50,
    unit: "USD",
    audience: "african-citizen-resident",
    quote: "Pan-African (out of EAC): USD 50",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-entry-international",
    label: "Akagera National Park entry, international visitors, one day or night",
    value: 100,
    unit: "USD",
    audience: "non-resident",
    quote: "International Visitor: USD 100",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-entry-international-child",
    label: "Akagera National Park entry, international children aged 6 to 12",
    value: 50,
    unit: "USD",
    audience: "non-resident",
    quote: "International Visitor children 6 - 12: USD 50",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-later-nights-discount",
    label: "Akagera National Park entry, reduction for the second and third nights",
    value: 50,
    unit: "%",
    audience: "all",
    quote: "The fee reduces by 50% for the second and third nights and then free for any subsequent nights for up to one week.",
    note: "Visitors staying outside the park pay the entry fee for each day they enter.",
  }),
  read(AKAGERA_PRICES, "2027-06-30", false, {
    key: "akagera-free-age",
    label: "Akagera National Park, age up to which children enter free",
    value: 5,
    unit: "years",
    audience: "all",
    quote: "Children 5 or below do not pay entry fees",
  }),
  read(AKAGERA_PRICES, "2027-06-30", false, {
    key: "akagera-adult-age",
    label: "Akagera National Park, age from which the adult rate applies",
    value: 13,
    unit: "years",
    audience: "all",
    quote: "13-year-olds and above pay adult rates for entry fees and activities.",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-vehicle-fee",
    label: "Akagera National Park vehicle fee, Rwandan or EAC registered vehicle or minibus",
    value: 10,
    unit: "USD",
    audience: "all",
    quote: "Vehicle fee. Vehicle / Minibus (Rwandan/EAC registered): USD 10",
    note: "Foreign-registered vehicles US$40.",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-guide-half-day",
    label: "Akagera National Park, guide for a self-drive game drive, half day",
    value: 25,
    unit: "USD",
    audience: "all",
    quote: "Guide for self-drive game drive. Per guide / ½ day: USD 25",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-guide-full-day",
    label: "Akagera National Park, guide for a self-drive game drive, full day",
    value: 40,
    unit: "USD",
    audience: "all",
    quote: "Guide for self-drive game drive. Per guide / full day: USD 40",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-boat-trip",
    label: "Akagera National Park, scheduled boat trip on Lake Ihema, morning or day, adult",
    value: 35,
    unit: "USD",
    audience: "all",
    quote: "Boat trip – scheduled morning/day. Price pp / 1 hrs. Adults 13+: USD 35. Children 6 - 12: USD 20",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-boat-trip-sunset",
    label: "Akagera National Park, scheduled sunset boat trip, adult",
    value: 45,
    unit: "USD",
    audience: "all",
    quote: "Boat trip – scheduled sunset trip. Price pp / 1 hrs. Adults 13+: USD 45. Children 6 - 12: USD 30",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-night-drive",
    label: "Akagera National Park, night drive run by the park, adult",
    value: 40,
    unit: "USD",
    audience: "all",
    quote: "Night drive (operated by AMC). pp/2.5hrs / vehicle, driver, guide/min. 2/max. 12. Adults 13+: USD 40. Children 6 - 12: USD 25",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-game-drive-half-day",
    label: "Akagera National Park, park vehicle with driver and guide, half day",
    value: 200,
    unit: "USD",
    audience: "all",
    quote: "Game drive day (AMC operated). ½ day max. 5hrs/vehicle, driver, guide/max. 7: USD 200",
    note: "For the vehicle, up to seven people, on top of entry fees.",
  }),
  read(AKAGERA_PRICES, "2027-06-30", true, {
    key: "akagera-game-drive-full-day",
    label: "Akagera National Park, park vehicle with driver and guide, full day",
    value: 350,
    unit: "USD",
    audience: "all",
    quote: "Full day / vehicle, driver, guide / max. 7 pax: USD 350",
    note: "For the vehicle, up to seven people, on top of entry fees.",
  }),
  read(AKAGERA_PRICES, "2027-06-30", false, {
    key: "akagera-payment",
    label: "Akagera National Park, how to pay",
    value: "MTN MoMo, Direct Pay Online, bank transfer or a Visa or Mastercard card",
    unit: "payment",
    audience: "all",
    quote: "We are cashless. The cashless payment options available are MTN MOMO, Direct Pay Online (DPO), Bank transfer/deposit, and credit card (Visa or MasterCard).",
  }),
  read(AKAGERA_FAQ, "2027-06-30", false, {
    key: "kigali-akagera-distance",
    label: "Distance from Kigali to Akagera National Park",
    value: 110,
    unit: "km",
    audience: "all",
    quote: "Akagera National Park is approximately 110km from Kigali and travel time will be around 2 - 2.5 hours.",
  }),
  read(AKAGERA_FAQ, "2027-06-30", false, {
    key: "kigali-akagera-drive",
    label: "Drive from Kigali to Akagera National Park",
    value: "2 to 2.5 hours",
    unit: "duration",
    audience: "all",
    quote: "Akagera National Park is approximately 110km from Kigali and travel time will be around 2 - 2.5 hours.",
  }),
  read(AKAGERA_FAQ, "2027-06-30", false, {
    key: "akagera-visitor-centre-hours",
    label: "Akagera National Park visitor centre, opening hours",
    value: "6am to 6pm",
    unit: "time",
    audience: "all",
    quote: "A visitor centre is open every day between 6am and 6pm with a small café, curio shop, information and education centre.",
  }),
  read(AKAGERA_FAQ, "2027-06-30", false, {
    key: "akagera-booking",
    label: "Akagera National Park, booking ahead",
    value: "Not needed for a self-drive day visit",
    unit: "rule",
    audience: "all",
    quote:
      "Visitors coming for the day who do not require any additional activities and do not wish to take a guide, i.e. self-drive, self-guided, visitors or visitors who are flexible and happy to make arrangements for a guide or additional activities on arrival, do not need to book or pay in advance.",
  }),
  read(AKAGERA_FAQ, "2027-06-30", false, {
    key: "akagera-activity-deposit",
    label: "Akagera National Park, deposit to book an activity ahead",
    value: 50,
    unit: "%",
    audience: "all",
    quote: "In order to do this a minimum of 50% deposit is required to confirm the booking.",
  }),

  /* ---- Nyungwe National Park (the park's 2025-2026 scheme: re-read when the 2027 list is out) ---- */
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-entry-citizen",
    label: "Nyungwe National Park entry, Rwandan and EAC citizens, one night",
    value: 10_000,
    unit: "RWF",
    audience: "rwandan-eac-citizen",
    quote: "PARK FEES – RWANDAN/EAC CITIZENS. Adult park fees (per person per night): RWF10,000",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-entry-resident",
    label: "Nyungwe National Park entry, residents of Rwanda and the EAC, one night",
    value: 60,
    unit: "USD",
    audience: "foreign-resident",
    quote: "PARK FEES - RWANDAN/EAC RESIDENTS. Adult park fees (per person per night): $60",
    validTo: "2026-12-31",
    note: "The same US$60 applies to African citizens and residents from outside East Africa.",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-entry-international",
    label: "Nyungwe National Park entry, international guests, one night",
    value: 100,
    unit: "USD",
    audience: "non-resident",
    quote: "PARK FEES - INTERNATIONAL GUESTS. Adult park fees (per person per night): $100",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-later-nights-discount",
    label: "Nyungwe National Park entry, reduction for the second and third nights",
    value: 50,
    unit: "%",
    audience: "all",
    quote: "The fee reduces by 50% for the second and third nights, and then free for any subsequent nights for up to a week.",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-canopy-citizen",
    label: "Nyungwe canopy walk, Rwandan and EAC citizens",
    value: 5000,
    unit: "RWF",
    audience: "rwandan-eac-citizen",
    quote: "CANOPY WALK, GUIDED BIRDING, PRIMATE TRACKING AND NIGHT TREKS – PER PERSON. Rwanda/EAC citizen: RWF5,000",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-canopy-resident",
    label: "Nyungwe canopy walk, international visitors resident in Rwanda or the EAC",
    value: 20,
    unit: "USD",
    audience: "foreign-resident",
    quote: "CANOPY WALK, GUIDED BIRDING, PRIMATE TRACKING AND NIGHT TREKS – PER PERSON. International visitor resident in Rwanda/EAC: $20",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-canopy-international",
    label: "Nyungwe canopy walk, international and African visitors",
    value: 40,
    unit: "USD",
    audience: "non-resident",
    quote: "CANOPY WALK, GUIDED BIRDING, PRIMATE TRACKING AND NIGHT TREKS – PER PERSON. International & Africa visitor: $40",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-chimp-citizen",
    label: "Nyungwe chimpanzee tracking, Rwandan and EAC citizens",
    value: 25_000,
    unit: "RWF",
    audience: "rwandan-eac-citizen",
    quote: "CHIMPANZEE TRACKING – PER PERSON. Rwanda/EAC citizen: RWF25,000",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-chimp-resident",
    label: "Nyungwe chimpanzee tracking, international visitors resident in Rwanda or the EAC",
    value: 75,
    unit: "USD",
    audience: "foreign-resident",
    quote: "CHIMPANZEE TRACKING – PER PERSON. International visitor resident in Rwanda/EAC: $75",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, YEAR_END, true, {
    key: "nyungwe-chimp-international",
    label: "Nyungwe chimpanzee tracking, international and African visitors",
    value: 150,
    unit: "USD",
    audience: "non-resident",
    quote: "CHIMPANZEE TRACKING – PER PERSON. International & Africa visitor: $150",
    validTo: "2026-12-31",
  }),
  read(NYUNGWE_PRICES, MID_2027, false, {
    key: "nyungwe-chimp-minimum-age",
    label: "Nyungwe chimpanzee tracking, minimum age",
    value: 15,
    unit: "years",
    audience: "all",
    quote: "No children under the age of 15 years",
  }),
  read(NYUNGWE_PRICES, MID_2027, false, {
    key: "nyungwe-chimp-group-size",
    label: "Nyungwe chimpanzee tracking, adults per chimpanzee community",
    value: 8,
    unit: "adults",
    audience: "all",
    quote: "Maximum 8 adults per community. Rate includes services of a guide.",
  }),
  read(NYUNGWE_PRICES, MID_2027, false, {
    key: "nyungwe-activity-group",
    label: "Nyungwe canopy walk and guided walks, group size",
    value: "two to eight guests",
    unit: "group",
    audience: "all",
    quote: "Minimum 2 & maximum 8 guests per activity.",
  }),
  read(NYUNGWE_FAQ, MID_2027, false, {
    key: "kigali-nyungwe-drive",
    label: "Drive from Kigali to Nyungwe National Park",
    value: "5 to 6 hours",
    unit: "duration",
    audience: "all",
    quote: "It takes 5 to 6 hours to drive from Kigali to Nyungwe (213km to Uwinka Visitor Center) and (234km to Gisakura Visitor Center).",
  }),
  read(NYUNGWE_FAQ, MID_2027, false, {
    key: "kigali-uwinka-distance",
    label: "Distance from Kigali to Uwinka Visitor Centre, Nyungwe",
    value: 213,
    unit: "km",
    audience: "all",
    quote: "It takes 5 to 6 hours to drive from Kigali to Nyungwe (213km to Uwinka Visitor Center) and (234km to Gisakura Visitor Center).",
  }),
  read(NYUNGWE_FAQ, MID_2027, false, {
    key: "nyungwe-payment",
    label: "Nyungwe National Park, how to pay",
    value: "Direct Pay Online, a credit card, bank transfer or mobile money",
    unit: "payment",
    audience: "all",
    quote: "The park is implementing cashless policy. You can pay with DirectPay Online (DPO), credit cards, Transfer and Mobile Money.",
  }),
  read(NYUNGWE_FAQ, MID_2027, false, {
    key: "nyungwe-guided",
    label: "Nyungwe National Park, guides",
    value: "All park activities are guided",
    unit: "rule",
    audience: "all",
    quote: "All park activities are guided.",
  }),
  read(VR_CANOPY, MID_2027, false, {
    key: "canopy-walkway-length",
    label: "Nyungwe canopy walkway, length",
    value: 160,
    unit: "metres",
    audience: "all",
    quote: "The 160m long and 70m high suspension bridge is accessible as part of a guided tour along the Igishigishigi trail, or to those hiking the Imbaraga or Umuyove trails.",
  }),
  read(VR_CANOPY, MID_2027, false, {
    key: "canopy-walkway-height",
    label: "Nyungwe canopy walkway, height",
    value: 70,
    unit: "metres",
    audience: "all",
    quote: "The 160m long and 70m high suspension bridge is accessible as part of a guided tour along the Igishigishigi trail, or to those hiking the Imbaraga or Umuyove trails.",
  }),
  read(VR_CANOPY, MID_2027, false, {
    key: "canopy-walkway-start",
    label: "Nyungwe canopy walkway, where the walk starts",
    value: "an hour's walk from the Uwinka Reception Centre",
    unit: "place",
    audience: "all",
    quote:
      "Along the hour’s walk to the canopy walkway from the Uwinka Reception Centre, visitors will see countless butterflies, orchids and colourful birds, including many endemic to the region.",
  }),
  read(VR_PRIMATES, MID_2027, false, {
    key: "chimp-tracking-start",
    label: "Chimpanzee tracking, start time",
    value: "5.30am",
    unit: "time",
    audience: "all",
    quote:
      "Tracking starts early, at 5.30am, and can last anything from an hour to several hours depending on where the chimps are – visitors spend a maximum of one hour with them once they are found.",
  }),

  /* ---- Seasons, clothes, money and getting around (Visit Rwanda, the tourism board's site) ---- */
  read(VR_WEATHER, MID_2027, false, {
    key: "rwanda-dry-season",
    label: "Rwanda's dry season",
    value: "June to mid-September",
    unit: "months",
    audience: "all",
    quote: "The dry season, from June to mid-September, sees light cloud cover and occasional light rainfall. The roads and paths tend to be easier to navigate in this period.",
  }),
  read(VR_WEATHER, MID_2027, false, {
    key: "rwanda-rainy-seasons",
    label: "Rwanda's rainy seasons",
    value: "mid-February to May and mid-September to mid-December",
    unit: "months",
    audience: "all",
    quote: "There are two rainy seasons in a year, from mid-February to May and mid-September to mid-December.",
  }),
  read(VR_WEATHER, MID_2027, false, {
    key: "rwanda-temperature-range",
    label: "Rwanda's usual temperature range",
    value: "15°C at night to 30°C by day",
    unit: "temperature",
    audience: "all",
    quote:
      "Peak temperatures rarely exceed 30°C (86°F) in the daytime or drop below 15°C (59°F) at night. Akagera is generally the warmest and the Virunga mountains the coolest.",
  }),
  read(VR_WEAR, MID_2027, false, {
    key: "akagera-avoid-blue",
    label: "Clothing colour to avoid in Akagera National Park",
    value: "Avoid blue in Akagera National Park",
    unit: "rule",
    audience: "all",
    quote: "Avoid wearing blue in Akagera National Park, which attracts tse tse flies, and take sensible precautions against mosquitos and other bites.",
  }),
  read(VR_WEAR, MID_2027, false, {
    key: "gorilla-trek-clothing",
    label: "What to wear for gorilla tracking",
    value: "Sturdy clothing, solid walking shoes, gloves and gaiters",
    unit: "rule",
    audience: "all",
    quote:
      "When tracking gorillas, wear sturdier clothing to protect against stinging nettles, and solid walking shoes. Consider bringing gardening or leather gloves as well as gaiters.",
  }),
  read(RDB_GORILLA, MID_2027, false, {
    key: "gorilla-trek-clothing-board",
    label: "What to wear for gorilla tracking, as the Board advises",
    value: "Long trousers and shirts, steady walking shoes or hiking boots, raingear",
    unit: "rule",
    audience: "all",
    quote: "Recommended clothing is long trousers and shirts when in the forest to avoid nettle stings. Steady walking shoes or hiking boots are essential. Raingear is useful.",
  }),
  read(VR_WEAR, MID_2027, false, {
    key: "rwanda-dress-code",
    label: "Dress code in Rwanda",
    value: "Informal yet respectful",
    unit: "rule",
    audience: "all",
    quote:
      "Dress codes are informal yet respectful. Men tend to wear trousers but shorts are fine, although walking around without a shirt is frowned upon. Women will feel more comfortable in knee-length or longer.",
  }),
  read(VR_WEAR, MID_2027, false, {
    key: "rwanda-park-clothing",
    label: "Clothing for Volcanoes and Nyungwe National Parks",
    value: "Slightly heavier clothing and a lightweight waterproof jacket",
    unit: "rule",
    audience: "all",
    quote:
      "In Volcanoes National Park and Nyungwe National Park slightly heavier clothing is useful. A lightweight waterproof jacket may come in handy in the moist mountains.",
  }),
  read(VR_PLASTIC, MID_2027, false, {
    key: "plastic-bag-ban",
    label: "Plastic bags banned in Rwanda since",
    value: "2008",
    unit: "year",
    audience: "all",
    quote: "Banned by law since 2008, any plastic bags in your luggage will be confiscated at the airport or other point of entry.",
  }),
  read(VR_MONEY, MID_2027, false, {
    key: "tip-guide-per-day",
    label: "Tip for a professional guide or driver, per day, as a rough guide",
    value: 10,
    unit: "USD",
    audience: "all",
    quote: "As a rough guide, tip professional guides and drivers US $10 per day, trekking porters US $2.",
    note: "Tipping is discretionary.",
  }),
  read(VR_MONEY, MID_2027, false, {
    key: "tip-porter",
    label: "Tip for a trekking porter, as a rough guide",
    value: 2,
    unit: "USD",
    audience: "all",
    quote: "As a rough guide, tip professional guides and drivers US $10 per day, trekking porters US $2.",
    note: "Tipping is discretionary.",
  }),
  read(VR_MONEY, MID_2027, false, {
    key: "rwanda-cash",
    label: "Paying for local services in Rwanda",
    value: "In cash, in Rwandan francs",
    unit: "rule",
    audience: "all",
    quote: "Expect to pay for local services in cash, in Rwandan francs.",
  }),
  read(VR_MONEY, MID_2027, false, {
    key: "rwanda-cards",
    label: "Cards in Rwanda",
    value: "Visa is more widely accepted than Mastercard",
    unit: "rule",
    audience: "all",
    quote: "A growing number of places accept credit and debit cards, with Visa being more widely accepted than Mastercard. It’s best to check when making a booking.",
  }),
  read(VR_MONEY, MID_2027, false, {
    key: "rwanda-forex",
    label: "Changing money in Rwanda",
    value: "Banks and forex bureaux, closed on Sundays and public holidays",
    unit: "rule",
    audience: "all",
    quote: "Cash can be exchanged at banks and private forex bureaux (bureau de change). Both are closed on Sundays and public holidays.",
  }),
  read(VR_HEALTH, MID_2027, false, {
    key: "rwanda-tap-water",
    label: "Tap water in Rwanda",
    value: "It is advisable not to drink tap water",
    unit: "rule",
    audience: "all",
    quote: "It is advisable not to drink tap water. Bottled mineral water can be bought in all towns – make sure the seal is intact.",
  }),
  read(VR_HEALTH, MID_2027, false, {
    key: "rwanda-malaria",
    label: "Malaria in Rwanda",
    value: "Present; prophylactic drugs are recommended",
    unit: "rule",
    audience: "all",
    quote:
      "Much of Rwanda lies at too high an elevation for malaria to be a major concern, but the disease is present and prophylactic drugs are recommended.",
  }),
  read(VR_CONNECTIVITY, MID_2027, false, {
    key: "rwanda-sim-cards",
    label: "SIM cards in Rwanda",
    value: "Readily available; MTN is the main provider, followed by Airtel",
    unit: "rule",
    audience: "all",
    quote: "Local SIM cards are readily available everywhere, even in remote towns. The main provider is MTN (coverage map), followed by Airtel.",
  }),
  read(VR_GETTING_AROUND, MID_2027, false, {
    key: "rwanda-taxis",
    label: "Taxis in Rwanda",
    value: "Taxis operate in the larger towns",
    unit: "rule",
    audience: "all",
    quote: "Taxis operate in the larger towns. Travel insurance may not cover motorbike taxis, which are also common.",
  }),
  read(VR_GETTING_AROUND, MID_2027, false, {
    key: "rwanda-roads",
    label: "Getting around Rwanda",
    value: "By car, on a well-surfaced road network between the major towns",
    unit: "rule",
    audience: "all",
    quote: "Rwanda has a well-surfaced road network linking the major towns, and the most convenient way to travel the country is by car.",
  }),
  read(VR_GETTING_AROUND, MID_2027, false, {
    key: "kigali-buses",
    label: "Buses in Kigali",
    value: "A smart card called Tap&Go",
    unit: "rule",
    audience: "all",
    quote: "In Kigali, buses operate a smart card system called Tap&Go.",
  }),

  /* ---- Lake Kivu and the north-west (Visit Rwanda) ---- */
  read(VR_KIVU, MID_2027, false, {
    key: "lake-kivu-area",
    label: "Lake Kivu, surface area",
    value: "2,700 km²",
    unit: "area",
    audience: "all",
    quote:
      "Part of Africa’s Great Rift Valley, Lake Kivu in the west of Rwanda is surrounded by magnificent mountains and has deep emerald green waters covering a surface area of 2,700 km2. It is Rwanda’s largest lake and the sixth largest in Africa.",
  }),
  read(VR_KIVU, MID_2027, false, {
    key: "congo-nile-trail-length",
    label: "Congo Nile Trail, length",
    value: 227,
    unit: "km",
    audience: "all",
    quote: "From Rubavu in the north, the Congo Nile Trail extends 227 kilometres of breathtaking landscapes all the way to Rusizi in the south of Lake Kivu.",
  }),
  read(VR_ITINERARIES, MID_2027, false, {
    key: "congo-nile-trail-duration",
    label: "Congo Nile Trail, time needed",
    value: "about five days by bicycle and ten days on foot",
    unit: "duration",
    audience: "all",
    quote: "Starting in Rubavu and ending in Rusizi, the journey takes about five days by bicycle and ten days on foot, although it is possible to do single stages.",
  }),
  read(VR_KIVU, MID_2027, false, {
    key: "lake-kivu-karongi",
    label: "Karongi, on Lake Kivu",
    value: "Half way along the lake",
    unit: "place",
    audience: "all",
    quote: "Karongi, half way along the lake, is a popular beach resort with hillsides covered in pines and eucalyptus serve as a backdrop to the sparkling lake.",
  }),
  read(VR_KIVU, MID_2027, false, {
    key: "lake-kivu-activities",
    label: "Lake Kivu, things to do",
    value: "Kayaking, and mountain biking or hiking the Congo Nile Trail",
    unit: "activities",
    audience: "all",
    quote:
      "For adventurous travellers, an exciting way to explore Rwanda is a kayaking tour on Lake Kivu, or mountain biking or hiking one of the 6 off-the-beaten path stages of the spectacular Congo Nile Trail.",
  }),
  read(VR_RUBAVU, MID_2027, false, {
    key: "rubavu-volcanoes-drive",
    label: "Drive from Rubavu to Volcanoes National Park",
    value: "an hour",
    unit: "duration",
    audience: "all",
    quote:
      "A waterfront town on the shores of Lake Kivu, Rubavu is an hour away from the Volcanoes National Park, and makes a good stopover on the way to or from Nyungwe, or somewhere to relax after gorilla tracking.",
  }),
  read(VR_MUSANZE, MID_2027, false, {
    key: "musanze-kinigi-distance",
    label: "Distance from Musanze to the Kinigi park headquarters",
    value: 13,
    unit: "km",
    audience: "all",
    quote: "Set at an altitude of 1,850m, the city is a convenient base for gorilla tracking, with the Kinigi headquarters 13km away.",
  }),

  /* ---- Travel advice from three governments: quoted, dated, never summarised as our own view ---- */
  read(UK_ADVICE, YEAR_END, true, {
    key: "advice-uk-rusizi",
    label: "United Kingdom: area it advises against",
    value: "Advises against all but essential travel to parts of Rusizi District",
    unit: "advice",
    audience: "all",
    quote:
      "FCDO advises against all but essential travel to the parts of Rusizi District which are within 10km of the border with the Democratic Republic of Congo (DRC), including the Rwandan islands in Lake Kivu and Kamembe Airport.",
    note: "The UK government last updated this advice on 4 September 2026.",
  }),
  read(UK_SAFETY, YEAR_END, true, {
    key: "advice-uk-crime",
    label: "United Kingdom: crime",
    value: "Crime levels are relatively low, with cases of burglary, theft, bag-snatching and mugging in Kigali",
    unit: "advice",
    audience: "all",
    quote: "Crime levels are relatively low in Rwanda, but there are cases of burglary, theft, bag-snatching and mugging (violent theft) in Kigali.",
    note: "The UK government last updated this advice on 4 September 2026.",
  }),
  read(US_ADVISORY, YEAR_END, true, {
    key: "advice-us-level",
    label: "United States: advisory level",
    value: "Level 2: Exercise Increased Caution",
    unit: "advice",
    audience: "all",
    quote: "Rwanda - Level 2: Exercise Increased Caution. Exercise increased caution in Rwanda due to crime and unrest. Some areas have increased risk.",
    note: "The US Department of State dates this advisory 11 May 2026.",
  }),
  read(US_ADVISORY, YEAR_END, true, {
    key: "advice-us-border",
    label: "United States: area it advises against",
    value: "Do not travel within 10 kilometers of the border with the DR Congo",
    unit: "advice",
    audience: "all",
    quote:
      "Do not travel to within 10 kilometers of Rwanda’s border with the Democratic Republic of the Congo for any reason due to unrest. Volcanoes National Park is not included in this area of increased risk.",
    note: "The US Department of State dates this advisory 11 May 2026. The second sentence follows three paragraphs later on its page.",
  }),
  read(AU_ADVICE, YEAR_END, true, {
    key: "advice-au-overall",
    label: "Australia: overall advice level",
    value: "Exercise normal safety precautions",
    unit: "advice",
    audience: "all",
    quote: "Exercise normal safety precautions in Rwanda overall.",
    note: "The Australian government last updated this advice on 5 December 2026.",
  }),
  read(AU_ADVICE, YEAR_END, true, {
    key: "advice-au-rubavu",
    label: "Australia: area it advises against",
    value: "Do not travel to the Rubavu district",
    unit: "advice",
    audience: "all",
    quote:
      "Do not travel to the Rubavu district, including the town of Gisenyi, due to the volatile security situation, which includes the risk of active conflict.",
    note: "The Australian government last updated this advice on 5 December 2026.",
  }),
  read(AU_ADVICE, YEAR_END, true, {
    key: "advice-au-parks",
    label: "Australia: Volcanoes National Park and Nyungwe",
    value: "Only visit these parks as part of an organised tour group",
    unit: "advice",
    audience: "all",
    quote:
      "There's a risk of rebel attack in the Volcanoes National Park (Parc National des Volcans) and Nyungwe Forest. Only visit these parks as part of an organised tour group.",
    note: "The Australian government last updated this advice on 5 December 2026.",
  }),
  read(UK_ENTRY, YEAR_END, true, {
    key: "entry-health-screening",
    label: "Health screening on arrival",
    value: "Health screening at Kigali International Airport",
    unit: "rule",
    audience: "all",
    quote:
      "In response to the current Ebola outbreak in DRC, the Government of Rwanda has introduced health-screening measures at Kigali International Airport and border restrictions with DRC. These measures may be subject to short notice change.",
    note: "The UK government last updated this advice on 4 September 2026.",
  }),
  read(UK_SAFETY, MID_2027, false, {
    key: "vape-ban",
    label: "Vapes and e-cigarettes",
    value: "Banned in Rwanda",
    unit: "rule",
    audience: "all",
    quote: "Vapes and e-cigarettes are banned in Rwanda. It is illegal to bring them into the country, including for personal use.",
  }),
  read(UK_SAFETY, MID_2027, false, {
    key: "umuganda",
    label: "Umuganda, the monthly morning of community work",
    value: "the last Saturday of each month, 7am to 11am",
    unit: "time",
    audience: "all",
    quote: "The last Saturday of each month is Umuganda, a national day of community service. Most normal services close from 7am to 11am.",
  }),
  read(UK_SAFETY, MID_2027, false, {
    key: "kigali-car-free",
    label: "Kigali's car-free mornings",
    value: "7am to 10am on the first and third Sunday of the month",
    unit: "time",
    audience: "all",
    quote: "Kigali also has a car-free morning from 7am to 10am on the first and third Sunday of the month to promote exercise and reduce car emissions.",
  }),
  read(EMBASSY_VISA, "2027-03-06", false, {
    key: "yellow-fever-certificate",
    label: "Yellow fever certificate",
    value: "Required for travellers from yellow fever countries",
    unit: "rule",
    audience: "all",
    quote:
      "Travellers coming to Rwanda from Yellow Fever endemic countries and countries with active Yellow fever transmission outbreak must present a valid Yellow Fever vaccination certificate upon arrival.",
  }),
  read(EMBASSY_VISA, "2027-03-06", false, {
    key: "visa-online-processing",
    label: "Online visa application, processing time",
    value: "seven working days",
    unit: "duration",
    audience: "all",
    quote: "Apply for a visa online prior to arrival at IREMBO’s ‘Visa Application’. Processing of the application will take seven (7) working days.",
  }),
  read(UK_ENTRY, "2027-03-06", false, {
    key: "visa-commonwealth-example",
    label: "Visa for British citizens, as the UK government describes it",
    value: "A free 30-day visa on arrival",
    unit: "rule",
    audience: "au-commonwealth-francophonie",
    quote: "You must have a visa to enter Rwanda as a visitor. As a citizen of a Commonwealth country, you can get a free 30-day visa on arrival.",
  }),
  read(VR_VISAS, "2027-03-06", false, {
    key: "visa-free-ninety-days",
    label: "Countries whose citizens get a free 90-day visa on arrival",
    value:
      "Angola, Benin, the Central African Republic, Chad, Côte d'Ivoire, Saint Christopher and Nevis, Ghana, Guinea, Indonesia, Haiti, Mauritius, the Philippines, Senegal, Seychelles, Sierra Leone, São Tomé and Príncipe, Singapore and Qatar",
    unit: "countries",
    audience: "all",
    quote:
      "Visitors from the following countries can be granted 90-day visas at no cost upon arrival in Rwanda: Angola, Benin, Central African Republic, Chad, Cote d’Ivoire, The Federation of Saint Christopher and Nevis, Ghana, Guinea, Indonesia, Haiti, Mauritius, Philippines, Senegal, Seychelles, Sierra Leone, Sao Tome and Principe, Singapore and the State of Qatar.",
  }),

  /* ---- Nyanza (read on 24 December 2026; the heritage academy's pages are in Kinyarwanda) ---- */
  {
    ...read(VR_KINGS_PALACE, MID_2027, false, {
      key: "nyanza-kings-palace",
      label: "The King's Palace, Nyanza",
      value: "A reconstruction of the traditional royal residence",
      unit: "place",
      audience: "all",
      quote: "A reconstruction of the traditional royal residence, the King's Palace is a beautifully-crafted thatched dwelling shaped like a beehive.",
    }),
    verifiedAt: "2026-12-24",
  },
  {
    ...read(RCHA_MUSEUMS, MID_2027, false, {
      key: "kigali-nyanza-distance",
      label: "Distance from Kigali to the King's Palace",
      value: 88,
      unit: "km",
      audience: "all",
      quote: "kuri kirometero 88 uvuye mu Murwa mukuru Kigali",
    }),
    verifiedAt: "2026-12-24",
  },
  {
    ...read(RCHA_VISIT, MID_2027, false, {
      key: "national-museums-hours",
      label: "National museums, opening hours",
      value: "9:00am to 5:00pm every day",
      unit: "time",
      audience: "all",
      quote: "Ingoro zose zifungura buri munsi kuva saa tatu za mu gitondo (9H00') kugeza saa kumi n'imwe z'umugoroba (17H00').",
      note: "They open at noon on the last Saturday of the month (Umuganda) and close on 7 April, 25 December and 1 January.",
    }),
    verifiedAt: "2026-12-24",
  },

  /* ---- Kigali (the memorial's and the city's own pages) ---- */
  read(KGM_VISIT, MID_2027, false, {
    key: "kgm-opening-hours",
    label: "Kigali Genocide Memorial, opening hours",
    value: "9:00am to 5:00pm every day, last entrance 4:00pm",
    unit: "time",
    audience: "all",
    quote: "Normally 9:00am – 5:00pm (last entrance 4:00 pm), 7 Days a week. Last Saturday each month, opening 1:00 pm to 5:00 pm due to Umuganda.",
  }),
  read(KGM_VISIT, MID_2027, false, {
    key: "kgm-umuganda-hours",
    label: "Kigali Genocide Memorial, hours on the last Saturday of the month",
    value: "1:00pm to 5:00pm",
    unit: "time",
    audience: "all",
    quote: "Normally 9:00am – 5:00pm (last entrance 4:00 pm), 7 Days a week. Last Saturday each month, opening 1:00 pm to 5:00 pm due to Umuganda.",
  }),
  read(KGM_VISIT, MID_2027, false, {
    key: "kgm-location",
    label: "Kigali Genocide Memorial, where it is",
    value: "Gisozi, ten minutes' drive from the centre of town",
    unit: "place",
    audience: "all",
    quote: "The Memorial is in Gisozi, ten minutes drive from the centre of town. The easiest way to get here is by car or taxi.",
  }),
  read(KIGALI_CITY, MID_2027, false, {
    key: "kgm-victims",
    label: "Kigali Genocide Memorial, victims laid to rest",
    value: "more than 250,000",
    unit: "people",
    audience: "all",
    quote: "The Kigali Genocide Memorial is the final resting place for more than 250,000 victims of the Genocide against the Tutsi",
  }),
  read(KIGALI_CITY, MID_2027, false, {
    key: "kigali-campaign-museum",
    label: "Campaign Against Genocide Museum",
    value: "In the Parliamentary building",
    unit: "place",
    audience: "all",
    quote: "Campaign Against Genocide Museum is a museum located in the Parliamentary building, in Kigali just 800 meters behind conventional center road point, and just 4.9km, 9 minutes’ drive from Kanombe Airport.",
  }),
  read(KIGALI_CITY, MID_2027, false, {
    key: "kigali-art-museum-distance",
    label: "Rwanda Art Museum, distance from Kigali International Airport",
    value: 4,
    unit: "km",
    audience: "all",
    quote: "The “Rwanda Art Museum” in Kanombe is located in 4 kilometers from Kigali International Airport.",
  }),
  read(KIGALI_CITY, MID_2027, false, {
    key: "kigali-art-museum",
    label: "Rwanda Art Museum",
    value: "Contemporary artworks by Rwandan and international artists",
    unit: "place",
    audience: "all",
    quote: "The new museum displays contemporary artworks produced by both Rwandan and international artists.",
  }),
  read(KIGALI_CITY, MID_2027, false, {
    key: "kigali-umusambi-village",
    label: "Umusambi Village",
    value: "A restored wetland and sanctuary for Grey Crowned Cranes",
    unit: "place",
    audience: "all",
    quote: "Umusambi Village is a beautifully restored wetland area, providing a sanctuary for over 50 endangered Grey Crowned Cranes saved from the illegal pet trade.",
  }),
  read(KIGALI_CITY, MID_2027, false, {
    key: "kigali-car-free-zone",
    label: "Imbuga City Walk, Kigali's car-free zone",
    value: "A centre for walking and cycling",
    unit: "place",
    audience: "all",
    quote: "Kigali Car-Free Zone is a popular center in Kigali that relies primarily on walking or cycling for transport",
  }),
];

/** Dated entries for /updates: what changed in Rwanda travel, and in our own records of it. */
export type FactChange = { date: string; title: string; body: string; keys?: string[]; href?: string };

export const FACT_CHANGES: FactChange[] = [
  {
    date: "2026-12-10",
    title: "Gorilla permit rates re-read at the Board's booking site",
    body: "The Rwanda Development Board's booking site lists US$1,500 for foreign visitors, US$500 for foreign residents and African citizens and US$200 for Rwandan and East African citizens, the lower rates not valid June to October 2026. It also gives the minimum age (15), the 7:00 am briefing at Kinigi and the refund rules. No 2027 tariff was there.",
    keys: ["gorilla-permit-standard", "gorilla-permit-promo-rwandan-eac", "gorilla-permit-promo-african", "gorilla-minimum-age"],
    href: "/guides/how-to-book-a-gorilla-permit-in-rwanda",
  },
  {
    date: "2026-12-10",
    title: "Rwanda visa fees re-read",
    body: "No change: US$50 single entry, US$70 multiple entry, free for 30 days for African Union, Commonwealth and Francophonie nationals and for up to six months for EAC nationals. Applying online on Irembo takes seven working days.",
    keys: ["visa-on-arrival-single", "visa-multiple-entry", "visa-waiver-au-commonwealth-francophonie", "visa-waiver-eac", "visa-online-processing"],
    href: "/guides/rwanda-visa-on-arrival",
  },
  {
    date: "2026-12-10",
    title: "Akagera National Park fees for 2026-2027 recorded",
    body: "Entry is RWF 15,000 for Rwandan and EAC citizens, US$50 for foreign residents and US$100 for international visitors, for a day or a night. The second and third nights are half price.",
    keys: ["akagera-entry-citizen", "akagera-entry-foreign-resident", "akagera-entry-international"],
    href: "/guides/akagera-national-park-entrance-fees",
  },
  {
    date: "2026-12-10",
    title: "Nyungwe National Park prices recorded",
    body: "From the park's 2025-2026 scheme: the canopy walk is RWF 5,000 for Rwandan and EAC citizens and US$40 for international visitors; chimpanzee tracking is RWF 25,000 and US$150. Park entry is charged as well. The park had not published a 2027 list when we checked.",
    keys: ["nyungwe-canopy-citizen", "nyungwe-canopy-international", "nyungwe-chimp-citizen", "nyungwe-chimp-international"],
    href: "/guides/nyungwe-canopy-walk-and-chimpanzee-trekking-prices",
  },
  {
    date: "2026-12-10",
    title: "Government travel advice for Rwanda recorded",
    body: "The advice of the United Kingdom (updated 4 September 2026), the United States (11 May 2026) and Australia (5 December 2026) is quoted, with links, in our safety guide. The three differ on the areas near the border with the DR Congo.",
    keys: ["advice-uk-rusizi", "advice-us-level", "advice-au-overall"],
    href: "/guides/is-rwanda-safe-to-visit",
  },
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

/** "US$1,500", "RWF 5,000,000", "Free", "US$685 million", "30%", "15 years", "2028". A text value reads as written. */
export function factValue(item: Fact) {
  if (typeof item.value === "string") return item.value;
  if (item.unit === "USD") return item.value === 0 ? "Free" : `US$${usd.format(item.value)}`;
  if (item.unit === "RWF") return `RWF ${rwfNumber.format(item.value)}`;
  if (item.unit === "million USD") return `US$${usd.format(item.value)} million`;
  if (item.unit === "million visitors") return `${usd.format(item.value)} million`;
  if (item.unit === "%") return `${usd.format(item.value)}%`;
  return `${usd.format(item.value)} ${item.unit}`;
}

export const factDate = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
