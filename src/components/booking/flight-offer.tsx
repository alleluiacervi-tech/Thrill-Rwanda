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

/** Everything the flight desk does besides selling the seat. Each line is a service the site really offers. */
function offers(formId: string, online: boolean): Offer[] {
  return [
    {
      icon: Plane,
      title: "Tickets on any route",
      body: online
        ? "One way, return or several cities. Book a live fare here, or ask the desk to find one for you."
        : "One way, return or several cities. Send your route and the desk finds the fares for your dates.",
      links: [{ href: `#${formId}`, label: "Search flights" }],
    },
    {
      icon: CalendarClock,
      title: "Date changes",
      body: "Staying longer? Ask from your trip page. We get the airline's price first, and reissue your ticket once you approve it.",
      links: [{ href: "/account/enquiries", label: "Open your trips" }],
    },
    {
      icon: ReceiptText,
      title: "Name fixes, cancellations and refunds",
      body: "We take them up with the airline and tell you any charge before anything is done.",
      links: [],
    },
    {
      icon: Luggage,
      title: "Bags, seats and assistance",
      body: "Extra baggage, a seat together or wheelchair help at the airport, asked for you when you book.",
      links: [],
    },
    {
      icon: UsersRound,
      title: "Groups, schools and companies",
      body: "A class trip or a delegation planned as one journey, and one account for a company's travel.",
      links: [{ href: "/groups", label: "Group travel" }, { href: "/corporate", label: "Company travel" }],
    },
    {
      icon: CarFront,
      title: "A pickup when you land",
      body: "A driver waiting at Kigali International Airport, added to the same booking.",
      links: [{ href: "/transfers", label: "Airport transfers" }],
    },
  ];
}

export function FlightOffer({ formId, online }: { formId: string; online: boolean }) {
  return (
    <section className={s.section} aria-labelledby="flight-offer-title">
      <Container wide className={s.layout}>
        <div className={s.head}>
          <h2 id="flight-offer-title" className={s.title}>More than a ticket</h2>
          <p className={s.lede}>
            We book the seat, then stay with the trip. Everything here is handled by the same desk in Kigali, before you fly and after.
          </p>
        </div>
        <div className={s.media}>
          <CabinReveal />
        </div>
        <div className={s.copy}>
          <ul className={s.list}>
            {offers(formId, online).map(({ icon: Icon, title, body, links }) => (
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
