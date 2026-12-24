import airports from "@/data/flight-airports.json";

const normalize = (text: string) => text.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const regions = new Intl.DisplayNames(["en"], { type: "region" });
const byCode = new Map<string, string>();
const byCity = new Map<string, string | null>();
const byCountryName = new Map<string, string>();
/**
 * The airport list names the town an airport stands in. Travellers name the
 * city they are flying to, so these are searched and shown by that instead.
 */
const CITY: Record<string, string> = {
  ATH: "Athens", BEG: "Belgrade", BGY: "Milan", BHX: "Birmingham", BRU: "Brussels", CGN: "Cologne",
  DPS: "Bali", DWC: "Dubai", EDI: "Edinburgh", ENU: "Enugu", EWR: "New York", FRA: "Frankfurt", IAD: "Washington",
  ISB: "Islamabad", KUL: "Kuala Lumpur", LLW: "Lilongwe", LTN: "London", LYS: "Lyon", MAN: "Manchester", MCT: "Muscat",
  MRS: "Marseille", MRU: "Mauritius", MXP: "Milan", NCE: "Nice", NRT: "Tokyo", OTP: "Bucharest",
  PTY: "Panama City", SAW: "Istanbul", STN: "London", TLS: "Toulouse", TPE: "Taipei", VCE: "Venice", ZAG: "Zagreb",
};
const entries = airports.map(([code, town, country]) => {
  // "Paris (Orly, Val-de-Marne)" is Paris; the code beside it says which airport.
  const city = CITY[code] ?? (town.replace(/\s*\([^)]*\)\s*$/, "") || town);
  const key = normalize(city);
  byCode.set(code, country);
  byCity.set(key, !byCity.has(key) || byCity.get(key) === country ? country : null);
  return { code, city, country, key };
});
for (const country of new Set(byCode.values()))
  byCountryName.set(normalize(regions.of(country) ?? country), country);

export function airportCountry(input: string) {
  const key = normalize(input);
  if (key === "addis") return "ET";
  const bracketed = key.match(/\(([a-z]{3})\)$/)?.[1];
  if (bracketed) return byCode.get(bracketed.toUpperCase());
  return byCity.get(key) ?? byCountryName.get(key) ?? (key.length === 3 ? byCode.get(key.toUpperCase()) : undefined);
}

export function airportSuggestions(input: string) {
  const term = normalize(input);
  if (term.length < 2 || term.endsWith(")")) return [];
  const matches = [];
  const exact = entries.find(entry => entry.code.toLowerCase() === term);
  if (exact) matches.push(exact);
  for (const entry of entries) {
    if (entry !== exact && (entry.key.startsWith(term) || entry.code.toLowerCase().startsWith(term)))
      matches.push(entry);
    if (matches.length === 10) break;
  }
  return matches;
}

export function airportCity(code: string) {
  return entries.find((entry) => entry.code === code.toUpperCase())?.city ?? null;
}

export function countryName(code: string) {
  return regions.of(code) ?? code;
}
