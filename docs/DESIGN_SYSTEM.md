# Thrill Rwanda design system

Tokens live in `src/app/globals.css`; fonts load in `src/app/layout.tsx`.

## Colour

The palette comes from the logo, which uses Rwanda's flag colours.

| Role | Token | Hex | Use |
|---|---|---|---|
| Ground | `forest-800` / `900` / `950` | `#1c5c45` `#154a38` `#0f3a2c` | Dark sections, primary buttons, active tabs |
| Action | `sun-500` (hover `sun-300`) | `#f8c300` | The money button on each view, badges, map pins. Gold means "act" |
| Night | `--night` | `#0b221a` | Cinematic bands: films, the flight globe |
| Wayfinding | `lake-600` / `700` | `#086dbb` `#07599a` | Links, focus rings, the footer welcome |
| Earth | `clay-*` | `#8b4513` … | The airport-transfers band (Rwanda's red soil); sparingly |
| Mist | `bone-*` | `#f0f4f1` … | A cool grey-green for tinted grounds, borders and muted text (it was beige until Dec 2026). Pages are white |

Contrast rules:

- Gold never appears as text on a light background, because it fails contrast. On light grounds it is a fill only (buttons, badges). Text on gold is always `forest-950` (7.7:1).
- `lake-600` and darker pass 4.5:1 on white.
- Focus rings use `--focus`, which is blue on light grounds and gold inside `.on-dark`.

## Type

- **Display:** Fraunces in a light weight, set large and tight. Headings are plain roman sentences: no italic or coloured accent word.
- **Body and UI:** Karla, 16/1.6.
- **No section labels.** No small label above a heading, no tracked capitals, no "A · B · C" lines, no arrow on every button (24 Dec 2026).
- **Scale:** `text-display-lg` is the homepage hero only. `text-display` is for page banners and detail titles. `text-display-sm` is for section headings.

## Page patterns

Every public page is built from these (`src/components/journey/sections.tsx`, `src/components/layout/page-shell.tsx`):

- **`PageHero`:** with a photograph, the picture leads and the words sit at its foot. Without one, a quiet title on white (do not pass `overHero`). `size="short"` when a list follows.
- **`FormPage`:** a page whose job is a form. The photograph stays on the left while the form is filled in on the right.
- **`Answers`:** the question on the left, a plain answer on the right. Use it instead of icon cards.
- **`Half`:** a photograph on one half of the screen, words on the other; alternate with `flip`.
- **`FlushTiles`:** photographs side by side, edge to edge, for choosing a place or a service.
- **Numbers** only where the order matters (the steps of a request, days of a trip).
- **Copy:** the traveller's side, short, active. No office language ("reconcile", "approved itineraries", "applicable conditions").

## Photography

Text over photos uses the neutral `.scrim-b` and `.scrim-t` overlays plus `.on-media`, never a green wash.

## Motion on scroll

Studied from wildernessdestinations.com (a photograph opening slowly through the brand's mark, place names as the menu) and abercrombiekent.com (one statement, questions as headings), and made from our own material.

- **The set piece:** RWANDA opens into a photograph and becomes the four places (`src/components/home/rwanda-opening.tsx`). Homepage only, once.
- **The statement:** lights up word by word (`lit-statement.tsx`); unlit words stay readable.
- **`.photo-open`:** a photograph opens to its full frame as it is scrolled up. Photographs only, never text or listings, and never from invisible.
- **Imigongo is an accent, not a backdrop** (owner, 24 Dec 2026). One panel in relief (`src/components/brand/imigongo-relief.tsx`), hung modestly on clear space and lit from one side, plus the thin seam. Never a full-width wall or a section background.
- Everything is complete without JavaScript and with reduced motion. The hero film stays.

## Restraint

- No ornament over a photograph or film (the homepage corner brackets were removed, Dec 2026). Let the picture carry it.
- The footer's closing band is the same slim one on every page.
- Prices show in the visitor's own currency, one figure (`LocalPrice`, `Money` in `src/components/currency/`), detected from the IP country, then the browser language, then US$; the header switch overrides it. A `CurrencyNote` beside the prices says what checkout charges. Checkout and payment show the exact charged amount first, with "(about US$…)" after it.

## Signature elements

These are what make the brand recognisably Rwandan. Keep them consistent.

- **Imigongo band** (`.imigongo-band`). A 12px strip of gold peaks on green, used as a seam between major bands. Today it appears only between the footer's welcome and its directory.
- **Flag ribbon** (`.flag-ribbon`). A 4px strip in sky blue, sun gold and green, in the flag's proportions. It sits at the top of every public and auth page and closes the footer.
- **Murakaza neza.** The footer opens with the Kinyarwanda welcome. Mark any Kinyarwanda text with `lang="rw"`.

## My account and checkout

Travellers stay in the public site's language after they sign in: white page, photographs, light headings, hairlines.
The grey working surface and boxed panels are for the desk and providers.

- `DashboardShell traveller` turns that on. Shared screens (notifications, the hire agreement) pick up the larger
  heading through `[data-traveller]` in `globals.css`.
- The parts are in `src/components/dashboard/account-ui.tsx`: `AccountHead`, `AccountSection`, `Facts`, `BookingRows`,
  `RequestRows`, `AccountEmpty`, `SubjectPhoto`.
- Never show a code. A request is named by `requestTitle()`, a status by `requestProgress()` or `BOOKING_NOTE`, and a
  support topic by `SUPPORT_TOPICS`.
- One filled box per page, and it holds the thing to act on: the payment, the quote to accept, the order summary.
- `airportCity()` returns the city travellers say (Brussels), not the town the airport stands in (Zaventem). Add to
  `CITY` in `src/lib/flight-geography.ts` when a name looks wrong.

## What each page sells

Every public page has one main button, and it says the same thing in the hero, the header, the phone bar and the closing band. The words and the link live in one map, `src/lib/page-offer.ts`; guides have theirs in `src/lib/guide-offer.ts`.

- **Use it, do not retype it.** `<PageActions />` puts the page's button and its second choice in a hero or a section. `PageShell` adds the header button, the phone bar (`PageBar`), the closing band (`ClosingBand`) and the WhatsApp message.
- **When the page knows more than its address**, pass `offer` to `PageShell`: a park with no trips yet says "Plan a trip to Nyungwe" instead of pointing at an empty list, and a trip sold by quote says "Get my price" while others can be booked.
- **Words follow Admin → Launch.** A request-only service is never "booked", and flights are only "found" while the shop is online. "Find trips" names a list, so it is right in both modes. Do not write "Book a venue": venues are checked, not reserved, until there are signed agreements.
- **`short` is for the phone header**, beside the logo: 12 letters at most (a test checks it).
- **The phone bar steps aside** for forms, for the section it points to, and for the footer. The homepage and trip pages keep their own bars.
- **The request form remembers.** Link with `requestHref()`: `service`, `journey`, `place` (a park), `about=art&piece=…`, `about=car`. The form then opens on that choice and asks only what it needs.
- **Counting.** A button with `data-service` and `data-placement` is counted by kind of page (`src/lib/page-groups.ts`), never by address or visitor. Staff → Reports shows "Button presses by page" to admins. A new placement must be added to `INTERACTION_PLACEMENTS`, or it is dropped silently (a test checks this too).
