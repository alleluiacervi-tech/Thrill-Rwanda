/**
 * Site metadata and Rwanda demo defaults.
 */

// A blank variable is treated like a missing one: Vercel lets you save an empty value, and
// new URL("") throws at build time. Falls back to the Vercel production domain, then the live site.
function siteUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  for (const candidate of [process.env.NEXT_PUBLIC_SITE_URL, vercel ? `https://${vercel}` : undefined]) {
    const value = candidate?.trim();
    if (!value) continue;
    try {
      return new URL(value).origin;
    } catch {
      // Not a usable URL; try the next one.
    }
  }
  return "http://localhost:3000";
}

/**
 * The company as registered with the Office of the Registrar General (RDB).
 * Public registry facts, used on About and in the Organization markup.
 */
export const company = {
  registeredName: "Thrill Rwanda Ltd",
  /** RDB company code, which is also the TIN. */
  companyCode: "119543509",
  registeredOn: "2021-10-12",
} as const;

export const site = {
  name: "Thrill Rwanda",
  legalName: "Thrill Rwanda",
  tagline: "Rwanda's volcanic peaks, forests and savannahs.",
  description:
    "Plan your Rwanda trip with Thrill Rwanda: gorillas, safaris and Lake Kivu, planned around your dates. Air tickets, stays and transport from the same Kigali desk.",
  url: siteUrl(),
  locale: "en_RW",
  contact: {
    phone: "+250 786 261 104",
    phoneHref: "tel:+250786261104",
    phoneAlt: null,
    phoneAltHref: null,
    whatsapp: "https://wa.me/250786261104",
    email: "contact@thrillrwanda.com",
    address: "Kigali, Rwanda",
    city: "Kigali",
    country: "Rwanda",
  },
} as const;

/**
 * Primary navigation: the front doors, in the order we sell: trips, air
 * tickets, then the rest. Tembera i Wacu, our own product, has its own band in
 * the Tours & Experiences menu and leads that page. The photo and film library
 * sits under the same menu, as do hotels, car hire and transfers (see `essentials` in src/lib/journeys.ts).
 */
/** `blurb` is the one line under each item in the phone menu. */
export const primaryNav = [
  { label: "Tours & Experiences", href: "/experiences", blurb: "Private journeys, safaris and city days" },
  { label: "Flights", href: "/flights", blurb: "Air tickets, fares checked by our Kigali desk" },
  { label: "Destinations", href: "/destinations", blurb: "The parks, Lake Kivu, Kigali and Nyanza" },
  { label: "Events & Business", href: "/events-business", blurb: "Retreats, conferences and delegation travel" },
  { label: "Groups & Schools", href: "/groups", blurb: "School trips, teams and associations" },
] as const;

/** Joins the menus once a piece is published (listings.art). */
export const artNav = { label: "Art Gallery", href: "/art-gallery", blurb: "Imigongo, imitako and other Rwandan work" } as const;

/** Joins the menus once a post is published (listings.blog). */
export const blogNav = { label: "Blog", href: "/blog", blurb: "Stories and news from Rwanda" } as const;

/** Five short columns: trips first, where they go, then flights and events, help, and the company. */
export const footerNav = {
  Trips: [
    { label: "Tours & Experiences", href: "/experiences" },
    { label: "All tours & safaris", href: "/tours" },
    { label: "Tembera i Wacu", href: "/tembera-iwacu" },
    { label: "Weddings", href: "/weddings" },
    { label: "Trip photos & films", href: "/experiences/gallery" },
    { label: "Rwanda travel guides", href: "/guides" },
    { label: "Blog", href: "/blog" },
  ],
  Destinations: [
    { label: "Volcanoes", href: "/national-parks/volcanoes" },
    { label: "Akagera", href: "/national-parks/akagera" },
    { label: "Nyungwe", href: "/national-parks/nyungwe" },
    { label: "Lake Kivu", href: "/destinations/lake-kivu" },
    { label: "Kigali", href: "/destinations/kigali" },
    { label: "Nyanza", href: "/destinations/nyanza" },
    { label: "All destinations", href: "/destinations" },
    { label: "National parks", href: "/national-parks" },
  ],
  "Flights & events": [
    { label: "Flights & air tickets", href: "/flights" },
    { label: "Cheap flights from Kigali", href: "/flights/cheap-flights-from-kigali" },
    { label: "Events & Business", href: "/events-business" },
    { label: "Kigali venues & capacities", href: "/venues" },
    { label: "Groups & Schools", href: "/groups" },
    { label: "Corporate travel", href: "/corporate" },
  ],
  "Plan & help": [
    { label: "How it works", href: "/how-it-works" },
    { label: "Travel support", href: "/support" },
    { label: "Hotels & stays", href: "/hotels" },
    { label: "Airport transfers", href: "/transfers" },
    { label: "Car hire", href: "/cars" },
  ],
  Company: [
    { label: "About Us", href: "/about" },
    { label: "Thrill Art Gallery", href: "/art-gallery" },
    { label: "Contact", href: "/contact" },
    { label: "Photo credits", href: "/about#photo-credits" },
    { label: "Reviews", href: "/reviews" },
    { label: "Become a Provider", href: "/partner" },
    { label: "My Bookings", href: "/account/bookings" },
    { label: "Sign In", href: "/sign-in" },
  ],
} as const;

/** In the footer's last line, beside the copyright. */
export const legalNav = [
  { label: "Terms of Service", href: "/legal/terms" },
  { label: "Privacy Policy", href: "/legal/privacy" },
  { label: "Cancellation Policy", href: "/legal/cancellation" },
] as const;

/**
 * Businesses we work with. Logos are their own, recut as single-colour
 * transparent PNGs so they sit together; `wordmark: false` adds the name in
 * type beside a symbol-only logo. `url` only where the partner's site is known.
 */
export const partners: { name: string; logo: string; width: number; height: number; wordmark: boolean; size: "sm" | "md" | "lg"; url?: string; what?: string }[] = [
  { name: "Sawa Cars", logo: "/media/partners/sawa-cars-mark.png", width: 365, height: 640, wordmark: false, size: "sm", url: "https://sawacars.com", what: "Inspected cars to buy and rent in Rwanda" },
  { name: "Motorheads", logo: "/media/partners/motorheads.png", width: 640, height: 486, wordmark: true, size: "lg" },
  { name: "Motorheads Customs", logo: "/media/partners/motorheads-customs.png", width: 640, height: 510, wordmark: true, size: "md" },
];
