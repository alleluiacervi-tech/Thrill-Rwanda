import type { FlightFare } from "@/lib/flight-provider";
import type { ShopSearch } from "@/lib/flight-shop-rules";

/**
 * Invented fares for reviewing the results page's design on a local machine
 * (/flights/book?…&fares=sample). The page refuses this in production.
 */
export function sampleResults(search: ShopSearch): FlightFare[] {
  const day = search.depart;
  const next = (time: string, plus = 0) => `${plus ? new Date(Date.parse(`${day}T12:00:00Z`) + plus * 86_400_000).toISOString().slice(0, 10) : day}T${time}:00`;
  const back = (time: string, plus = 0) => `${plus ? new Date(Date.parse(`${search.return}T12:00:00Z`) + plus * 86_400_000).toISOString().slice(0, 10) : search.return}T${time}:00`;
  const ZONES: Record<string, string> = { KGL: "Africa/Kigali", NBO: "Africa/Nairobi", ADD: "Africa/Addis_Ababa", EBB: "Africa/Kampala", DXB: "Asia/Dubai", DOH: "Asia/Qatar" };
  const zones = (from: string, to: string) => ({ fromZone: ZONES[from], toZone: ZONES[to] });
  const fare = (id: string, airline: [string, string], total: number, legs: [string, string, string, string, string, number?][], extra: Partial<FlightFare> = {}): FlightFare => ({
    id: `sample-${id}`,
    airline: { name: airline[0], code: airline[1], logo: null },
    totalMinor: total,
    currency: "RWF",
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    fareBrand: "Economy Classic",
    baggage: "Checked baggage: 2 pieces. Cabin baggage: 1 piece.",
    checkedBag: true,
    bags: { checked: 2, cabin: 1 },
    onboard: { legroom: 31, power: true, wifi: "paid" },
    refundable: false,
    changeRule: "Allowed before departure.",
    refundRule: "Not refundable.",
    slices: [{
      from: search.from, to: search.to,
      duration: legs.length === 1 ? "1h 40m" : "7h 05m",
      minutes: legs.length === 1 ? 100 : 425,
      stops: legs.length - 1,
      segments: legs.map(([flight, from, to, dep, arr, plus]) => ({ flight, from, to, departLocal: next(dep), arriveLocal: next(arr, plus), ...zones(from, to), cabin: "ECONOMY" as const, aircraft: legs.length === 1 ? "Boeing 737-800" : "Airbus A350-900", ...(from !== search.from ? { connectionMinutes: 95 } : {}) })),
    }, ...(search.return ? [{
      // The way back: the same airlines in reverse, on the return date.
      from: search.to, to: search.from,
      duration: legs.length === 1 ? "1h 35m" : "6h 50m",
      minutes: legs.length === 1 ? 95 : 410,
      stops: legs.length - 1,
      segments: [...legs].reverse().map(([flight, from, to, , , plus], i) => ({
        flight: flight.replace(/\d$/, d => String((Number(d) + 1) % 10)), from: to, to: from,
        departLocal: back(i ? "13:20" : legs.length === 1 ? "15:10" : "09:15"), arriveLocal: back(i ? "16:05" : legs.length === 1 ? "16:45" : "11:45", plus),
        ...zones(to, from), cabin: "ECONOMY" as const, aircraft: legs.length === 1 ? "Boeing 737-800" : "Boeing 787-8", ...(i ? { connectionMinutes: 95 } : {}),
      })),
    }] : [])],
    ...extra,
  });
  return [
    fare("1", ["RwandAir", "WB"], 578_300, [["WB0464", search.from, search.to, "01:00", "02:40"]], { fareBrand: "Economy Saver", refundable: true, bags: { checked: 1, cabin: 1 }, onboard: { legroom: 30, power: true } }),
    fare("2", ["RwandAir", "WB"], 578_300, [["WB0402", search.from, search.to, "17:30", "19:10"]], { fareBrand: "Economy Saver", refundable: true }),
    fare("3", ["Ethiopian Airlines", "ET"], 642_500, [["ET0820", search.from, "ADD", "01:50", "04:30"], ["ET0318", "ADD", search.to, "06:05", "08:55"]]),
    fare("4", ["Uganda Airlines", "UR"], 670_800, [["UR0381", search.from, "EBB", "04:45", "05:50"], ["UR0200", "EBB", search.to, "07:25", "09:15"]], { checkedBag: false, bags: { checked: 0, cabin: 1 }, baggage: "Checked baggage: none. Cabin baggage: 1 piece.", issuedBy: { code: "HR", name: "Hahn Air" } }),
    fare("5", ["Kenya Airways", "KQ"], 731_900, [["KQ0475", search.from, search.to, "19:40", "21:20"]], { onboard: { legroom: 32, wifi: "free", power: true, entertainment: true } }),
    fare("6", ["Ethiopian Airlines", "ET"], 733_500, [["ET0816", search.from, "ADD", "10:30", "13:10"], ["ET0308", "ADD", search.to, "23:00", "01:40", 1]]),
    fare("7", ["RwandAir", "WB"], 861_900, [["WB0464", search.from, search.to, "01:00", "02:40"]], { fareBrand: "Economy Flex", refundable: true }),
  ];
}
