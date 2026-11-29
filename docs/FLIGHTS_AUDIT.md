# Flights: audit and plan

Audit of /flights, /flights/book and the fare page, 29 November 2026, against
what travellers expect from the best booking sites. Live checks: FX-Port
returns 30 fares for Kigali–Nairobi and 18 for Kigali–Toronto, but none for
Ottawa, the search that produced the dead end below.

## Done (phase 1)

| Problem found | Fix |
|---|---|
| A route with no online fares (Kigali–Ottawa) ended in a dead end: "Change search". | The page searches the closest major airports itself and offers them with their lowest price and number of flights (Montréal, Toronto), then the same trip ±3 days, then the desk. Departure alternatives stay in the same country; destination ones prefer it. |
| "Change search" and "send the desk a request" lost everything the traveller had typed. | Both return to /flights with the route, dates, travellers and cabin filled in. |
| 11 raw form fields headed "Filter and sort fares" looked like an admin form. | Best / Cheapest / Fastest tabs, each with its own top price and time; one-tap filters for stops and airlines with the lowest price behind each; bag and refund toggles; the rest under "More filters"; "Clear filters". |
| Prices like RWF 578,219. | Totals round up to the next 100 francs (RWF 578,300) everywhere: board, results, fare page and checkout use one function. |
| "Total / All travellers" under every price. | One line above the list: "Prices are totals for 1 adult, taxes and fees included." Rows carry a Best choice / Cheapest / Fastest badge. |
| Board tabs "Cheap flights, Best deals, Trending, By region"; an empty "No deals flagged yet". | "Lowest fares, Price drops, Popular, Explore"; Price drops appears only when it has drops. |
| FX-Port searches were never cached: each reload searched the supplier again. | Cached 8 minutes like Duffel's, outside the visitor's search allowance for nearby-airport checks. |

Local review: `/flights/book?from=KGL&to=NBO&depart=2026-12-15&fares=sample`
(add `&empty=1` for the no-fares page). Development only.

## Done (phase 2)

| Item | What was built |
|---|---|
| Fare families on one card | Fares on the same flights at the same times share one card: "from" the lowest, with Saver, Classic, Flex side by side, each with its bag and refund terms and what it costs more. |
| Price strip | Seven days across the top of the results, the lowest total on each, the cheapest tagged. Loaded after the results (/api/flights/day-prices), three searches at a time, cached, all strips together held to 90 searches a minute: FX-Port allows 300 a minute per key. |
| Trust beside payment | On the fare page: price checked with the airline, pay in francs (UrubutoPay marks), airline e-ticket by email, the Kigali desk, and the desk's phone and WhatsApp. Only what the checkout really does; no licences are claimed, as none are recorded. |
| Fare page dates | "Book before 29/11/2026, 11:56:38" now reads "Sun 29 Nov, 11:57, Kigali time". |

Finding: FX-Port's flexible-date search serves only routes touching Algeria
("no_supplier_supports_flexible_search" for Rwanda). The "Flexible dates" box
therefore did nothing for online search; the price strip replaces it.

## Done (phase 3, from the FX-Port audit below)

| Item | What was built |
|---|---|
| Kilos for bags | FX-Port sends only bag counts. A reviewed table (src/lib/flight-baggage.ts) adds weights where the airline's own page was read: RwandAir (23 kg a bag, 10 kg cabin allowance) and EgyptAir (23 kg economy, 32 kg business, 8 kg cabin). It applies only when that airline sells, flies and tickets every flight. Otherwise the page shows the count and says the airline sets the weight. Ethiopian, Kenya Airways, Qatar, Emirates, Uganda, Turkish, KLM, Brussels, flydubai and BA blocked automated reading; add them by hand from their sites. |
| "0 pieces" | Now "No checked bag". |
| Fare families explained | Each fare option lists bags, refunds, legroom, Wi-Fi and power (from FX-Port's amenities). The single-fare card shows the same as icons. |
| Codeshares and aircraft | "WB5943 operated by Qatar Airways · Boeing 777 · Economy" on every card. |
| Ticket issuer | "Ticket issued by Hahn Air", on the card and fare page, with what it means. |
| Countdown | The fare page counts down the time left at this price (offers last about 30 minutes). When it runs out it says so and links to current fares. |
| Waiting screen | Route, dates and travellers in a boarding-pass style card, the three steps of the search, and placeholder cards. The fare page gets its own steps. |
| Children's ages | Asked in the travellers panel (2–11, optional), kept in the URL and sent to FX-Port as child_ages. |
| FX-Port account (staff) | /admin/fares/fxport: the wallet, each FX-Port booking matched to our file with cost, sale and margin, bookings with no file and files FX-Port doesn't list, and every top-up, debit and refund. |
| Refund quote (staff) | On an issued FX-Port ticket file: "Check the refund if cancelled now" asks the airline for today's refund (valid about an hour). Cancels nothing. |

Not done, and why:
- Seated infants, young adults and seniors: new traveller types reach the
  checkout, the ticketing files and the desk's Duffel path. Do this as its own
  step if the desk sees demand.
- Supplier-side filters (refundable, max price, excluded airlines): the page
  already filters instantly on the full result. Asking the supplier for less
  would only hide fares.
- Frequent-flyer numbers: FX-Port takes them only in the search, before the
  travellers are known, and the booking request has no field for them. The
  desk can add them to the airline booking.
- Destination photos from top-airports: they are KAYAK's images, with no
  licence for our use.

## Recommended next (phase 4, by impact)

1. **Search bar on the results page.** Change dates or travellers in place
   instead of going back to /flights.
2. ~~Waiting screen~~: done in phase 3.
3. **Licences.** If you hold an RDB tour-operator licence or IATA
   accreditation, add the numbers and they can show in the trust panel.
4. **Route pages for search engines.** "Flights from Kigali to Nairobi" pages
   with the fare history the daily check already stores.
5. **Price alerts.** "Email me if this drops", from the same daily check.
6. **Funnel analytics.** Search → select → travellers → pay, to see where
   people leave.
7. ~~FX-Port webhooks~~: dropped. The contract says "FX-Port sends no
   webhooks"; the worker keeps polling get_booking.
8. **Wording.** The home, How it works and legal pages say quotes separate the
    service fee. True for desk quotes, no longer for online flights.

## FX-Port capability audit (29 November 2026)

Sources: the full OpenAPI contract (fx-port.com/openapi.json, 45 endpoints),
the docs pages, and live calls from production for Kigali–Nairobi (30 offers),
Kigali–Dubai (70) and Kigali–London (52), plus one price_flight.

**Live facts for Rwanda routes**

- One supplier answers: Duffel (`duffel_1`). Amadeus Algeria serves only
  Algeria. Duffel has no hold and no void, so every sale is instant ticketing.
- Offers stop being sellable 15–60 minutes after the search
  (`lastTicketingDateTime`, about 30 minutes on these routes).
- Fares arrive already in RWF at FX-Port's own rate (1,478.23 RWF/USD on this
  check). Our market rate does not touch FX-Port fares.
- `bookableSeats` (seats left) is empty on Duffel. Terminals are mostly empty
  (4 of 101 segments).

### Baggage: what we know and what we don't

| Data | In FX-Port? | Shown today? |
|---|---|---|
| Number of checked bags per traveller per flight (0, 1, 2, 3) | Yes, every offer | Yes, as "N pieces" |
| Number of cabin bags | Yes (always 1 on these routes) | Yes |
| **Weight in kg** of included bags | **No.** Quantity only, in search and price | No |
| Cabin bag size | No | No |
| Extra bag prices (`additionalServices.baggage`, with `maxWeightKg`) | Contract yes; live answer empty (`[]`) on Duffel | Code ready, nothing comes |
| Buying an extra bag | No endpoint; book_flight takes no services | Desk |

To show kilos we must add them ourselves: a small reviewed table of baggage
rules for the airlines that fly from Kigali (RwandAir, Ethiopian, Kenya
Airways, Qatar, Emirates, Turkish, KLM, Brussels, Uganda Airlines, EgyptAir,
flydubai…). Each entry holds the kg per checked piece by cabin (the piece
concept is usually 23 kg in economy and 32 kg in business), the cabin bag
limit, and a link to the airline's baggage page. Show it as "2 × 23 kg checked,
1 cabin bag up to 7 kg", marked "airline's usual allowance; confirm on your
ticket". Every figure must be checked on the airline's own site before
publishing.

### In FX-Port, not used yet (by value)

1. **Amenities per fare family**: seat pitch ("30 INCH SEAT PITCH",
   "32 INCH SEAT PITCH - MORE"), power, Wi-Fi free or paid. These come on
   every offer (82 on Nairobi, 260 on London) but are not read. They are
   exactly what explains Saver vs Classic vs Flex on the fare-family card.
2. **Streaming search** (`?stream=true`, server-sent events): the first offers
   in about 2.5 s, the rest as suppliers answer. Powers the waiting screen
   (item 2 above) with real progress.
3. **Codeshare on the results card**: `operatingCarrier` differs from the
   seller (RwandAir WB5943 is flown by Qatar; British Airways operates some).
   The fare page says "Operated by"; the results card does not.
4. **Aircraft on the results card** ("Airbus A350-900", "Dash 8-400"):
   read, shown only on the fare page.
5. **Validating airline** (`validatingAirline`): some tickets are issued by
   Hahn Air (HR) for another airline. Say "Ticket issued by Hahn Air for
   Ethiopian" so the e-ticket doesn't surprise the traveller.
6. **Children's ages** (`child_ages`): without them FX-Port prices every child
   at age 11. Ask each child's age in the search form.
7. **More traveller types**: `seated_infants` (a baby with its own seat),
   `young_adults`, `seniors`. We offer adult, child and lap infant only.
8. **Search filters sent to the supplier**: `refundable`, `max_price`,
   `excluded_airlines`. (`checked_bags` is ignored by Duffel.) Today all
   filtering is in the page after the search.
9. **Frequent-flyer numbers** (`loyalty_program_accounts`): accepted in the
   search, matched to the traveller at booking. The traveller form has no field.
10. **Popular destinations** (`/flights/top-airports`): ranked airports with
    city photos (`destination_images`) for the board's Explore tab.
11. **Finance reconciliation**: `/history`, `/bookings/{id}` and
    `/balances/{id}/history` list every booking and wallet debit, for a staff
    report that matches our ledger to FX-Port's.
12. **Self-serve refund quote**: `cancel_quote` returns the exact refund of an
    issued Duffel order for one hour. The desk could show it on the trip
    request before confirming (confirm stays manual).
13. **Price parts**: `basePrice` and `taxesAndFees` per traveller. Not needed
    for travellers; useful in the staff view of a booking.

### Not available from FX-Port at all

Seat maps and seat choice, meals and special requests (wheelchair, special
meal), CO₂ estimates, full fare-rule text, refund/change fee amounts (only
"allowed: true/false"), holds on Rwanda routes, webhooks, and idempotency keys.
These stay with the desk or need another source.

### Bugs found

- A fare with no checked bag reads "Checked baggage: **0 pieces**" on the fare
  page (seen on Kigali–London). It should read "No checked bag".
- The offer lasts about 30 minutes, but the fare page shows a fixed "Book
  before" time. A live countdown, and a re-check when it runs out, would stop
  travellers from filling in passports for a fare that has gone.

### Other FX-Port products

The same key also reaches FX-Port's hotels and eSIMs. Thrill Rwanda does not
sell them (owner's decision, 29 November 2026), so they are out of scope.
