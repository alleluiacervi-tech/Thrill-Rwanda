import Link from "next/link";
import Image from "next/image";

type Offer = {
  title: string;
  body: string;
  links: { href: string; label: string }[];
};

/** What the flight desk does besides selling the seat. Each one is a service the site really offers. */
function offers(formId: string): Offer[] {
  return [
    { title: "Tickets", body: "One way, return or multi-city.", links: [{ href: `#${formId}`, label: "Search flights" }] },
    { title: "Date changes", body: "Priced first, then reissued.", links: [{ href: "/account/enquiries", label: "Your trips" }] },
    { title: "Refunds and name fixes", body: "Taken up with the airline for you.", links: [] },
    { title: "Bags and seats", body: "Extra bags, seats and assistance.", links: [] },
    { title: "Groups and companies", body: "Class trips, delegations, team travel.", links: [{ href: "/groups", label: "Groups" }, { href: "/corporate", label: "Companies" }] },
    { title: "Airport pickup", body: "A driver waiting in Kigali.", links: [{ href: "/transfers", label: "Transfers" }] },
  ];
}

/** One cabin photograph flush to the edge, beside what the desk does: as the airline sites lay out their services. */
export function FlightOffer({ formId }: { formId: string }) {
  return (
    <section className="grid lg:grid-cols-[1fr_1.1fr]" aria-labelledby="flight-offer-title">
      <div className="relative min-h-[20rem] overflow-hidden sm:min-h-[28rem]">
        <Image
          src="/media/photos/rwandair-airborne.jpg"
          alt="A RwandAir aircraft taking off from Kigali"
          fill
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="px-5 py-14 sm:px-8 lg:px-16 lg:py-16 xl:px-24">
        <h2 id="flight-offer-title" className="text-title">
          More than a ticket
        </h2>
        <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">One desk in Kigali, before you fly and after.</p>
        <ul className="mt-8 grid border-t border-[var(--line)] sm:grid-cols-2">
          {offers(formId).map(({ title, body, links }) => (
            <li key={title} className="border-b border-[var(--line)] py-5 sm:odd:pr-6 sm:even:border-l sm:even:pl-6">
              <div>
                <h3 className="text-[1.375rem] font-light leading-tight">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">{body}</p>
                {links.length > 0 ? (
                  <p className="mt-2 flex gap-4 text-sm font-semibold">
                    {links.map((link) => (
                      <Link key={link.href} href={link.href} className="text-forest-800 underline underline-offset-4 hover:text-forest-950">
                        {link.label}
                      </Link>
                    ))}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
