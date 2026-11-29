import type { Cabin } from "@/lib/flight-shop-rules";
import type { FareCard } from "@/lib/flight-provider";

/**
 * Bag weights FX-Port does not send. Each rule was read from the airline's own
 * baggage page (url, checked on the date given); add an airline only the same
 * way. Without a rule the page shows the number of bags and says the airline
 * sets the weight.
 */
type Rule = { checkedKg: Partial<Record<Cabin, number>>; cabinBag: Partial<Record<Cabin, string>>; url: string; checked: string };

export const AIRLINE_BAGGAGE: Record<string, Rule> = {
  WB: {
    checkedKg: { ECONOMY: 23, BUSINESS: 23 },
    cabinBag: {
      ECONOMY: "1 carry-on bag and 1 personal item, 10 kg together (7 kg on Johannesburg flights)",
      BUSINESS: "1 carry-on bag and 1 personal item, 10 kg together (7 kg on Johannesburg flights)",
    },
    url: "https://www.rwandair.com/rw-en/information/prepare-to-fly/baggage",
    checked: "2026-11-29",
  },
  MS: {
    checkedKg: { ECONOMY: 23, BUSINESS: 32 },
    cabinBag: { ECONOMY: "1 bag up to 8 kg, 55 × 40 × 23 cm", BUSINESS: "2 bags up to 8 kg each, 55 × 40 × 23 cm" },
    url: "https://www.egyptair.com/en/fly/baggage/Pages/baggage-allowance.aspx",
    checked: "2026-11-29",
  },
};

type BagFare = Pick<FareCard, "airline" | "slices" | "bags" | "issuedBy">;

/** The rule that applies: only when one airline sells, flies and tickets every flight in one cabin. */
function ruleFor(fare: BagFare): { rule: Rule; cabin: Cabin } | null {
  const segments = fare.slices.flatMap(l => l.segments);
  const cabins = [...new Set(segments.map(s => s.cabin))];
  const rule = AIRLINE_BAGGAGE[fare.airline.code];
  if (!rule || fare.issuedBy || cabins.length !== 1 || !cabins[0]) return null;
  if (segments.some(s => !s.flight.startsWith(fare.airline.code) || s.operating)) return null;
  return rule.checkedKg[cabins[0]] ? { rule, cabin: cabins[0] } : null;
}

export type BagFacts = {
  /** Short, for a fare option: "2 × 23 kg", "2 checked bags", "No checked bag". */
  short: string | null;
  /** For the fare page. */
  checked: string;
  cabin: string;
  /** Where the weights come from, when we state them. */
  source?: string;
};

export function bagFacts(fare: BagFare): BagFacts | null {
  const n = fare.bags?.checked;
  const found = ruleFor(fare);
  const kg = found?.rule.checkedKg[found.cabin];
  const cabinCount = fare.bags?.cabin;
  const cabin = found?.rule.cabinBag[found.cabin]
    ?? (cabinCount === 0 ? "No cabin bag, a small personal item only" : cabinCount ? `${cabinCount} cabin ${cabinCount === 1 ? "bag" : "bags"}` : "As the airline allows");
  if (n === undefined || n === null) return fare.bags ? { short: null, checked: "Ask the desk", cabin } : null;
  if (n === 0) return { short: "No checked bag", checked: "No checked bag included", cabin, source: found?.rule.url };
  return {
    short: kg ? `${n} × ${kg} kg` : `${n} checked ${n === 1 ? "bag" : "bags"}`,
    checked: kg ? `${n} ${n === 1 ? "bag" : "bags"} up to ${kg} kg each` : `${n} ${n === 1 ? "bag" : "bags"} per traveller`,
    cabin,
    source: kg ? found!.rule.url : undefined,
  };
}

/** "31 in legroom · Wi-Fi · Power" for a fare option. */
export function onboardShort(onboard: FareCard["onboard"]) {
  if (!onboard) return [];
  return [
    onboard.legroom ? `${onboard.legroom} in legroom` : "",
    onboard.wifi === "free" ? "Free Wi-Fi" : onboard.wifi === "paid" ? "Wi-Fi (paid)" : "",
    onboard.power ? "Power" : "",
  ].filter(Boolean);
}
