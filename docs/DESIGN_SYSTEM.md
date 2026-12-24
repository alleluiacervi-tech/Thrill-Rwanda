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
