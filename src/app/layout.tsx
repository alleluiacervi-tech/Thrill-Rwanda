import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { publicPreviewAllowed, previewExemptPath } from "@/lib/soft-launch";
import { InteractionCounter } from "@/components/layout/interaction-counter";
import type { Metadata, Viewport } from "next";
import { Fraunces, Karla } from "next/font/google";
import { SiteProvider } from "@/components/layout/site-context";
import { verificationToken } from "@/lib/search-visibility";
import { site } from "@/lib/site";
import { homeTitle } from "@/lib/titles";
import { getSite } from "@/lib/settings";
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
  const { name, description } = await getSite();
  // Path only, never the query. Filtered URLs such as /tours?q= keep this
  // path as their canonical, so the social URL matches that canonical.
  const path = (await headers()).get("x-pathname") || "/";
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
      url: path,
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

// Access policy is evaluated on each request, including private soft-launch changes.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#1c5c45",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (process.env.SOFT_LAUNCH_PRIVATE === "true") {
    const path = (await headers()).get("x-pathname") ?? "/";
    if (!previewExemptPath(path) && !(await publicPreviewAllowed()))
      redirect("/soft-launch");
  }
  const info = await getSite();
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
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-forest-800 focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-bone-50 focus:shadow-[var(--shadow-float)]"
        >
          Skip to content
        </a>
        <SiteProvider value={info}>
          <JsonLd data={organizationJsonLd(info)} />
          <InteractionCounter />
          {children}
        </SiteProvider>
      </body>
    </html>
  );
}
