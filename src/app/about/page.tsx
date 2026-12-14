import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, PageHero } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { getSite } from "@/lib/settings";
import { withSharing } from "@/lib/seo";
import { company } from "@/lib/site";
import { Partners } from "@/components/home/partners";

const registeredYear = company.registeredOn.slice(0, 4);

export const metadata: Metadata = withSharing({
  title: "About us: Rwanda's own travel desk in Kigali",
  description: `${company.registeredName}, registered in Kigali in ${registeredYear}: trips across Rwanda, air tickets from Kigali, events and group travel, from one desk with written prices.`,
  alternates: { canonical: "/about" },
}, "kigali");

/**
 * Who we are (brief §9.7): the registered company, what the desk does, how it
 * is paid and how to reach it. The licence and ticketing lines appear once
 * they are set in Admin → Settings; staff profiles once people agree to them.
 */
export default async function Page() {
  const site = await getSite();
  return (
    <PageShell>
      <PageHero
        eyebrow={`About ${site.name}`}
        title="Rwanda's own travel desk, in Kigali"
        lede="Air tickets priced in francs, trips across Rwanda, events and group travel. One desk, written prices, real people on WhatsApp."
        crumbs={[{ label: "About" }]}
      />
      <Container className="max-w-3xl space-y-10 py-16">
        <section>
          <h2 className="text-2xl">Who we are</h2>
          <p className="mt-4">
            {company.registeredName} is a Rwandan company, registered with the Office of the Registrar General in {registeredYear}{" "}
            (company code {company.companyCode}). Our desk in Kigali plans trips across the country, sells air tickets from Kigali,
            and organises conferences, weddings and group travel.
          </p>
          {site.trust.licence || site.trust.ticketing ? (
            <ul className="mt-4 space-y-1">
              {site.trust.licence ? <li>RDB Tourism Operating Licence {site.trust.licence}</li> : null}
              {site.trust.ticketing ? <li>Air tickets issued through {site.trust.ticketing}</li> : null}
            </ul>
          ) : null}
        </section>

        <section>
          <h2 className="text-2xl">What we do</h2>
          <ul className="mt-4 space-y-2">
            <li>
              <Link href="/experiences" className="font-semibold underline underline-offset-4">Trips across Rwanda</Link>: gorillas,
              Akagera, Nyungwe and Lake Kivu, planned around your dates.
            </li>
            <li>
              <Link href="/tembera-iwacu" className="font-semibold underline underline-offset-4">Tembera i Wacu</Link>: all-inclusive
              editions for people who live in Rwanda and East Africa.
            </li>
            <li>
              <Link href="/flights" className="font-semibold underline underline-offset-4">Air tickets from Kigali</Link>, with our
              own daily fare checks on{" "}
              <Link href="/flights/cheap-flights-from-kigali" className="underline underline-offset-4">every route we sell</Link>.
            </li>
            <li>
              <Link href="/venues" className="font-semibold underline underline-offset-4">Conferences and events</Link>, with a
              directory of Kigali venues and their capacities, and{" "}
              <Link href="/groups" className="underline underline-offset-4">group and school travel</Link>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl">Who does what</h2>
          <p className="mt-4">
            We plan, quote and look after your request from Kigali. Others deliver the parts they run, and we say who before you pay.
          </p>
          <ul className="mt-4 space-y-2">
            <li>
              <span className="font-semibold">Trips and tours:</span> a named operator runs each trip. The trip page and your written
              quote say who.
            </li>
            <li>
              <span className="font-semibold">Air tickets:</span> we price and sell the ticket; the airline flies you.
            </li>
            <li>
              <span className="font-semibold">Stays, car hire and transfers:</span> arranged with the hotels, lodges and drivers, who
              confirm their part in writing.
            </li>
            <li>
              <span className="font-semibold">Events, weddings and groups:</span> our desk coordinates; venues and suppliers deliver
              their part.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl">How we work</h2>
          <p className="mt-4">
            Share your plans with the desk. We check supplier options and send the scope, price and conditions in writing before you
            decide; nothing is charged until you accept. Your reference connects the request, the accepted quote, the payment and the
            supplier confirmations, so anyone on the desk can pick up where a colleague left off.
          </p>
        </section>

        <section>
          <h2 className="text-2xl">How we are paid</h2>
          <p className="mt-4">
            On air tickets, our service fee is included in the fare you see before you pay. For trips and events, the written quote
            is the price: it lists what is included and what is not.
          </p>
        </section>

        <section>
          <h2 className="text-2xl">Find us</h2>
          <ul className="mt-4 space-y-1">
            <li>{site.contact.address}</li>
            <li>
              <a href={site.contact.phoneHref} className="underline underline-offset-4">{site.contact.phone}</a> (phone and{" "}
              <a href={site.contact.whatsapp} className="underline underline-offset-4">WhatsApp</a>)
            </li>
            <li>
              <a href={`mailto:${site.contact.email}`} className="underline underline-offset-4">{site.contact.email}</a>
            </li>
            {site.contact.hours ? <li>{site.contact.hours}</li> : null}
          </ul>
        </section>

        <Partners className="border-t-0" />

        <div className="flex flex-wrap gap-4">
          <Button href="/enquire">Share your plans</Button>
          <Button href="/how-it-works" variant="outline">
            How it works
          </Button>
        </div>
      </Container>
    </PageShell>
  );
}
