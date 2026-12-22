import { InteractionCounter } from "@/components/layout/interaction-counter";
import type { Metadata, Viewport } from "next";
import { Fraunces, Karla } from "next/font/google";
import { SiteProvider } from "@/components/layout/site-context";
import { CurrencyProvider } from "@/components/currency/currency-context";
import { verificationToken } from "@/lib/search-visibility";
import { site } from "@/lib/site";
import { homeTitle } from "@/lib/titles";
import { postponeWithoutDatabase } from "@/lib/build-database";
import { getSite } from "@/lib/settings";
import { publicListings } from "@/lib/public-listings";
import { flightsSoldOnline } from "@/lib/flight-shop";
import { JsonLd } from "@/components/seo/json-ld";
import { organizationJsonLd } from "@/lib/organization-ld";
import "./globals.css";

/**
 * Fraunces carries the brand voice: a soft, warm old-style serif, with the
 * wonky italic kept for accent lines. Karla is the working face — a
 * grotesque with humanist warmth that pairs with Fraunces without fighting it.
 */
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["SOFT", "WONK", "opsz"],
});

const body = Karla({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

// The business name comes from Admin → Settings, so titles follow it.
export async function generateMetadata(): Promise<Metadata> {
  // The image build has no database. Bail out before reading it so Next
  // renders this route on the server instead of failing the deploy.
  await postponeWithoutDatabase();
  const { name, description } = await getSite();
  // No request headers here. Reading them would opt every page out of the
  // cache. Each page sets its own og:url through pageMetadata or withSharing.
  const google = verificationToken(process.env.GOOGLE_SITE_VERIFICATION);
  const bing = verificationToken(process.env.BING_SITE_VERIFICATION);
  return {
    metadataBase: new URL(site.url),
    title: {
      default: homeTitle(name),
      template: `%s · ${name}`,
    },
    description,
    // Title and description are left unset here so each page's own metadata
    // fills og:title, og:description and the Twitter card. The shared image
    // is app/opengraph-image.tsx.
    openGraph: {
      type: "website",
      locale: site.locale,
      siteName: name,
    },
    twitter: {
      card: "summary_large_image",
    },
    // A real Search Console or Bing token, set on the host. The placeholder
    // string is ignored. Do not invent a code.
    ...(google || bing
      ? {
          verification: {
            ...(google ? { google } : {}),
            ...(bing ? { other: { "msvalidate.01": bing } } : {}),
          },
        }
      : {}),
    robots: {
      index: process.env.SOFT_LAUNCH_PRIVATE !== "true",
      follow: true,
      googleBot: {
        index: process.env.SOFT_LAUNCH_PRIVATE !== "true",
        follow: true,
        "max-image-preview": "large",
      },
    },
  };
}

// Public pages can be cached. A private preview is gated in the proxy instead,
// so this layout does not have to read the request on every visit.
export const revalidate = 300;

export const viewport: Viewport = {
  themeColor: "#1c5c45",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await postponeWithoutDatabase();
  const [siteInfo, listings, flightsOnline] = await Promise.all([getSite(), publicListings(), flightsSoldOnline()]);
  const info = { ...siteInfo, listings, flightsOnline };
  return (
    <html
      lang="en-RW"
      // Tells Next the smooth scroll in globals.css is intentional, so it
      // suppresses it during route transitions rather than warning.
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${body.variable}`}
    >
      {/* Browser extensions (ColorZilla, Grammarly) add attributes to body before React hydrates. */}
      <body className="grain antialiased" suppressHydrationWarning>
        {/* Without JavaScript no currency is settled: show prices as stored. */}
        <noscript>
          <style>{".price-pending{visibility:visible!important}"}</style>
        </noscript>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-forest-800 focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-bone-50 focus:shadow-[var(--shadow-float)]"
        >
          Skip to content
        </a>
        <SiteProvider value={info}>
          <JsonLd data={organizationJsonLd(info)} />
          <InteractionCounter />
          <CurrencyProvider>{children}</CurrencyProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
