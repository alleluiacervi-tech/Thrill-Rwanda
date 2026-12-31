import type { GuideContent } from "@/lib/guides";

export const howToBookGorillaPermit: GuideContent = {
  slug: "how-to-book-a-gorilla-permit-in-rwanda",
  title: "How to book a gorilla permit in Rwanda",
  kicker: "Rwanda permits tracker",
  description:
    "The steps to book a gorilla trekking permit with the Rwanda Development Board or through an operator: documents, deposit, the briefing time, refunds and the low season discount.",
  group: "Permits and park fees",
  photo: "volcanoes",
  answer:
    "You book a gorilla permit on the Rwanda Development Board's booking site, or through a tour operator, for a named person and a fixed date. It costs {gorilla-permit-standard} for foreign visitors. Only {gorilla-permits-per-day} are issued each day, so Visit Rwanda, the tourism board's site, recommends booking in advance.",
  sections: [
    {
      heading: "The steps",
      blocks: [
        {
          steps: [
            "Choose your date. The Board sells permits first come, first served, and they can be booked in advance.",
            "Find the rate that applies to you in [Rwanda gorilla permit price](/guides/rwanda-gorilla-permit-price). It depends on your citizenship and where you live.",
            "Apply on [the Board's booking site](https://visitrwandabookings.rdb.rw/rdbportal/mountain-gorilla-tracking) with each trekker's full name, passport, email and phone number, and upload the documents your rate asks for.",
            "Pay online. The Board issues the permit as soon as the application is complete, and does not take cash at the park.",
            "On the day, be at the park headquarters in Kinigi for the briefing at {gorilla-briefing-time}.",
          ],
        },
        {
          p: "If you are unsure which documents you need, the Board asks you to email them to its reservation office before you apply. The address is on its booking page.",
        },
      ],
    },
    {
      heading: "Booking through a tour operator",
      blocks: [
        {
          p: "An operator can hold a date before the full fee is paid. The Board's advance booking page says operators pay at least {gorilla-advance-deposit} of the fee to book, and the rest no later than {gorilla-balance-deadline} before the trek.",
        },
        {
          p: "Our Kigali desk books the permit as part of a trip, with the drive to Kinigi and a stay near the park. Tell us your dates and your residency.",
        },
      ],
    },
    {
      heading: "Rules on the day",
      blocks: [
        {
          list: [
            "Trekkers must be at least {gorilla-minimum-age} old.",
            "Each gorilla family is visited by no more than {gorilla-group-size}.",
            "Time with the gorillas is limited to {gorilla-viewing-time}.",
            "Keep {gorilla-distance} from the gorillas.",
            "You may be refused entry if you have a cold, flu or another contagious illness.",
            "The walk to the gorillas takes {gorilla-trek-length}, depending on the family you are given.",
            "Photographs are allowed, without flash.",
            "Porters can be hired at the start to carry a daypack.",
          ],
        },
      ],
    },
    {
      heading: "Getting to Kinigi",
      blocks: [
        {
          p: "The Board gives the drive from Kigali to Musanze as {kigali-musanze-drive}. The park headquarters in Kinigi are {musanze-kinigi-distance} beyond Musanze. With the briefing at {gorilla-briefing-time}, plan to sleep near the park the night before.",
        },
      ],
    },
    {
      heading: "If the gorillas are not found, or your plans change",
      blocks: [
        {
          list: [
            "If a gorilla family moves and you cannot track at all that day, the Board offers another day or a full refund.",
            "If you track for the whole day and do not reach a family, it refunds {gorilla-refund-no-contact} of the fee.",
            "It gives no refund for a late arrival, a delayed flight, absence or a cancelled trip.",
            "A permit not used on its date expires.",
          ],
        },
      ],
    },
    {
      heading: "The low season discount",
      blocks: [
        {
          p: "From {gorilla-low-season-months} the Board takes {gorilla-low-season-discount} off a gorilla permit if the same trip includes two nights in Akagera or Nyungwe National Park, or one night in each on consecutive days. It asks for the hotel's payment receipt and proof of one paid activity there. Each stay earns one discounted permit per person.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How far in advance should I book a gorilla permit in Rwanda?",
      a: "The Board sets no deadline. It sells permits first come, first served, and Visit Rwanda notes that only {gorilla-permits-per-day} are issued each day, so it recommends booking in advance.",
    },
    {
      q: "Can I pay for a gorilla permit at the park?",
      a: "Not in cash: the Board says cash payment at the park is not permitted. Book online or through an operator before you travel.",
    },
    {
      q: "Can children go gorilla trekking in Rwanda?",
      a: "From {gorilla-minimum-age}. Golden monkey tracking in the same park is open from {golden-monkey-minimum-age}.",
    },
  ],
  bookable: [
    { href: "/experiences", label: "Gorilla trips planned by our Kigali desk" },
    { href: "/national-parks/volcanoes", label: "Volcanoes National Park and the trips that go there" },
    { href: "/enquire", label: "Send us your dates" },
  ],
  related: ["rwanda-gorilla-permit-price", "rwanda-or-uganda-for-gorilla-trekking", "what-to-wear-in-rwanda"],
  published: "2026-12-10",
};
