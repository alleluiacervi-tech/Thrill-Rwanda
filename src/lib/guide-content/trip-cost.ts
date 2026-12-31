import type { GuideContent } from "@/lib/guides";

export const tripCost: GuideContent = {
  slug: "rwanda-trip-cost",
  title: "What a trip to Rwanda costs: the official fees",
  kicker: "Planning the trip",
  description:
    "The fees every visitor to Rwanda pays whoever they book with: visa, gorilla permit, park entry, canopy walk and chimpanzee tracking, by visitor type, with sources.",
  group: "Planning the trip",
  photo: "film",
  answer:
    "Part of what a trip to Rwanda costs is set by the government and the parks, and is the same whoever you book with: a visa at {visa-on-arrival-single} unless your passport is exempt, a gorilla permit at {gorilla-permit-standard}, and park entry, which is {akagera-entry-international} a day in Akagera for international visitors. Rwandans and residents pay much less. Flights, transport, guides and places to stay come on top, and we price those in a written quote.",
  sections: [
    {
      heading: "The fixed fees, by visitor",
      blocks: [
        {
          table: {
            head: ["Fee, per adult", "International visitor", "Foreign resident", "Rwandan or EAC citizen"],
            rows: [
              ["Gorilla permit", "{gorilla-permit-standard}", "{gorilla-permit-promo-african}", "{gorilla-permit-promo-rwandan-eac}"],
              ["Golden monkey permit", "{golden-monkey-permit}", "See the Board's list", "{golden-monkey-permit-rwandan} for Rwandan citizens"],
              ["Akagera entry, a day or a night", "{akagera-entry-international}", "{akagera-entry-foreign-resident}", "{akagera-entry-citizen}"],
              ["Akagera boat trip", "{akagera-boat-trip}", "{akagera-boat-trip}", "{akagera-boat-trip}"],
              ["Nyungwe entry, one night", "{nyungwe-entry-international}", "{nyungwe-entry-resident}", "{nyungwe-entry-citizen}"],
              ["Nyungwe canopy walk", "{nyungwe-canopy-international}", "{nyungwe-canopy-resident}", "{nyungwe-canopy-citizen}"],
              ["Nyungwe chimpanzee tracking", "{nyungwe-chimp-international}", "{nyungwe-chimp-resident}", "{nyungwe-chimp-citizen}"],
            ],
          },
        },
        {
          p: "The lower gorilla permit rates run until {gorilla-permit-promo-rwandan-eac:until} and do not apply from {gorilla-promo-excluded-months}. Fees set in US dollars are shown in dollars, as the Rwanda Development Board and the parks publish them.",
        },
      ],
    },
    {
      heading: "Visa",
      blocks: [
        {
          p: "A single-entry visa on arrival costs {visa-on-arrival-single} and a multiple-entry visa {visa-multiple-entry}. Citizens of African Union, Commonwealth and Francophonie countries pay nothing for thirty days, and East African Community citizens nothing for up to six months. See [Rwanda visa on arrival](/guides/rwanda-visa-on-arrival).",
        },
      ],
    },
    {
      heading: "Tips",
      blocks: [
        {
          p: "Tipping is discretionary. As a rough guide, Visit Rwanda suggests {tip-guide-per-day} a day for a professional guide or driver and {tip-porter} for a trekking porter.",
        },
      ],
    },
    {
      heading: "Ways the fixed fees come down",
      blocks: [
        {
          list: [
            "From {gorilla-low-season-months}, {gorilla-low-season-discount} off the gorilla permit with two nights in Akagera or Nyungwe.",
            "In both Akagera and Nyungwe, the second and third nights of park entry cost {akagera-later-nights-discount} less.",
            "Children pay less for park entry, and the youngest enter free.",
          ],
        },
      ],
    },
    {
      heading: "What is not on this list",
      blocks: [
        {
          p: "Flights, transport between the parks, guides, meals and places to stay. Those depend on your dates and how you like to travel, and we do not publish a typical figure for them. Send our Kigali desk your dates and we reply with a written quote. For flights, [our fare pages](/flights) show what each route from Kigali has cost.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How much does it cost to see the gorillas in Rwanda?",
      a: "The permit is {gorilla-permit-standard} for a foreign visitor. Transport to the park, a porter if you want one and a night near the park are extra.",
    },
    {
      q: "What are the visa fees for Rwanda?",
      a: "{visa-on-arrival-single} for a single entry and {visa-multiple-entry} for multiple entries. Many nationalities pay nothing.",
    },
    {
      q: "Is Rwanda expensive to visit?",
      a: "The gorilla permit is the largest fixed cost. The other fees are far smaller: park entry starts at {nyungwe-entry-citizen} for citizens and {akagera-entry-foreign-resident} for foreign residents.",
    },
  ],
  sourceKeys: ["visa-waiver-au-commonwealth-francophonie", "visa-waiver-eac", "nyungwe-later-nights-discount"],
  bookable: [
    { href: "/enquire", label: "Ask for a written quote for your dates" },
    { href: "/tours", label: "Trips in Rwanda" },
    { href: "/flights", label: "Flights to and from Kigali" },
  ],
  related: ["rwanda-gorilla-permit-price", "akagera-national-park-entrance-fees", "nyungwe-canopy-walk-and-chimpanzee-trekking-prices"],
  published: "2026-12-10",
};
