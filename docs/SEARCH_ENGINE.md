# Search & AI visibility engine

How thrillrwanda.com earns search and AI-answer visibility (master brief v2,
6 Dec 2026), what is built, and what only the team can finish.

The loop: **facts → entities → pages → quality gates → sitemaps → measurement → refresh.**

## Repo map

| Area | Where |
|---|---|
| Routing | Next.js 16 App Router, `src/app`. Redirects in `next.config.ts`; request headers in `src/proxy.ts`. |
| Data layer | Prisma 7 + Postgres (`prisma/schema.prisma`). Catalogue reads in `src/lib/catalogue.ts`. No CMS: typed seed files plus Admin. |
| Design system | Tokens in `src/app/globals.css`, primitives in `src/components/ui`, page chrome in `src/components/layout/page-shell.tsx`. |
| Daily fare check | `src/lib/fare-watch.ts`, cron `/api/cron/fare-watch` (VPS 06:15 Kigali). Stores `fare_snapshots`. |
| Analytics | GA4 + Meta behind consent: `src/components/layout/analytics.tsx`, events in `src/lib/track.ts`. |
| i18n | Single locale (`en_RW`). French and Kinyarwanda are phase 2. |

## What each part does

| Part | Files | Rule |
|---|---|---|
| Sharing tags | `src/lib/seo.ts`, `src/app/og/route.tsx` | `pageMetadata()` / `withSharing()` set canonical = og:url, the page's own og:title/description and a per-page preview image (page title over one of our own photos). |
| Organization | `src/lib/organization-ld.ts` (in the root layout) | TravelAgency + WebSite on every page, from Admin → Settings. The RDB licence appears once it is set there. |
| Breadcrumbs | `Breadcrumbs` in `page-shell.tsx` | The visible trail is also the BreadcrumbList, so markup never claims a path the page does not show. |
| Facts registry | `src/lib/facts.ts` | Every Rwanda travel number, and every rule or piece of government advice a guide rests on, with its quote, source URL, read date, review date and owner. An expired critical fact (a fee, a permit rule tied to a price, travel advice) is withheld from every page, and `facts.test.ts` fails CI until it is re-checked. Nightly list: `/api/cron/facts`. |
| Flight routes | `src/app/flights/[route]`, `src/lib/route-insights.ts`, `src/lib/route-quality.ts`, `src/lib/route-engine.ts` | One URL per route, `/flights/kigali-to-{city}` (301 from `/flights/to/{iata}`). Copy is written from that route's own fare checks. Gate: ≥5 checks in 60 days, airline, duration, direct yes/no, ≥150 route-specific words, <60% similar to any sibling. The sources store 0 stops for one flight number, which can still land on the way, so pages say "direct" and never "nonstop" (`src/lib/fare-stops.ts`). Fares are shown at the price the checkout charges (`priceInRwf` in `src/lib/route-engine.ts`). |
| Deals hub | `/flights/cheap-flights-from-kigali` | Lowest fare per route, last 30 days, in RWF. Indexable once 5 routes have one. |
| Kigali Airfare Index | `/data/kigali-airfare-index` (+ `.csv`) | Monthly low/median per route and month of travel, method, Dataset markup. Indexable once 5 routes have 5 priced checks. |
| Venues | `/venues`, `/venues/{slug}`, `src/lib/venue-page.ts`, `src/lib/meeting-directory.ts` | Capacity directory with sources. Venue gate: operator address, sourced capacities, https source, a photo we own or have written permission for. Comparison pages (500+, 1,000+, outdoor) exist only while two venues qualify. `/events-business?venue=` 301s to the venue page. |
| Guides | `/guides`, `/guides/{slug}`, `src/lib/guides.ts`, `src/lib/guide-content/*.ts`, `src/components/guides/guide-blocks.tsx` | Answer-first, one question each, grouped on `/guides` by stage of the trip. A guide is data, and its text holds no digits: a figure is a `{fact-key}` token filled from the registry when the page renders, and each page lists its sources with the day they were read. A sentence, list item or table row whose fact is withheld is left out; the guide is noindex only when its answer or fee table needs a withheld fact. `guides.test.ts` fails CI on a digit typed into a guide, a token for a fact that does not exist, fewer than 300 words or two bookable links, 60% similarity to another guide, the "Visit Rwanda" brand in a title or heading, or a safety claim of our own. Article and FAQPage markup carry only what the page shows. |
| National parks | `/national-parks`, `/national-parks/{park}`, `src/lib/national-parks.ts` | Story pages whose figures cite the tourism board's page for that park. Fees are not typed in: each park names registry keys (`fees`), the page prints them only while the fact is in date, and links the guide with every rate. `national-parks.test.ts` checks the keys and the guide links. |
| Changelog | `/updates` | A dated entry per fact change (`FACT_CHANGES`). |
| Tours | `src/lib/tour-gate.ts`, `src/app/tours/[slug]` | Gate: per-person price, day-by-day itinerary, inclusions and exclusions, 4+ non-stock photos, francs unless the RDB licence is set. TouristTrip markup with one Offer per residency rate. |
| Sitemaps | `/sitemap.xml` (index), `/sitemaps/{pages,flights,venues,guides,catalogue,media}.xml`, `src/lib/sitemaps.ts` | Only gate-passing URLs. `lastmod` is the date the data changed (last fare check, venue check, fact check), never the build time. Images and videos in the entries. |
| Robots | `src/app/robots.ts` | Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-SearchBot and others named and allowed. |
| Search sync | `src/lib/search-sync.ts`, `/api/cron/search-sync`, Admin → Search quality | Every 15 minutes and right after any catalogue change (`refreshPublicCatalogue`): builds the sitemaps, fingerprints each page and compares with the `search_urls` table. New, changed and removed pages get a lastmod of the moment the change was seen, are sent to IndexNow and Bing by URL, and Google is asked to re-read the sitemaps through the Search Console API (`src/lib/google-search-console.ts`). The first run only records what is listed. |
| Gate report | Admin → Search quality (`/admin/search`) | Every gated page, indexable or not, and exactly what it is missing; the facts registry with review dates. |
| Link rules | `src/lib/search-links.test.ts` | CI fails on internal links to filter/retired URLs (`/tours?…`, `?destination=`, `/events-business?…`, `/flights/to/…`) and on orphaned hubs. |

## Owner and team steps (code cannot do these)

1. **Search Console**: already verified by DNS TXT on 24 Nov 2026 (docs/FARES_SEO_PAYMENTS_PLAN.md). On the server, delete
   `GOOGLE_SITE_VERIFICATION=PASTE_CODE_HERE` (the code now ignores it), then submit `https://thrillrwanda.com/sitemap.xml`.
2. **Bing Webmaster Tools**: import from Search Console, set `BING_SITE_VERIFICATION` if it asks for a meta tag, submit the sitemap.
3. **IndexNow**: on thrillrwanda.com the site's own key is built in (`src/lib/indexnow.ts`; IndexNow keys are public by design), so `/indexnow.txt` serves it and every fare check and venue save pings IndexNow and Bing. `INDEXNOW_KEY` on the host overrides it.
3a. **Google sync**: Google no longer takes sitemap pings or IndexNow, and its Indexing API is only for job posts and live streams, so the site resubmits its sitemaps through the Search Console API. To switch it on: in Google Cloud, create a project, enable the *Google Search Console API*, create a service account and a JSON key; in Search Console → Settings → Users and permissions, add the service account's email as an **Owner** of the `thrillrwanda.com` domain property; on the server set `GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL` and `GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY` (the key's `private_key`, `\n` escapes are fine). Admin → Search quality then shows Google as Connected, and **Sync with search engines now** runs one at once. Without it, Google still finds changes through the sitemap's lastmod on its own next visit, which can take days.
4. **Admin → Settings**: legal name `THRILL RWANDA LTD`, the RDB Tourism Operating Licence number, ticketing accreditation, opening hours and the street address customers can visit. These feed the About page, the trust strip and the Organization markup.
5. **Venue photos**: confirm in writing the reuse of the Intare, Marriott ballroom and Serena auditorium photos (docs/PHOTO_SOURCES.md), or replace them with ours, then set `imageRights` in `src/lib/meeting-directory.ts`. Send the street addresses of Kigali Convention Centre and Park Inn (their operator pages block automated reading).
6. **GA4**: set `NEXT_PUBLIC_GA_ID`; mark `quote_submit`, `whatsapp_click`, `call_click` and `flight_payment_start` as key events and register `landing_page` as a custom dimension. `booking_complete` needs a Measurement Protocol API secret (payment pages are never measured in the browser).
7. **Prices in dollars**: signature trips in the catalogue are priced in USD. Without the RDB licence number set, those tour pages stay noindex and the BNR rule applies (see the `fx-pricing-fine` fact). Set the licence, or reprice in RWF.
8. Everything in `docs/SEARCH_DATA_REQUEST.md`.
9. **Safety**: `/guides/is-rwanda-safe-to-visit` quotes three governments and says nothing of its own. A statement in our own voice (for example about operating at Lake Kivu) needs a named team member, their role and a date before it goes on a page.

## Keeping it true

- **A fact changes** (e.g. RDB publishes 2027 permit rates): edit the entry in `src/lib/facts.ts` (value, quote, source, `verifiedAt`, `reviewBy`), add a line to `FACT_CHANGES`, deploy. Pages, markup and `/updates` follow.
- **A critical fact expires**: it disappears from every page that day, with the sentence or table row that stated it. A guide whose answer or fee table needs it goes noindex; other guides stay indexed without that line. CI fails until the fact is re-checked. Admin → Search quality and `/api/cron/facts` list what is due.
- **Facts tied to the calendar year** (the promotional gorilla permit rates, Nyungwe's price list, government travel advice) carry a `reviewBy` of 31 December. Re-read each source before then: open the `sourceUrl`, compare it with `quote` and `value`, and move `verifiedAt` and `reviewBy` on.
- **A new guide**: add a file in `src/lib/guide-content`, list it in `GUIDES` in `src/lib/guides.ts`, and put every figure it needs in the registry first. If no official page states a figure, leave the figure out.
- **A route fails its gate**: Admin → Search quality says why (usually too few checks or no stored duration). The fare check now covers all 22 routes daily, so new routes pass after about a week.
