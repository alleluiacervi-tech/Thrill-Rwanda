# Thrill Rwanda design system

Tokens live in `src/app/globals.css`; fonts load in `src/app/layout.tsx`.

## Colour

The palette comes from the logo, which uses Rwanda's flag colours.

| Role | Token | Hex | Use |
|---|---|---|---|
| Ground | `forest-800` / `900` / `950` | `#1c5c45` `#154a38` `#0f3a2c` | Dark sections, primary buttons, active tabs |
| Action | `sun-500` (hover `sun-300`) | `#f8c300` | The money button on each view, badges, map pins. Gold means "act" |
| Accent | `sun-100` (`--accent-soft`) | `#fff3c4` | The italic accent phrase in a heading on dark ground or over a photo |
| Night | `--night` | `#0b221a` | Cinematic bands: films, the flight globe |
| Wayfinding | `lake-600` / `700` | `#086dbb` `#07599a` | Section labels on light ground, links, focus rings, numerals |
| Earth | `clay-*` | `#8b4513` … | The airport-transfers band (Rwanda's red soil); sparingly |
| Paper | `bone-*` | `#f7f3ec` … | Tinted section grounds, borders, muted text |

Contrast rules:

- Gold never appears as text on a light background, because it fails contrast. On light grounds it is a fill only (buttons, badges, the rule in a section label). Text on gold is always `forest-950` (7.7:1).
- `lake-600` and darker pass 4.5:1 on white.
- Focus rings use `--focus`, which is blue on light grounds and gold inside `.on-dark`.

## Type

- **Display:** Fraunces, `SOFT 30`, `opsz 60`, weight 400, tracking −0.02em. The roman is straight. `<em>` inside a heading switches to the soft, wonky italic, and that italic is the brand's voice: one accent phrase per heading, at most, and ideally one per page. On dark ground it is `text-sun-100`, never the action gold.
- **Body and UI:** Karla, 16/1.6.
- **Section label (`Eyebrow`):** a 24px gold rule followed by bold capitals tracked at 0.2em, echoing the "— RWANDA —" line in the logo.
- **Scale:** `text-display-lg` is the homepage hero only. `text-display` is for page banners and detail titles. `text-display-sm` is for section headings.

## Photography

Text over photos uses the neutral `.scrim-b` and `.scrim-t` overlays plus `.on-media`, never a green wash.

## Motion on scroll

Studied from wildernessdestinations.com (a photograph opening slowly through the brand's mark, place names as the menu) and abercrombiekent.com (one statement, questions as headings), and made from our own material.

- **The set piece:** RWANDA opens into a photograph and becomes the four places (`src/components/home/rwanda-opening.tsx`). Homepage only, once.
- **The statement:** lights up word by word (`lit-statement.tsx`); unlit words stay readable.
- **`.photo-open`:** a photograph opens to its full frame as it is scrolled up. Photographs only, never text or listings, and never from invisible.
- **The Imigongo wall** (`src/components/brand/imigongo-wall.tsx`): relief computed as a surface and lit low from one side; the light crosses it with the scroll and follows the pointer. It closes the homepage and opens the Art Gallery.
- Everything is complete without JavaScript and with reduced motion. The hero film stays.

## Restraint

- No ornament over a photograph or film (the homepage corner brackets were removed, Dec 2026). Let the picture carry it.
- The footer's closing band is slim everywhere; the homepage has none (`PageShell welcome="none"`), because it closes on the Imigongo wall.
- Prices show in the visitor's own currency, one figure (`LocalPrice`, `Money` in `src/components/currency/`), detected from the IP country, then the browser language, then US$; the header switch overrides it. A `CurrencyNote` beside the prices says what checkout charges. Checkout and payment show the exact charged amount first, with "(about US$…)" after it.

## Signature elements

These are what make the brand recognisably Rwandan. Keep them consistent.

- **Imigongo lattice** (`.imigongo`, `.imigongo-light`; the old `.contours` names point to the same pattern). Nested diamonds from the Imigongo relief art of Nyakarambi, used as a hairline texture at 3–9% opacity behind dark or tinted sections. Never put it over photographs.
- **Imigongo band** (`.imigongo-band`). A 12px strip of gold peaks on green, used as a seam between major bands. Today it appears only between the footer's welcome and its directory.
- **Flag ribbon** (`.flag-ribbon`). A 4px strip in sky blue, sun gold and green, in the flag's proportions. It sits at the top of every public and auth page and closes the footer.
- **Thousand-hills edge** (`<HillsEdge />` in `page-shell.tsx`). Layered ridgelines with a gold crest line close every page banner. Set `--edge` on the banner when the section below isn't white.
- **Murakaza neza.** The footer opens with the Kinyarwanda welcome. Mark any Kinyarwanda text with `lang="rw"`.
