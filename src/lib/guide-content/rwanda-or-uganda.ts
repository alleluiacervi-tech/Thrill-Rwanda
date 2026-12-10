import type { GuideContent } from "@/lib/guides";

export const rwandaOrUganda: GuideContent = {
  slug: "rwanda-or-uganda-for-gorilla-trekking",
  title: "Rwanda or Uganda for gorilla trekking: prices and rules compared",
  kicker: "Rwanda permits tracker",
  description:
    "Gorilla permit prices, cheaper months and trekking rules in Rwanda and Uganda, set side by side from the Rwanda Development Board and the Uganda Wildlife Authority.",
  group: "Permits and park fees",
  photo: "volcanoes",
  answer:
    "A gorilla permit for a foreign visitor costs {gorilla-permit-standard} in Rwanda and {uganda-gorilla-permit} in Uganda. Both sell cheaper permits in some months: Uganda charges {uganda-gorilla-permit-low-season} in {uganda-low-season-months}, and Rwanda takes {gorilla-low-season-discount} off from {gorilla-low-season-months} for visitors who also stay in Akagera or Nyungwe. The rules on the trek are almost the same.",
  sections: [
    {
      heading: "Side by side",
      blocks: [
        {
          table: {
            head: ["", "Rwanda", "Uganda"],
            rows: [
              ["Permit, foreign visitor", "{gorilla-permit-standard}", "{uganda-gorilla-permit}"],
              [
                "Cheaper months",
                "{gorilla-low-season-discount} off from {gorilla-low-season-months}, with a stay in Akagera or Nyungwe",
                "{uganda-gorilla-permit-low-season} in {uganda-low-season-months}",
              ],
              ["Minimum age", "{gorilla-minimum-age}", "{uganda-gorilla-minimum-age}"],
              ["Visitors to each gorilla family", "{gorilla-group-size}", "{uganda-gorilla-group-size}"],
              ["Time with the gorillas", "One hour", "One hour"],
              ["Distance to keep", "{gorilla-distance}", "{uganda-gorilla-distance}"],
              ["Where", "Volcanoes National Park", "Bwindi Impenetrable and Mgahinga Gorilla National Parks"],
              ["Who sets the price", "Rwanda Development Board", "Uganda Wildlife Authority"],
            ],
          },
        },
      ],
    },
    {
      heading: "The cheaper months, compared",
      blocks: [
        {
          p: "Uganda's lower price needs nothing else: any permit for {uganda-low-season-months} costs {uganda-gorilla-permit-low-season}. The Uganda Wildlife Authority adds that low season permits cannot be moved to another date.",
        },
        {
          p: "Rwanda's discount has a condition. From {gorilla-low-season-months}, the permit is {gorilla-low-season-discount} cheaper only if the trip also includes two nights in Akagera or Nyungwe National Park, or one night in each, with one paid activity. How to claim it is in [How to book a gorilla permit in Rwanda](/guides/how-to-book-a-gorilla-permit-in-rwanda).",
        },
      ],
    },
    {
      heading: "If you live in Africa",
      blocks: [
        {
          p: "Rwanda has lower rates for Rwandan and East African Community citizens, at {gorilla-permit-promo-rwandan-eac}, and for African citizens and residents, at {gorilla-permit-promo-african}, until {gorilla-permit-promo-rwandan-eac:until} and not from {gorilla-promo-excluded-months}. Uganda has its own rates for foreign residents, other Africans and East African citizens, listed in the Authority's letter linked under Sources.",
        },
      ],
    },
    {
      heading: "Getting to the gorillas",
      blocks: [
        {
          p: "In Rwanda the drive from Kigali to Musanze, the town below Volcanoes National Park, takes {kigali-musanze-drive}, the Rwanda Development Board says. That is why a gorilla trek fits into a short trip from Kigali.",
        },
        {
          p: "We have not found an official drive time for Uganda's gorilla parks to quote, so we give none. Ask a Ugandan operator.",
        },
      ],
    },
    {
      heading: "How to choose",
      blocks: [
        {
          list: [
            "{gorilla-permit-standard:if}{uganda-gorilla-permit:if}For a foreign visitor, on the price of the permit alone, Uganda costs less in every month.",
            "On time, Musanze, the town below Rwanda's gorilla park, is {kigali-musanze-drive} by road from Kigali, where international flights land.",
            "On the trek itself, the two countries set the same age limit, group size and time with the gorillas.",
          ],
        },
        {
          p: "We plan trips in Rwanda. If you choose Rwanda, send our Kigali desk your dates.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "Is it cheaper to see gorillas in Rwanda or Uganda?",
      a: "Uganda. Its permit costs {uganda-gorilla-permit} for a foreign visitor, or {uganda-gorilla-permit-low-season} in {uganda-low-season-months}. Rwanda's costs {gorilla-permit-standard}, or {gorilla-low-season-discount} less from {gorilla-low-season-months} with a stay in another park.",
    },
    {
      q: "How much is a gorilla permit in Uganda?",
      a: "{uganda-gorilla-permit} for a foreign non-resident, the Uganda Wildlife Authority says, and {uganda-gorilla-permit-low-season} in {uganda-low-season-months}.",
    },
    {
      q: "Are the trekking rules different in Rwanda and Uganda?",
      a: "Barely. Both set a minimum age of {gorilla-minimum-age}, allow {gorilla-group-size} to each gorilla family and limit the visit to one hour. Rwanda asks visitors to keep {gorilla-distance} from the gorillas and Uganda {uganda-gorilla-distance}.",
    },
  ],
  sourceKeys: ["gorilla-viewing-time"],
  bookable: [
    { href: "/experiences", label: "Gorilla trips in Rwanda, planned by our Kigali desk" },
    { href: "/national-parks/volcanoes", label: "Volcanoes National Park and the trips that go there" },
    { href: "/flights", label: "Flights to and from Kigali" },
  ],
  related: ["rwanda-gorilla-permit-price", "how-to-book-a-gorilla-permit-in-rwanda", "how-many-days-in-rwanda"],
  published: "2026-12-10",
};
