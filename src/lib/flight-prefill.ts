import type { FlightPrefill } from "@/components/booking/flight-enquiry-form";
import { airportCity } from "@/lib/flight-geography";
import type { ShopSearch } from "@/lib/flight-shop-rules";

const label = (code: string) => `${airportCity(code) ?? code} (${code})`;

/** A search to change, in the search form's own shape: the form starts from it. */
export function prefillFromSearch(search: ShopSearch): FlightPrefill {
  const multi = !!search.legs?.length;
  return {
    origin: label(search.from), destination: label(search.to), departureDate: search.depart, returnDate: search.return ?? "",
    adults: String(search.adults), children: String(search.children), infants: String(search.infants), cabin: search.cabin,
    tripType: multi ? "MULTI_CITY" : search.return ? "RETURN" : "ONE_WAY",
    nonstop: !!search.nonstop, flexible: !!search.flexible, childAges: search.childAges,
    legs: search.legs?.map((leg, i) => ({
      // A flight that starts where the last one landed follows it; the form keeps it linked.
      origin: leg.from === (i === 0 ? search.to : search.legs![i - 1].to) ? undefined : label(leg.from),
      destination: label(leg.to), departureDate: leg.depart,
    })),
  };
}
