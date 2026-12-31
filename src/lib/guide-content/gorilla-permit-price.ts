import type { GuideContent } from "@/lib/guides";

export const gorillaPermitPrice: GuideContent = {
  slug: "rwanda-gorilla-permit-price",
  title: "Rwanda gorilla permit price",
  kicker: "Rwanda permits tracker",
  description:
    "What a gorilla trekking permit in Volcanoes National Park costs for foreign visitors, residents, Africans and Rwandans, with the official source and the day we checked it.",
  group: "Permits and park fees",
  photo: "volcanoes",
  answer:
    "A gorilla trekking permit in Rwanda's Volcanoes National Park costs {gorilla-permit-standard} for most visitors. Until {gorilla-permit-promo-rwandan-eac:until}, Rwandan and EAC citizens pay {gorilla-permit-promo-rwandan-eac} and African citizens and residents pay {gorilla-permit-promo-african}, except from {gorilla-promo-excluded-months}. Checked {gorilla-permit-standard:date} against the Rwanda Development Board's booking site.",
  tableKeys: ["gorilla-permit-standard", "gorilla-permit-promo-african", "gorilla-permit-promo-rwandan-eac"],
  sections: [
    {
      heading: "Which rate applies to you",
      blocks: [
        {
          table: {
            head: ["You are", "You pay", "What to show"],
            rows: [
              ["A foreign visitor", "{gorilla-permit-standard}, all year", "Your passport"],
              [
                "A foreign resident of Rwanda, an African citizen, or a foreign resident of another African country",
                "{gorilla-permit-promo-african}, outside {gorilla-promo-excluded-months}",
                "A passport and a resident ID, diplomatic card or a visa covering at least four consecutive months",
              ],
              [
                "A Rwandan or East African Community citizen",
                "{gorilla-permit-promo-rwandan-eac}, outside {gorilla-promo-excluded-months}",
                "A national ID, a passport or a birth certificate",
              ],
            ],
          },
        },
        {
          p: "The Board checks documents at the park gate. It says a visitor who applied under the wrong rate, or with a false or expired ID or visa, will be refused entry even with a paid permit.",
        },
      ],
    },
    {
      heading: "What the permit covers",
      blocks: [
        {
          p: "One trek, on the day the permit names, to one habituated gorilla family, and {gorilla-viewing-time} with them. No more than {gorilla-group-size} go to each family, and every trekker must be at least {gorilla-minimum-age} old.",
        },
        {
          p: "Transport to the park, a place to stay, porters and tips are not part of the permit.",
        },
      ],
    },
    {
      heading: "Paying less from November to May",
      blocks: [
        {
          p: "From {gorilla-low-season-months} the Board takes {gorilla-low-season-discount} off a gorilla permit for visitors who also spend two nights in Akagera or Nyungwe National Park, or one night in each, and pay for one activity there. The steps are in [How to book a gorilla permit in Rwanda](/guides/how-to-book-a-gorilla-permit-in-rwanda).",
        },
      ],
    },
    {
      heading: "Next year's rates",
      blocks: [
        {
          p: "The promotional rates end on {gorilla-permit-promo-rwandan-eac:until}. When we last checked, on {gorilla-permit-standard:date}, the Board had not published a new tariff. This page changes the day one is published, and the change is logged on [What changed](/updates).",
        },
      ],
    },
    {
      heading: "Booking a gorilla trek with us",
      blocks: [
        {
          p: "Tell our Kigali desk your dates and your residency, since the permit price depends on it, and we plan the trip around a permit for your day: transport to Kinigi, a stay near the park and the rest of your time in Rwanda.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How much is gorilla trekking in Rwanda for Rwandans?",
      a: "{gorilla-permit-promo-rwandan-eac} for Rwandan and East African Community citizens until {gorilla-permit-promo-rwandan-eac:until}, except from {gorilla-promo-excluded-months}, when the standard {gorilla-permit-standard} applies.",
    },
    {
      q: "What is the minimum age for gorilla trekking in Rwanda?",
      a: "{gorilla-minimum-age}, the Rwanda Development Board says.",
    },
    {
      q: "Why does the permit cost so much?",
      a: "Visit Rwanda, the tourism board's site, gives two facts behind the price: only {gorilla-permits-per-day} are issued each day, and {gorilla-community-share} of the revenue from permits goes to communities around the park for schools, health centres and roads.",
    },
    {
      q: "Is a gorilla permit refunded if I do not see gorillas?",
      a: "The Board refunds {gorilla-refund-no-contact} of the fee to visitors who track for the whole day without finding a gorilla family. It gives no refund for a late arrival, a delayed flight or a cancelled trip.",
    },
  ],
  bookable: [
    { href: "/experiences", label: "Gorilla trips planned by our Kigali desk" },
    { href: "/tembera-iwacu", label: "Tembera i Wacu: all-inclusive trips for residents" },
    { href: "/flights", label: "Flights to Kigali" },
  ],
  related: ["how-to-book-a-gorilla-permit-in-rwanda", "rwanda-or-uganda-for-gorilla-trekking", "best-time-to-visit-rwanda"],
  published: "2026-12-06",
};
