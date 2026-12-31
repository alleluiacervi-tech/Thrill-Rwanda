import Link from "next/link";
import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import { ImigongoSeam } from "@/components/brand/imigongo";
import { Logo } from "@/components/brand/logo";
import { ClosingBand } from "@/components/layout/page-actions";
import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import { Container } from "@/components/ui/primitives";
import { AcceptedPayments } from "@/components/ui/accepted-payments";
import { CurrencyPicker } from "@/components/currency/currency-picker";
import { RATES_CREDIT } from "@/lib/currency/rates";

import { visiblePath } from "@/lib/launch-rules";
import { footerNav as allFooterNav, legalNav } from "@/lib/site";
import { getSite } from "@/lib/settings";
import { publicListings } from "@/lib/public-listings";
import { stayLink } from "@/lib/stays";

/**
 * Four bands, top to bottom:
 *  1. A welcome in Kinyarwanda and what this page sells (ClosingBand).
 *  2. An Imigongo seam, then the newsletter.
 *  3. The directory: brand and contacts, five link columns.
 *  4. Legal line, and payment marks.
 */
export async function SiteFooter() {
  const [site, listings] = await Promise.all([getSite(), publicListings()]);
  // No link leads to an empty page: stays become a request, and Reviews waits for the first published one.
  const footerNav = Object.fromEntries(
    Object.entries(allFooterNav).map(([k, v]) => [
      k,
      v
        .filter((n) => visiblePath(n.href, site.publications))
        .filter((n) => n.href !== "/reviews" || listings.reviews)
        .filter((n) => n.href !== "/art-gallery" || listings.art)
        .filter((n) => n.href !== "/blog" || listings.blog)
        .map((n) => stayLink(n, listings.stays)),
    ]),
  );
  const contacts = [
    site.contact.phone && site.contact.phoneHref
      ? { icon: Phone, label: site.contact.phone, href: site.contact.phoneHref }
      : null,
    site.contact.phoneAlt && site.contact.phoneAltHref
      ? { icon: Phone, label: site.contact.phoneAlt, href: site.contact.phoneAltHref }
      : null,
    site.contact.email ? { icon: Mail, label: site.contact.email, href: `mailto:${site.contact.email}` } : null,
    site.contact.address ? { icon: MapPin, label: site.contact.address } : null,
    site.contact.hours ? { icon: Clock3, label: site.contact.hours } : null,
  ].filter((c): c is { icon: typeof Phone; label: string; href?: string } => c !== null);

  return (
    <footer className="on-dark relative overflow-hidden bg-forest-950 text-bone-100">
      {/* A light band, so it never merges with a dark closing section above. Its words and button follow the page. */}
      <ClosingBand />
      <ImigongoSeam />

      {/* ----------------------------------------------------- Directory */}
      <Container wide className="relative">
        <section id="newsletter" aria-labelledby="newsletter-title" className="grid gap-x-16 gap-y-7 border-b border-white/15 py-12 sm:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
          <div>
            <h2 id="newsletter-title" className="font-display text-title text-white">Letters from Rwanda</h2>
            <p className="mt-3 max-w-md leading-relaxed text-forest-100">New trips, Tembera i Wacu dates and stories from the road, by email.</p>
          </div>
          <NewsletterForm source="FOOTER" onDark />
        </section>
        <div className="grid gap-12 pb-10 pt-12 sm:pt-14 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-16">
          <div>
            <Logo tone="dark" className="h-12 lg:h-14" />
            <p className="mt-7 max-w-[46ch] text-base leading-relaxed text-forest-100">{site.description}</p>
            {contacts.length ? (
              <ul className="mt-5 text-[0.9375rem]">
                {contacts.map((c) => (
                  <li key={c.label} className="flex items-center gap-3">
                    <c.icon className="size-4 shrink-0 text-sun-400" aria-hidden />
                    {c.href ? (
                      <a href={c.href} className="inline-flex min-h-9 items-center max-sm:min-h-11 underline-offset-4 hover:underline">{c.label}</a>
                    ) : (
                      <span className="inline-flex min-h-9 items-center max-sm:min-h-11">{c.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
            {/* Only the networks the admin has filled in. */}
            {site.socials.length ? (
              <ul className="mt-3 flex flex-wrap gap-x-6" aria-label="Social media">
                {site.socials.map((link) => (
                  <li key={link.key}>
                    <a href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center max-sm:min-h-11 text-[0.9375rem] underline underline-offset-4 hover:text-sun-300">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

        <div className="grid grid-cols-2 content-start gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(footerNav).map(([heading, links]) => (
            <nav key={heading} aria-label={heading} className="max-sm:last:col-span-2">
              <h2 className="font-sans text-base font-semibold tracking-normal text-white">{heading}</h2>
              <ul className="mt-3 space-y-1 in-[nav:last-child]:max-sm:grid in-[nav:last-child]:max-sm:grid-cols-2 in-[nav:last-child]:max-sm:gap-x-6">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex min-h-8 items-center text-[0.9375rem] text-forest-100 underline-offset-4 hover:text-white hover:underline max-sm:min-h-9">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        </div>

        {/* The methods the checkout really runs (src/lib/urubuto-pay.ts). */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 py-5">
          <h2 className="font-sans text-sm font-medium tracking-normal text-white">We accept</h2>
          <AcceptedPayments />
          <p className="text-sm text-forest-300">Payments by UrubutoPay, Bank of Kigali Group</p>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/10 py-7 pb-24 text-xs text-forest-300 sm:flex-row sm:items-center sm:justify-between sm:pb-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p>
              © {new Date().getFullYear()} {site.legalName}. Made in Kigali.
            </p>
            <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1">
              {legalNav.map((link) => (
                <Link key={link.href} href={link.href} className="hover:text-white">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <CurrencyPicker credit={RATES_CREDIT} className="text-forest-200" />
        </div>
      </Container>
    </footer>
  );
}
