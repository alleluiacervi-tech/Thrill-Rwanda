import { CalendarClock, CarFront, Luggage, Plane, ReceiptText, UsersRound } from "lucide-react";
import { RevealOffer, type OfferItem } from "@/components/journey/reveal-offer";

/** What the flight desk does besides selling the seat. Each one is a service the site really offers. */
function offers(formId: string): OfferItem[] {
  return [
    { icon: Plane, title: "Tickets", body: "One way, return or multi-city.", links: [{ href: `#${formId}`, label: "Search flights" }] },
    { icon: CalendarClock, title: "Date changes", body: "Priced first, then reissued.", links: [{ href: "/account/enquiries", label: "Your trips" }] },
    { icon: ReceiptText, title: "Refunds and name fixes", body: "Taken up with the airline for you." },
    { icon: Luggage, title: "Bags and seats", body: "Extra bags, seats and assistance." },
    { icon: UsersRound, title: "Groups and companies", body: "Class trips, delegations, team travel.", links: [{ href: "/groups", label: "Groups" }, { href: "/corporate", label: "Companies" }] },
    { icon: CarFront, title: "Airport pickup", body: "A driver waiting in Kigali.", links: [{ href: "/transfers", label: "Transfers" }] },
  ];
}

export function FlightOffer({ formId }: { formId: string }) {
  return (
    <RevealOffer
      id="flight-offer-title"
      title="More than a ticket"
      lede="One desk in Kigali, before you fly and after."
      items={offers(formId)}
      main={{ src: "/media/photos/rwandair-economy-cabin.jpg", alt: "The economy cabin of a RwandAir aircraft, with imigongo patterns on the walls and a mountain gorilla on every seat screen" }}
      inset={{ src: "/media/photos/rwandair-business-class.jpg", alt: "A traveller reading the in-flight magazine in a RwandAir business class seat", position: "38% 50%" }}
      caption="On board RwandAir"
    />
  );
}
