import Link from "next/link";
import { CalendarClock, CarFront, Luggage, Plane, ReceiptText, UsersRound } from "lucide-react";
import { Container } from "@/components/ui/primitives";
import { CabinReveal } from "./flight-cabin-reveal";
import s from "./flight-offer.module.css";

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

export function FlightOffer({ formId }: { formId: string }) {
  return (
    <section className={s.section} aria-labelledby="flight-offer-title">
      <Container wide className={s.layout}>
        <div className={s.head}>
          <h2 id="flight-offer-title" className={s.title}>More than a ticket</h2>
          <p className={s.lede}>
            One desk in Kigali, before you fly and after.
          </p>
        </div>
        <div className={s.media}>
          <CabinReveal />
        </div>
        <div className={s.copy}>
          <ul className={s.list}>
            {offers(formId).map(({ icon: Icon, title, body, links }) => (
              <li key={title} className={s.item}>
                <span className={s.icon} aria-hidden><Icon /></span>
                <div>
                  <h3 className={s.itemTitle}>{title}</h3>
                  <p className={s.itemBody}>{body}</p>
                  {links.length > 0 && (
                    <p className={s.links}>
                      {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
