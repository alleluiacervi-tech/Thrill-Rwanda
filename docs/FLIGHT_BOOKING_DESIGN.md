# Online flight booking: design pass (2026-11-30)

The owner sent screenshots of a large online travel agency (search box,
results, trip details panel, fare types, traveller details) and asked for
ours to match it in structure and beat it in polish, without copying it.

## What we take from the reference, and what we do differently

| Reference does | We do |
| --- | --- |
| Compact search summary at the top of results, expands to edit | Same: one line with route, dates and travellers, opening the full form in place |
| Filters in a left column: stops, price range, airlines, times | Same on desktop; a "Filters" sheet on phones. Each option shows its lowest price |
| Cards: one row per direction, stop dots, logo per row, price column with bag icons | Same structure, our type and colours; price is the total for everyone, in francs |
| "View trip" opens a side panel with a timeline of each flight | Same, with layovers, overnight and airport-change warnings, aircraft and codeshares |
| Fare types on their own step | Fare types (Saver, Classic, Flex) inside the trip panel, so choosing one is one click, not a page |
| Steps at the top of checkout, order summary on the right | Same: Flight, Travellers, Payment, E-ticket; a summary that stays in view with bags and the total |
| "Only 3 seats at this price" | Not shown: FX-Port does not send seat counts for these airlines, and we do not invent urgency. The real sale deadline is shown instead |
| Seat selection step | Not offered: FX-Port has no seat map for these fares. The desk handles seats |

## Phases

- [x] **1. Results page**: compact search bar, filter column and phone sheet, new cards, trip panel with timeline and fare types
- [x] **2. Fare and traveller page**: steps, two columns with a summary that stays in view, included baggage, cleaner traveller forms
- [x] **3. Review**: desktop and phone screenshots of every state, tests, then commit and deploy

## Notes for later

- Live FX-Port fares carry each airline's symbol; other carriers on a trip use the same symbol set by code, with the code shown if it fails to load.
- The local preview (`/flights/book?...&fares=sample`, then any sample fare) skips sign-in so the traveller form can be reviewed; production still requires an account.
- Not built: a separate "choose your fare" page (fare types live in the trip panel), seat selection, and seats-left warnings, for the reasons in the table above.

## Phase 4: payment page (done)

- [x] `/pay/[token]` shows flight invoices as step 3 of the same flow: steps, route heading, price countdown, travellers to check against passports, payment method tiles, and the same trip summary with invoice and receipt links.
- [x] The trip is read back from the saved booking (`src/lib/flight-stored-trip.ts`). Journey times are left out there because no time zones were saved; connection times are exact.
- [x] Other invoices (tours, desk quotes) keep the existing payment screen.
