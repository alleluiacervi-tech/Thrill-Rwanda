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

## Recommended next (phase 3, by impact)

1. **Search bar on the results page.** Change dates or travellers in place
   instead of going back to /flights.
2. **Waiting screen.** A designed loading state ("Checking airlines…" with the
   route) for the 1–3 seconds a live search takes.
3. **Licences.** If you hold an RDB tour-operator licence or IATA
   accreditation, add the numbers and they can show in the trust panel.
4. **Route pages for search engines.** "Flights from Kigali to Nairobi" pages
   with the fare history the daily check already stores.
5. **Price alerts.** "Email me if this drops", from the same daily check.
6. **Funnel analytics.** Search → select → travellers → pay, to see where
   people leave.
7. **FX-Port webhooks.** The secret is on the server; a receiver needs FX-Port's
   webhook documentation (events, signature header).
8. **Wording.** The home, How it works and legal pages say quotes separate the
    service fee. True for desk quotes, no longer for online flights.
