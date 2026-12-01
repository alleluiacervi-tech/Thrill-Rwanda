# Flight date changes

A traveller with an issued ticket asks to fly on another date, most often to stay longer and come home later. This is the airline's **exchange** (or reissue): the ticket is not refunded and rebought, it is swapped for one on the new flight, for the airline's change fee plus any fare difference.

FX-Port has no API for exchanges (checked 2026-12-01, [post-booking docs](https://fx-port.com/docs/flights/post-booking)). Its team quotes and processes them on request from its dashboard or by email. So the desk asks FX-Port, and the website carries the rest: the request, the priced answer, the traveller's approval, payment and the new itinerary.

## How it works

1. **The traveller asks.** On their trip page they pick the flight to move (usually the return), the new date, how flexible they are, a time of day and who is travelling. The page shows the fare's change rule and warns them to ask before the original flight leaves and to check that their visa or permitted stay covers the extra days. A flight within two days is marked urgent and the desk's phone number is shown.
2. **The desk asks the airline.** The case page writes the request for FX-Port (order, PNR, travellers, ticket numbers, current flight, new date) to copy into FX-Port's support form or an email, and records when it was sent.
3. **The desk sends the price.** Airline change fee and fare difference as FX-Port quoted them (dollars are converted at the day's rate and buffer from Admin → Flight fares), our service fee, the new flights and how long the price holds.
4. **The traveller approves and pays.** Approving creates a separate payment case (`FLIGHT_CHANGE` enquiry) with its own quotation, acceptance, invoice and payment link, so the original booking's money is never mixed with the change. The traveller pays by mobile money or card on the usual payment page. A change that costs nothing is approved without payment.
5. **Payment verified.** The two-minute online-ticketing job moves the request to approved and tells the desk to have FX-Port reissue.
6. **The desk completes it.** It records FX-Port's confirmation, the new ticket numbers (or that the airline kept the old ones), and the final flights. The trip's flights are replaced, old ticket numbers stay in each traveller's history, and the new itinerary is emailed.

The desk can decline at any point with a reason (for example a fare that allows no changes). If the traveller has already paid, Finance is told to refund. The traveller can withdraw until they pay. An expired price can be requoted.

## Rules

- Only an issued ticket, and only a flight that has not yet left. A flight leaving today or tomorrow is urgent.
- The new date must be today or later and different from the current one. A return cannot go before the outbound lands. An outbound cannot go after the return leaves (both must change together; the traveller says so in the note).
- Tickets are normally valid for 12 months from the first flight. A later date is refused with advice to call the desk.
- One open date change per flight at a time.
- The new flights must start and end at the same airports as the flight being changed.
- Prices are in Rwandan francs. Dollar amounts need a current rate (not older than 72 hours).

## Phases

- [x] **Phase 1: rules and data.** Migration regenerated (the earlier file held CLI output instead of SQL). Pure rules in `src/lib/date-change-rules.ts`: splitting flights into journeys, date checks, ticket validity, pricing and conversion, the stage a request is at, the text for FX-Port. Unit tests.
- [x] **Phase 2: server operations.** `src/lib/date-changes.ts`: request, mark asked, quote, accept (payment case and link), withdraw, decline, sweep paid changes, complete. The generic request handler refuses date changes so payment cannot be skipped. `scripts/check-date-changes.ts` runs every path on a disposable database (it copies the local schema when the local PostgreSQL package lacks the pg_trgm install script).
- [x] **Phase 3: traveller screens.** Trip page: change-date form per flight, progress, the price with the new flights, approve and pay, withdraw, the outcome.
- [x] **Phase 4: desk screens.** Case page: summary and urgency, the FX-Port request text, the price form with a live total, completion with ticket numbers and final flights, decline. Staff can log a change taken by phone.
- [x] **Phase 5: notices and checks.** In-app and email notices both ways, the paid sweep inside the two-minute online-ticketing job, the integration check, and a browser review (2026-12-01) of the whole loop as a traveller and as the desk, on desktop and phone: request, supplier request, price in dollars, approval, payment page, paid sweep, completion with new tickets, updated trip. The payment page now also states what the money is for (the accepted quote's description), for every desk quote.

## Where things are

| Area | Location |
| --- | --- |
| Rules (pure) | `src/lib/date-change-rules.ts` |
| Operations | `src/lib/date-changes.ts` |
| Actions | `src/app/actions/date-changes.ts` |
| Traveller screens | `src/components/ticketing/date-change-client.tsx`, `/account/enquiries/<reference>/trip` |
| Desk screens | `src/components/ticketing/date-change-desk.tsx`, `date-change-desk-view.tsx`, `/staff/ticketing/<reference>` |
| Traveller card | `src/components/ticketing/date-change-view.tsx` |
| Paid sweep | `sweepPaidDateChanges`, run by `/api/cron/online-ticketing` |
| Check | `npx tsx scripts/check-date-changes.ts` |
| Schema | `FlightServiceRequest.details`, `.quote`, `.paymentEnquiryId` |

## Not done yet

- **No supplier API.** FX-Port quotes and reissues exchanges by hand today. When it opens self-serve exchanges for a supplier, the request text and the completion form are where an API call would replace the desk's copy and paste.
- **Local check environment.** The bundled local PostgreSQL lacks the pg_trgm install script, so a fresh database cannot run every migration. The date-change check copies the local database instead (stop the dev server first). `scripts/check-ticketing.ts` still fails for this reason.

## Open decisions for the owner

- **Service fee for a change.** The form suggests the online booking fee per traveller from Admin → Flight fares. Confirm the amount.
- **Refund of a paid change the airline then refuses.** Finance is told on the case; the refund itself is settled in Off-site finance as today.
