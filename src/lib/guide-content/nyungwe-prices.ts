import type { GuideContent } from "@/lib/guides";

export const nyungwePrices: GuideContent = {
  slug: "nyungwe-canopy-walk-and-chimpanzee-trekking-prices",
  title: "Nyungwe canopy walk and chimpanzee trekking prices",
  kicker: "Rwanda park fees",
  description:
    "Prices for the Nyungwe canopy walk, chimpanzee tracking and park entry for Rwandans, residents and international visitors, from Nyungwe National Park's own price list.",
  group: "Permits and park fees",
  photo: "volcanoes",
  answer:
    "The canopy walk in Nyungwe National Park costs {nyungwe-canopy-citizen} for Rwandan and East African Community citizens, {nyungwe-canopy-resident} for international visitors who live in Rwanda or the EAC, and {nyungwe-canopy-international} for other visitors, guide included. Chimpanzee tracking costs {nyungwe-chimp-citizen}, {nyungwe-chimp-resident} and {nyungwe-chimp-international}. Park entry is charged as well. From the park's price list, checked {nyungwe-canopy-citizen:date}.",
  sections: [
    {
      heading: "Prices by visitor",
      blocks: [
        {
          table: {
            head: ["Visitor", "Park entry, one night", "Canopy walk", "Chimpanzee tracking"],
            rows: [
              ["Rwandan and EAC citizens", "{nyungwe-entry-citizen}", "{nyungwe-canopy-citizen}", "{nyungwe-chimp-citizen}"],
              ["Residents of Rwanda and the EAC", "{nyungwe-entry-resident}", "{nyungwe-canopy-resident}", "{nyungwe-chimp-resident}"],
              ["International visitors", "{nyungwe-entry-international}", "{nyungwe-canopy-international}", "{nyungwe-chimp-international}"],
            ],
          },
        },
        {
          list: [
            "Every visitor pays the entry fee, for a day visit or a night. It covers the nature trails, including the waterfalls, except trails longer than a day.",
            "The canopy walk and chimpanzee tracking are extra activities, each with its own fee, and the price includes a guide.",
            "The second and third nights of entry cost {nyungwe-later-nights-discount} less, and further nights are free for up to a week.",
            "African citizens from outside East Africa pay the resident entry fee and the international prices for the canopy walk and chimpanzee tracking.",
            "Children have their own entry rates in the park's list.",
          ],
        },
      ],
    },
    {
      heading: "The canopy walk",
      blocks: [
        {
          p: "The walkway is a suspension bridge {canopy-walkway-length} long and {canopy-walkway-height} above the ground, Visit Rwanda says. It is reached on a guided walk, {canopy-walkway-start}. The park takes {nyungwe-activity-group} on each walk.",
        },
      ],
    },
    {
      heading: "Chimpanzee tracking",
      blocks: [
        {
          p: "Tracking starts at {chimp-tracking-start}, so stay close to the park the night before. Once the chimpanzees are found, visitors spend up to an hour with them. The park takes no more than {nyungwe-chimp-group-size} to each chimpanzee community, and trackers must be at least {nyungwe-chimp-minimum-age} old.",
        },
      ],
    },
    {
      heading: "Paying and booking",
      blocks: [
        {
          p: "The park is cashless: it takes {nyungwe-payment}. Booking is through [the park's booking page](https://visitnyungwe.org/book-now). All activities in the park are guided.",
        },
      ],
    },
    {
      heading: "Getting there",
      blocks: [
        {
          p: "The park gives the drive from Kigali as {kigali-nyungwe-drive}, with {kigali-uwinka-distance} to its Uwinka visitor centre, where the canopy walk starts. With a drive that long, plan at least one night near the park.",
        },
      ],
    },
    {
      heading: "Next year's prices",
      blocks: [
        {
          p: "These prices are from the park's scheme for this year. The park had not published the next one when we checked on {nyungwe-canopy-citizen:date}. This page changes when it does, and the change is logged on [What changed](/updates).",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How much is the Nyungwe canopy walk for Rwandans?",
      a: "{nyungwe-canopy-citizen} a person, guide included, plus park entry at {nyungwe-entry-citizen}. Citizens of other East African Community countries pay the same.",
    },
    {
      q: "Is the canopy walk included in the park entry fee?",
      a: "No. The park lists it as a special activity with its own fee, paid as well as the entry fee.",
    },
    {
      q: "How old must you be for chimpanzee tracking in Nyungwe?",
      a: "At least {nyungwe-chimp-minimum-age}, the park's price list says.",
    },
  ],
  sourceKeys: ["nyungwe-guided"],
  bookable: [
    { href: "/national-parks/nyungwe", label: "Nyungwe National Park and the trips that go there" },
    { href: "/tembera-iwacu", label: "Tembera i Wacu: dated trips for residents" },
    { href: "/enquire", label: "Ask for a trip to Nyungwe" },
  ],
  related: ["akagera-national-park-entrance-fees", "rwanda-trip-cost", "how-many-days-in-rwanda"],
  published: "2026-12-10",
};
