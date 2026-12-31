# Thrill Rwanda design system

Tokens live in `src/app/globals.css`; fonts load in `src/app/layout.tsx`.

## Colour

The owner approved this palette on 24 December 2026. It replaces the flag colours, white pages and Fraunces/Karla.

| Role | Token | Hex | Use |
|---|---|---|---|
| Paper | `--paper` (`bone-50`) | `#f7f5ef` | The ground of every page |
| Forest | `forest-800` | `#173d32` | Active tabs, links, the homepage's closing call |
| Deep forest | `forest-950` | `#102820` | Dark sections, the footer, headings |
| Sand | `bone-100` / `bone-200` | see `globals.css` | A second ground, used once or twice a page |
| Gold | `sun-500` (hover `sun-300`) | `#b99a61` | The main button on each view. Gold means "act" |
| Body text | `--ink` | `bone-800` | |
| Quiet text | `--ink-muted`, `--ink-faint` | | Darker than the brief's `#777d75`, which fails contrast on paper (3.9:1) |
| Earth | `#3b1c10`, `#6b2a16` | | Tembera i Wacu only |

- Gold is never text on a light ground (2.5:1). Text on gold is `forest-950` (5.8:1).
- Admin, staff and provider screens use the same forest, gold and warm neutrals through `.dash-surface`, with one plain typeface, soft corners and blue for links and information. Nothing is under 12px and there are no tracked capitals. Their words come from `src/lib/enquiry-words.ts`: say what is happening ("Waiting for payment"), never the stored code. Building blocks are in `dash-ui.tsx`: `Panel`, `Fold` for what is needed now and then, `ViewTabs`, `StatusPill`.
- `--heading` colours h1 to h4. It follows the text colour inside `.on-dark`, `.text-white` and `.text-bone-50`.

## Shape

Corners are 2px. Round shapes are only for icon buttons on media and avatars. No shadows to lift a card; hairlines divide.

## Type

- **Display:** Cormorant Garamond at weight 500, large, sentence case. `font-size-adjust` brings its small letters up to the size the layout expects, so do not enlarge it by hand.
- **Body and UI:** Manrope.
- **No section labels.** No small label above a heading, no tracked capitals, no "A · B · C" lines.
- **Scale:** four sizes and no others: `text-hero` (homepage and Tembera), `text-display` (page titles), `text-title` (sections), `text-subtitle` (a named thing in a section). No `text-[clamp(...)]` headings. A new size must also be listed in `src/lib/utils.ts`, or `cn()` takes it for a colour.
- **Reading text** is 15 to 17px on public pages; `text-sm` is 15px there and 14px on desk screens.
- **Sections** are spaced `py-16 sm:py-20 lg:py-24`.

## Page patterns

Every public page is built from these (`src/components/journey/sections.tsx`, `src/components/layout/page-shell.tsx`):

- **`PageHero`:** with a photograph, the picture leads and the words sit at its foot. Without one, a quiet title on paper (do not pass `overHero`). `size="short"` when a list follows.
- **`FormPage`:** a page whose job is a form. The photograph stays on the left while the form is filled in on the right.
- **`Answers`:** the question on the left, a plain answer on the right. Use it instead of icon cards.
- **`Half`:** a photograph on one half of the screen, words on the other; alternate with `flip`.
- **`LionBand`:** the Akagera lion with "King of the jungle", on the homepage and the Akagera page only. Its photographer is credited on it.
- **`FlushTiles`:** photographs of one shape on the page grid, name underneath, for choosing a place or a service.
- **`DestinationPage`** (`src/components/journey/destination-page.tsx`): every place, park or not, on one template. Parks live in `src/lib/national-parks.ts`, the others in `src/lib/places.ts`. Figures come from the facts registry.
- **Even rows:** photographs in one section share one shape and one top line. The offset, uneven layout was removed on 25 Dec 2026: it read as misaligned.
- **Numbers** only where the order matters (the steps of a request, days of a trip).
- **Copy:** the traveller's side, short, active. No office language ("reconcile", "approved itineraries", "applicable conditions").

## Navigation

One bar, edge to edge: clear over a photograph, paper once the page moves or a menu opens. Its height is load-bearing (`-mt-[4.5rem] lg:-mt-24` on pages with `overHero`). Menu content is built on the server in `src/lib/menus.ts`; photographs load when a menu opens. The arrow beside a menu word is a button, for keyboard and touch.

- Tembera i Wacu is not in the menu bar (owner, 31 December 2026). It leads Tours & Experiences (`tembera-signature.tsx`) and closes the Tours menu as an earth-coloured band. Blog joins the bar once a post is published.

## Photography

A photograph shown wider than half the screen is at least 1,900 px across (2,560 is better); film frames are for small tiles only. Every source is recorded in `docs/PHOTO_SOURCES.md`, and one that needs a named credit also goes in `src/lib/photo-credits.ts`.

Text over photos uses the neutral `.scrim-b` and `.scrim-t` overlays plus `.on-media`, never a green wash.

## Motion on scroll

Studied from wildernessdestinations.com (a photograph opening slowly through the brand's mark, place names as the menu) and abercrombiekent.com (one statement, questions as headings), and made from our own material.

- **RWANDA, the homepage's one set piece** (owner's request, 25 and 30 Dec 2026). Two versions of one idea, sharing `src/components/home/scene.ts`:
  - **Wide screens, from 1024px: a book** (`rwanda-book.tsx`). It lies on the page with a fold and paper edges. The ivory cover has RWANDA cut out over a sunrise and opens from the middle; each place is a photograph across both pages. Scrolling, or pointing at a name, turns the page.
  - **Phones and tablets: doors** (`rwanda-doors.tsx`). Each letter holds its place's photograph and slides open into a panel, two by three on phones and three by two on tablets.
  - Scrolling or resting on the word starts a movement; it always finishes by itself, so no half-open screen can be stopped on. The floating buttons step aside (`data-full-scene`). A photograph's subject must stay clear of the fold (`clearFold`).
- **Removed 25 Dec 2026:** the first RWANDA opening (one photograph, driven by the scroll position), the statement that lit up word by word, and `.photo-open`. Stopped half way they looked broken: cropped letters, blank screens and photographs with uneven gaps. Any screen must look finished wherever the visitor stops scrolling.
- **Imigongo is an accent, not a backdrop** (owner, 24 Dec 2026). One panel in relief (`src/components/brand/imigongo-relief.tsx`), hung modestly on clear space and lit from one side, plus the thin seam. Never a full-width wall or a section background.
- Everything is complete without JavaScript and with reduced motion. The hero film stays.

## Restraint

- No ornament over a photograph or film (the homepage corner brackets were removed, Dec 2026). Let the picture carry it.
- The footer's closing band is the same slim one on every page. The homepage ends on its own invitation instead.
- Prices show in the visitor's own currency, one figure (`LocalPrice`, `Money` in `src/components/currency/`), detected from the IP country, then the browser language, then US$; the header switch overrides it. A `CurrencyNote` beside the prices says what checkout charges. Checkout and payment show the exact charged amount first, with "(about US$…)" after it.

## Signature elements

These are what make the brand recognisably Rwandan. Keep them consistent.

- **Imigongo band** (`.imigongo-band`). A 12px strip of gold peaks on green, used as a seam between major bands. Today it appears only between the footer's welcome and its directory.
- **Flag ribbon** (`.flag-ribbon`). A 4px strip in sky blue, sun gold and green, in the flag's proportions. It tops the sign-in pages. Its colours are the flag's own, set in the class.
- **Murakaza neza.** The footer opens with the Kinyarwanda welcome. Mark any Kinyarwanda text with `lang="rw"`.

## My account and checkout

Travellers stay in the public site's language after they sign in: ivory page, photographs, large serif headings, hairlines.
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

## Checking a page

Look at it with motion on, scrolling, at 1274 x 704 as well as 1440, and with prices in francs: `RWF 5,107,974` is twice as long as `$3,450`. The full header menu shows from 1248px (`nav:` breakpoint). The WhatsApp button hides over forms and the footer.
