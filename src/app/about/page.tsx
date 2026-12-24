import type { Metadata } from "next";
import { licenceUrl, photoCredits } from "@/lib/photo-credits";
import { PageActions } from "@/components/layout/page-actions";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { getSite } from "@/lib/settings";
import { withSharing } from "@/lib/seo";
import { company } from "@/lib/site";
import { FlushTiles } from "@/components/journey/flush-tiles";
import { Answers, Half } from "@/components/journey/sections";
import { Partners } from "@/components/home/partners";

const registeredYear = company.registeredOn.slice(0, 4);

export const metadata: Metadata = withSharing({
  title: "About us: Rwanda's own travel desk in Kigali",
  description: `${company.registeredName}, registered in Kigali in ${registeredYear}: trips across Rwanda, air tickets from Kigali, events and group travel, from one desk with written prices.`,
  alternates: { canonical: "/about" },
}, "kigali");

const link = "underline underline-offset-4";

/**
 * Who we are (brief §9.7): the registered company, what the desk does, how it
 * is paid and how to reach it. The licence and ticketing lines appear once
 * they are set in Admin → Settings; staff profiles once people agree to them.
 */
export default async function Page() {
  const site = await getSite();
  return (
    <PageShell overHero>
      <PageHero
        title="Rwanda's own travel desk, in Kigali"
        lede="Trips across Rwanda, air tickets priced in francs, events and group travel. One desk, written prices, real people on WhatsApp."
        crumbs={[{ label: "About" }]}
        image="/media/photos/kigali-evening.jpg"
      />

      <section className="py-20 sm:py-28">
        <Container wide>
          <p className="max-w-[26ch] font-display text-[clamp(1.875rem,1.2rem+2.6vw,3.5rem)] font-light leading-[1.12] tracking-[-0.015em] sm:max-w-[30ch]">
            We live here. We plan your trip, price your ticket and stay on the phone until you are home.
          </p>
          <div className="mt-10 grid max-w-4xl gap-x-16 gap-y-6 leading-relaxed text-[var(--ink-muted)] sm:grid-cols-2">
            <p>
              {company.registeredName} is a Rwandan company, registered with the Office of the Registrar General in{" "}
              {registeredYear} (company code {company.companyCode}).
            </p>
            {site.trust.licence || site.trust.ticketing ? (
              <ul className="space-y-1">
                {site.trust.licence ? <li>RDB Tourism Operating Licence {site.trust.licence}</li> : null}
                {site.trust.ticketing ? <li>Air tickets issued through {site.trust.ticketing}</li> : null}
              </ul>
            ) : (
              <p>Our desk is in Kigali. You can call it, write to it or message it on WhatsApp, and a person answers.</p>
            )}
          </div>
        </Container>
      </section>

      <FlushTiles
        tiles={[
          { title: "Trips", label: "Gorillas, savannah, forest and lake", href: "/experiences", image: "/media/photos/gorilla-bamboo.jpg" },
          { title: "Air tickets", label: "From Kigali, checked every day", href: "/flights", image: "/media/photos/rwandair-airborne.jpg" },
          { title: "Tembera i Wacu", label: "Group trips for people who live here", href: "/tembera-iwacu", image: "/media/photos/intore-dancers.jpg" },
          { title: "Events", label: "Conferences, weddings and groups", href: "/events-business", image: "/media/photos/kigali-convention-centre.jpg" },
        ]}
      />

      <Answers
        title="Who does what"
        lede="We plan, quote and look after your request. Others deliver the parts they run, and we say who before you pay."
        items={[
          { title: "Trips and tours", body: "A named operator runs each trip. The trip page and your written quote say who." },
          { title: "Air tickets", body: "We price and sell the ticket; the airline flies you. Our service fee is included in the fare you see before you pay." },
          { title: "Stays, cars and transfers", body: "Arranged with the hotels, lodges and drivers, who confirm their part in writing." },
          { title: "Events, weddings and groups", body: "Our desk coordinates; venues and suppliers deliver their part." },
          { title: "What you pay", body: "The written quote is the price. It lists what is included and what is not, and nothing is charged until you accept it." },
        ]}
      />

      <Half title="Talk to us" image="/media/photos/kigali-centre-night.jpg" imageAlt="The centre of Kigali at night, seen from above">
        <ul className="mt-6 space-y-2 text-[1.125rem] leading-relaxed">
          <li>
            <a href={site.contact.phoneHref} className={link}>{site.contact.phone}</a>, by phone or on{" "}
            <a href={site.contact.whatsapp} className={link}>WhatsApp</a>
          </li>
          <li>
            <a href={`mailto:${site.contact.email}`} className={link}>{site.contact.email}</a>
          </li>
          <li className="text-[var(--ink-muted)]">{site.contact.address}</li>
          {site.contact.hours ? <li className="text-[var(--ink-muted)]">{site.contact.hours}</li> : null}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <PageActions second={false} />
          <Button href="/how-it-works" variant="outline" size="lg">How it works</Button>
        </div>
      </Half>

      <Partners className="border-t-0" />

      <section id="photo-credits" className="scroll-mt-24 border-t border-[var(--line)] py-14 sm:py-20">
        <Container wide className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <h2 className="text-display-sm">Photo credits</h2>
            <p className="mt-4 max-w-md leading-relaxed text-[var(--ink-muted)]">
              These photographers share their work under a Creative Commons licence. We show it resized and cropped to fit the page.
            </p>
          </div>
          <ul className="border-t border-[var(--line-strong)]">
            {photoCredits.map((credit) => (
              <li key={credit.src} className="grid gap-1 border-b border-[var(--line)] py-4 sm:grid-cols-2 sm:gap-6">
                <a href={credit.page} rel="noopener" className="font-medium underline underline-offset-4">{credit.shows}</a>
                <span className="text-[var(--ink-muted)]">
                  {credit.by}, <a href={licenceUrl(credit)} rel="license noopener" className="underline underline-offset-4">{credit.licence}</a>
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </PageShell>
  );
}
