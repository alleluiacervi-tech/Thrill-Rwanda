import type { GuideContent } from "@/lib/guides";

export const akageraFees: GuideContent = {
  slug: "akagera-national-park-entrance-fees",
  title: "Akagera National Park entrance fees",
  kicker: "Rwanda park fees",
  description:
    "What it costs to enter Akagera National Park as a Rwandan, a resident or an international visitor, with vehicle, guide, boat trip and night drive prices from the park's own list.",
  group: "Permits and park fees",
  photo: "film",
  answer:
    "Entry to Akagera National Park costs {akagera-entry-citizen} for Rwandan and East African Community citizens, {akagera-entry-foreign-resident} for foreign residents of Rwanda and the EAC, and {akagera-entry-international} for international visitors, for one day or one night. The fee includes a self-drive permit. From the park's own price list, checked {akagera-entry-citizen:date}.",
  sections: [
    {
      heading: "Entry fees",
      blocks: [
        {
          table: {
            head: ["Visitor", "Adult, one day or night", "Child, six to twelve"],
            rows: [
              ["Rwandan and EAC citizens", "{akagera-entry-citizen}", "{akagera-entry-citizen-child}"],
              ["Foreign residents of Rwanda and the EAC", "{akagera-entry-foreign-resident}", "{akagera-entry-foreign-resident-child}"],
              ["African citizens from outside the EAC", "{akagera-entry-african}", "See the park's list"],
              ["International visitors", "{akagera-entry-international}", "{akagera-entry-international-child}"],
            ],
          },
        },
        {
          list: [
            "Children aged {akagera-free-age} or under enter free. From {akagera-adult-age}, children pay the adult rate.",
            "The second and third nights cost {akagera-later-nights-discount} less, and further nights are free for up to a week.",
            "Visitors who sleep outside the park pay the entry fee for each day they enter.",
            "Bring proof of residency. Without it the park may charge the international rate.",
          ],
        },
      ],
    },
    {
      heading: "What else you may pay",
      blocks: [
        {
          table: {
            head: ["Item", "Price"],
            rows: [
              ["Vehicle fee, for a car or minibus registered in Rwanda or the EAC", "{akagera-vehicle-fee}"],
              ["Park guide in your own vehicle, half day", "{akagera-guide-half-day}"],
              ["Park guide in your own vehicle, full day", "{akagera-guide-full-day}"],
              ["Boat trip on Lake Ihema, scheduled, morning or day, per adult", "{akagera-boat-trip}"],
              ["Sunset boat trip, scheduled, per adult", "{akagera-boat-trip-sunset}"],
              ["Night drive run by the park, per adult", "{akagera-night-drive}"],
              ["The park's safari vehicle with driver and guide, half day, for up to seven people", "{akagera-game-drive-half-day}"],
              ["The same vehicle for a full day", "{akagera-game-drive-full-day}"],
            ],
          },
        },
        {
          p: "These are on top of the entry fee. The park's list has lower activity prices for children and the fees for camping, fishing and private boats.",
        },
      ],
    },
    {
      heading: "How to pay and whether to book",
      blocks: [
        {
          p: "The park is cashless. It takes {akagera-payment}, and says payment can be made in francs or in dollars.",
        },
        {
          p: "A self-drive day visit needs no booking: you register and pay at reception. Boat trips and night drives have limited seats, and to hold a place for a set time the park asks for a deposit of at least {akagera-activity-deposit}.",
        },
      ],
    },
    {
      heading: "Getting there",
      blocks: [
        {
          p: "The park gives the distance from Kigali as about {kigali-akagera-distance} and the drive as {kigali-akagera-drive}. Its visitor centre is open every day from {akagera-visitor-centre-hours}.",
        },
        {
          p: "The park is explored by vehicle and does not run transfers from Kigali. It says public transport stops short of the gate and that motorbike taxis may not enter, so come with a vehicle of your own, with a driver or on a tour.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How much is Akagera National Park for Rwandans?",
      a: "{akagera-entry-citizen} for an adult and {akagera-entry-citizen-child} for a child of six to twelve, for one day or one night. Citizens of other East African Community countries pay the same.",
    },
    {
      q: "Can I pay for Akagera with MoMo?",
      a: "Yes. The park is cashless and lists these ways to pay: {akagera-payment}.",
    },
    {
      q: "Do I need a guide in Akagera?",
      a: "Not in a car: the entry fee includes a self-drive permit, and a park guide is optional at {akagera-guide-half-day} for half a day or {akagera-guide-full-day} for a full day. The park says every bus and minibus must take a guide.",
    },
    {
      q: "Is Akagera a day trip from Kigali?",
      a: "It can be. The park puts the drive at {kigali-akagera-drive} each way, and day visitors pay the same entry fee as visitors who stay one night.",
    },
  ],
  sourceKeys: ["akagera-booking"],
  bookable: [
    { href: "/national-parks/akagera", label: "Akagera National Park and the trips that go there" },
    { href: "/tembera-iwacu", label: "Tembera i Wacu: dated trips for residents" },
    { href: "/enquire", label: "Ask for a private safari" },
  ],
  related: ["nyungwe-canopy-walk-and-chimpanzee-trekking-prices", "rwanda-trip-cost", "what-to-wear-in-rwanda"],
  published: "2026-12-10",
};
