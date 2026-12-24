import Link from "next/link";
import { CalendarClock, CarFront, Luggage, Plane, ReceiptText, UsersRound } from "lucide-react";
import Image from "next/image";

type Offer = {
  icon: typeof Plane;
  title: string;
  body: string;
  links: { href: string; label: string }[];
};

/** What the flight desk does besides selling the seat. Each one is a service the site really offers. */
function offers(formId: string): Offer[] {
  return [
    { icon: Plane, title: "Tickets", body: "One way, return or multi-city.", links: [{ href: `#${formId}`, label: "Search flights" }] },
    { icon: CalendarClock, title: "Date changes", body: "Priced first, then reissued.", links: [{ href: "/account/enquiries", label: "Your trips" }] },
    { icon: ReceiptText, title: "Refunds and name fixes", body: "Taken up with the airline for you.", links: [] },
    { icon: Luggage, title: "Bags and seats", body: "Extra bags, seats and assistance.", links: [] },
    { icon: UsersRound, title: "Groups and companies", body: "Class trips, delegations, team travel.", links: [{ href: "/groups", label: "Groups" }, { href: "/corporate", label: "Companies" }] },
    { icon: CarFront, title: "Airport pickup", body: "A driver waiting in Kigali.", links: [{ href: "/transfers", label: "Transfers" }] },
  ];
}

/** One cabin photograph flush to the edge, beside what the desk does: as the airline sites lay out their services. */
export function FlightOffer({ formId }: { formId: string }) {
  return (
    <section className="grid bg-white lg:grid-cols-[1fr_1.1fr]" aria-labelledby="flight-offer-title">
      <div className="photo-open relative min-h-[20rem] overflow-hidden sm:min-h-[28rem]">
        <Image
          src="/media/photos/rwandair-business-class.jpg"
          alt="A traveller in a RwandAir business class seat"
          fill
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="px-6 py-16 sm:px-14 sm:py-20 lg:px-20 lg:py-24">
        <h2 id="flight-offer-title" className="text-[clamp(2.5rem,1.6rem+3vw,4.25rem)] leading-[0.98]">
          More than a ticket
        </h2>
        <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">One desk in Kigali, before you fly and after.</p>
        <ul className="mt-10 grid border-t border-[var(--line)] sm:grid-cols-2">
          {offers(formId).map(({ icon: Icon, title, body, links }) => (
            <li key={title} className="flex gap-4 border-b border-[var(--line)] py-5 sm:odd:pr-6 sm:even:border-l sm:even:pl-6">
              <Icon className="mt-0.5 size-5 shrink-0 text-forest-700" aria-hidden />
              <div>
                <h3 className="text-lg leading-tight">{title}</h3>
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
