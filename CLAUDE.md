@AGENTS.md

## Usability and discoverability audit (Manus, 13 Dec 2026): our decisions

Manus audited the live site from screenshots. Its direction is mostly right, but some findings were already out of date. Treat the PDF as input, not as a spec. This section is the agreed plan.

### Rules that override the audit

- Trips first, air tickets second, everything else smaller. Do not add a third equal homepage door ("Private and group trips"); Groups & Schools stays in the nav and under "also arranged".
- Follow the Manus V3 roadmap (14 Dec 2026): quote-led and honest. Wording follows each service's mode in Admin → Launch (`src/lib/offer.ts`): "Request only" reads "Plan a trip" / "Get a flight quote", and only a service switched to DIRECT reads "Book a trip" / "Find flights". The owner wants the site correct as it is now, with no launch date and no dependence on payment-gateway status; do not tie wording or work to either. Never show "Book", live availability or unconfirmed fares as a promise on a service that is Request only. Flights cannot be Direct in Admin → Launch; they count as bought online while the live flight shop is open to the public (Admin → Flight fares, `flightsSoldOnline`), and `offer(publications, { flightsOnline })` then reads "Find flights" everywhere (owner decision, 21 Dec 2026).
- Keep "A request, not a booking", "Nothing is reserved or charged by sending this", and the privacy consent on every form.
- No fake hotel inventory, prices, reviews or trust claims. Claims need evidence (licence, team, photos) from the owner.
- Reviews stay tied to completed bookings. If Google or Tripadvisor reviews are added later, label them with their source and keep them out of the platform score.
- Hero wording stays minimal.

### Where the audit was wrong or stale

- Hotels and Reviews are NOT in the primary nav (`primaryNav` in `src/lib/site.ts`). Hotels is in the footer, a small homepage link, the search-panel "Stays" tab and the experiences panel. Reviews is in the footer and a homepage star link shown at 5+ reviews.
- Empty `/hotels` and `/reviews` are already noindex and out of the sitemap (`src/lib/search-visibility.ts`).
- The homepage already leads with trips then flights and demotes transfers, stays and events.
- Budget is already optional, add-ons only show for journeys that offer them, dates are optional.
- Search Console was DNS-verified on 24 Nov and typed sitemaps exist; what remains is submitting the sitemap and monitoring. The placeholder verification token is already ignored.
- Marketplace advice is weak: most trips are arranged through suppliers ("Operated by {provider}"), GetYourGuide excludes resellers and DMCs, and the Viator fee and SafariBookings claims are from one unverified snapshot.

### Work, in order (status at 14 Dec 2026; merged in PR #81 unless noted)

1. **Empty states (P0): done.** `/hotels` is an accommodation-help page while no stays are listed; links to it become `/enquire?service=STAY` (`src/lib/stays.ts`, `src/lib/public-listings.ts`). `/reviews` explains how reviews are collected and its footer link waits for the first published review.
2. **WhatsApp overlap (P1): done.** Hidden on phones on `/enquire`, `/checkout`, `/pay`, `/flights/book`, and while a form field has focus.
3. **Two-step trip form (P1): done.** `service-enquiry-form.tsx`: trip first, then "Your details", one form, one submit. A trip or stay with a destination no longer needs a message. Extras and budget are folded away. `quote_start` is tracked. Staff capture (`manual`) stays one page.
4. **Tour pages (P1): partly done.** "Before you ask/book" block: what happens next, permits, cancellation link. Still needs owner data: fitness/accessibility notes and schedule per trip.
5. **Who does what (P1): done on /about** in cautious wording (a named operator runs each trip, the airline flies you, suppliers confirm their part). Owner: edit it if Thrill Rwanda runs any service directly.
6. **Accessibility and speed (P2): done as a first pass.** axe on nine pages found only the WhatsApp button outside a landmark (fixed). Lighthouse mobile, local production build: home performance 55 to 83 after the hero film now starts 1.5 s after page load; accessibility 100. Open: `/experiences` scroll story and `/groups` numerals dim text below contrast by design (needs a human call); some route-map and fare-row `aria-label`s do not repeat their visible text.
7. **Landing-page gap check: not done.** Compare existing pages with the audit's list (Akagera safari from Kigali, Kigali city tours, and so on) and add only the missing ones.
8. **Manus V3 (14 Dec 2026), honest wording by mode: done on branch `quote-led-launch`.** With a service Request only, pages no longer say "Book": page titles (`/flights`, `/experiences`, `/how-it-works`), the park trip links, Tembera steps and edition guarantee line, the flights assurances, and the homepage flight door ("quoted in Kigali", not "ticketed in Kigali") follow `offer()`/the mode. `quote_start` is tracked on the flight request form too. Already built and matching V3: lead statuses, staff roles, versioned quotes with supplier cost and fee separate, supplier register and confirmation references, reconciliation, duplicate-submission and per-contact limits, encrypted nightly backups.
   Judgment calls left to the owner: the fare band and route pages show guide prices ("the desk confirms yours in writing"); V3 says not to show unconfirmed fares. Trip prices are still market-based starting points until checked with suppliers.

### Owner-only (not code)

- Google Business Profile: check for an existing profile first; use service-area setup if the desk is not walk-in.
- Submit the sitemap in Search Console and record a baseline of clicks and enquiries before setting targets.
- Fill licence and ticketing in Admin → Settings; supply a street address (or confirm none), team bios and real photos.
- Request honest reviews after each completed trip (review requests are already built).
- Postpone marketplaces (GetYourGuide, Viator, SafariBookings, TourRadar) until there are real reviews and it is clear which trips are operated directly; check current fees and eligibility then.

### Not planned

Hotel listings without partner agreements, a third homepage door, paid or invented reviews, promising a Google ranking.

## Tembera, blog, newsletter and dashboard (31 Dec 2026)

- Tembera i Wacu is our own signature product. It is not in the menu bar: it leads Tours & Experiences and has its own band in the Tours menu. Do not add it back to the bar.
- Blog (`src/lib/blog*.ts`, `/blog`, Admin → Blog) appears in the menu, footer, homepage and sitemap only while a post is published.
- Newsletter (`src/lib/newsletter.ts`, Admin → Newsletter) is double opt-in and sends through the `newsletter` cron. `npx tsx scripts/check-newsletter.ts` walks it through a local database without sending.
- The desk is used by people new to this kind of software. Use everyday words (`src/lib/enquiry-words.ts`), show what to do next, fold what is rarely needed, and keep menu names and page titles the same.
- Remaining: long forms (trip, partner, quote, finance) still use some trade words; Tembera dates and prices need the owner.
