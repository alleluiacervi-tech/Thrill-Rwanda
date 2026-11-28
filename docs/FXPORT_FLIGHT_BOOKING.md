# FX-Port flight booking

## Sandbox

Set `FXPORT_API_KEY` in the application server environment to a Read+Write sandbox key. The other FX-Port variables have safe defaults. Restart the app and open **Admin → Flight fares** to see the authenticated connection check. While signed in as staff, search on `/flights`. Sandbox inventory stays in the staff preview.

For a sandbox booking, an administrator can select a current fare for one adult and use the test controls on the fare page. They use fictional traveller data, create no payment invoice and send no booking email from Thrill Rwanda. Test instant issue, then check the booking status and the returned ticket count. For a hold, select a holdable offer on a route such as ALG–ORN. Test hold/payment and hold/cancellation on separate searches. Some sandbox suppliers return variable fares or time out. The audit log preserves the claim before a write. If the outcome is unknown, search the FX-Port dashboard for that attempt before starting a new test.

## Production

The connection check calls the authenticated balance endpoint and distinguishes missing configuration, key/environment mismatch, authentication failure and supplier availability. Setting a live key alone leaves public checkout disabled. Following commercial approval, successful testing and wallet funding, set `FXPORT_ENVIRONMENT=production` and `FLIGHT_BOOKING_ENABLED=true` and explicitly enable online booking in **Admin → Flight fares**. Configure the existing desk owner, current USD/RWF rate, approved live RWF payment route, email delivery and scheduler. The self-hosted scheduler already calls online ticketing every two minutes. Other hosting must schedule the protected `/api/cron/online-ticketing` endpoint at a comparable interval using `CRON_SECRET`.

The website checks current availability and fare conditions before checkout. A signed-in customer sees an RWF invoice, pays through the existing payment flow and can open the issued itinerary and supplier e-ticket from their account. Hosted card authentication/payment is governed by the payment provider and may open its hosted page. The flight supplier never collects from the customer. FX-Port debits the agency wallet after the worker verifies funding. Supplier settlement in USD or RWF is supported for self-serve checkout. Other supplier currencies route to the desk. FX-Port's published sandbox agency currency is DZD. Sandbox tests use the supplier test controls above and skip customer collection.

The website sets its own markup on the supplier B2B cost. The default is 5%. A fixed markup is in whole RWF per booking. FX-Port's booking commission override affects its own reports and documents, while its B2B wallet debit stays the same. The site uses the supplier's no-price PDF when available and its own invoice for the customer's total.

## Supplier capabilities and operational limits

- FX-Port uses Bearer authentication at `https://api.fx-port.com/api/v1`. The app detects the environment from the documented key prefix. An explicit selector must match the key. The app also checks the environment returned by the supplier.
- Search and re-price preserve the supplier-specific search ID and offer ID. A supplier can expire an offer before its published ticketing deadline. A price, itinerary or supported fare-condition change after customer payment stops issuance for desk review.
- Public checkout requests a reservation when the repriced fare supports holds. The worker checks the held price after customer payment, pays the hold from the agency balance and releases expired unpaid holds once pending collections are resolved. Other fares use instant issuance after verified funding. Administrator sandbox controls exercise both paths.
- The API lists some baggage extras and publishes a calendar for certain suppliers. Buying extra bags and selecting seats go through the desk. ACD document-review fares also go through the desk.
- The existing customer trip request form handles changes, cancellations and refunds. The adapter implements a supplier cancellation quote and confirmation for eligible issued Duffel orders sold through FX-Port. Those irreversible operations stay with the desk, as does the customer's refund. FX-Port documents exchanges, reissues, same-day voids and most supplier refunds as assisted operations.
- FX-Port publishes no booking webhooks or flight write idempotency key. The worker reads booking status and passenger ticket numbers. A database claim prevents another issuance attempt after an ambiguous write. Staff should reconcile the booking in the FX-Port dashboard using the customer enquiry reference passed as the supplier agent ID.
- FX-Port limits traffic per key and request group and may return HTTP 429 or 503. The application limits interactive search and airport lookups, and retries ticket polling on subsequent worker runs for transient failures.

## Official references

- [API overview and OpenAPI contract](https://fx-port.com/docs/api)
- [Environments and Postman collections](https://fx-port.com/docs/environments)
- [Sandbox and supplier test routes](https://fx-port.com/docs/sandbox)
- [Flight endpoints and booking lifecycle](https://fx-port.com/docs/flights)
- [Pricing, agency commission and extras](https://fx-port.com/docs/flights/pricing)
- [Post-booking operations](https://fx-port.com/docs/flights/post-booking)
- [Rate limits](https://fx-port.com/docs/rate-limits)
