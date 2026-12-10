import type { GuideContent } from "@/lib/guides";

export const howManyDays: GuideContent = {
  slug: "how-many-days-in-rwanda",
  title: "How many days in Rwanda? Outlines for three to ten days",
  kicker: "Planning the trip",
  description:
    "How long to spend in Rwanda, built on the drive times the parks themselves publish: outlines for three, five, seven and ten days from Kigali.",
  group: "Planning the trip",
  photo: "summit",
  answer:
    "Three days is enough to see the mountain gorillas from Kigali. Five days adds a safari in Akagera or a stay on Lake Kivu. A week to ten days covers the gorillas, the Nyungwe rainforest and Akagera. What sets the pace is the road: from Kigali, Musanze is {kigali-musanze-drive} away, Akagera {kigali-akagera-drive} and Nyungwe {kigali-nyungwe-drive}.",
  sections: [
    {
      heading: "The drives that shape a trip",
      blocks: [
        {
          table: {
            head: ["Journey", "By road", "Who says so"],
            rows: [
              ["Kigali to Musanze, for Volcanoes National Park", "{kigali-musanze-drive}", "Rwanda Development Board"],
              ["Musanze to the park headquarters at Kinigi", "{musanze-kinigi-distance}", "Visit Rwanda"],
              ["Volcanoes National Park to Rubavu, on Lake Kivu", "{rubavu-volcanoes-drive}", "Visit Rwanda"],
              ["Kigali to Akagera National Park", "{kigali-akagera-drive}, about {kigali-akagera-distance}", "Akagera National Park"],
              ["Kigali to Nyungwe National Park", "{kigali-nyungwe-drive}, {kigali-uwinka-distance} to Uwinka", "Nyungwe National Park"],
            ],
          },
        },
        {
          p: "Two early starts fix where you sleep. The gorilla briefing at Kinigi is at {gorilla-briefing-time}, and chimpanzee tracking in Nyungwe starts at {chimp-tracking-start}. Both mean a night close to the park beforehand.",
        },
      ],
    },
    {
      heading: "Three days: the gorillas",
      blocks: [
        {
          list: [
            "Day one: arrive in Kigali, then drive to Musanze and sleep near the park.",
            "Day two: the gorilla trek. The walk takes {gorilla-trek-length}, and you spend {gorilla-viewing-time} with the gorillas.",
            "Day three: a morning with the golden monkeys, then back to Kigali.",
          ],
        },
      ],
    },
    {
      heading: "Five days: add Akagera or Lake Kivu",
      blocks: [
        {
          list: [
            "Days one to three: as above.",
            "Either continue from the volcanoes to Rubavu on Lake Kivu, {rubavu-volcanoes-drive} away, for two nights by the water.",
            "Or return to Kigali and spend a night in Akagera for a game drive and a boat trip on Lake Ihema.",
          ],
        },
      ],
    },
    {
      heading: "A week: gorillas, Lake Kivu and Nyungwe",
      blocks: [
        {
          list: [
            "Days one to three: Kigali and the gorillas.",
            "Day four: Lake Kivu.",
            "Days five and six: Nyungwe, for the canopy walk and chimpanzee tracking.",
            "Day seven: the long drive back to Kigali, {kigali-nyungwe-drive}. Fly home the next morning, not that night.",
          ],
        },
      ],
    },
    {
      heading: "Ten days: all three parks",
      blocks: [
        {
          p: "Ten days lets you add two nights in Akagera to the week above without rushing a drive. From {gorilla-low-season-months}, two nights in Akagera or Nyungwe can also bring the price of the gorilla permit down by {gorilla-low-season-discount}. See [How to book a gorilla permit in Rwanda](/guides/how-to-book-a-gorilla-permit-in-rwanda).",
        },
      ],
    },
    {
      heading: "What is fixed before you plan",
      blocks: [
        {
          list: [
            "The gorilla permit names one date. Book it first and build the trip around it.",
            "Umuganda, the monthly morning of community work, falls on {umuganda}. Most normal services close, so plan around that morning.",
            "The rainy seasons are {rwanda-rainy-seasons}. Allow more time on the road in those months.",
          ],
        },
        {
          p: "These are outlines, not fixed itineraries. Our desk plans each trip around your dates and your permit, and sends it as a written quote.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "How many days do you need in Rwanda?",
      a: "At least three to see the gorillas from Kigali, because the briefing is at {gorilla-briefing-time} and Musanze is {kigali-musanze-drive} away. A week is enough for the gorillas, Lake Kivu and Nyungwe, and ten days adds Akagera.",
    },
    {
      q: "Is there a three-day gorilla trek in Rwanda?",
      a: "Yes. The trek itself is one day; three days covers the drive from Kigali, a night near the park, the trek and the return. [Our trips](/tours) include short gorilla trips.",
    },
    {
      q: "How long is the drive from Kigali to Volcanoes National Park?",
      a: "The Rwanda Development Board gives {kigali-musanze-drive} from Kigali to Musanze. The park headquarters at Kinigi are {musanze-kinigi-distance} further.",
    },
  ],
  bookable: [
    { href: "/tours", label: "Trips in Rwanda, day by day" },
    { href: "/experiences", label: "Private trips planned by our Kigali desk" },
    { href: "/tembera-iwacu", label: "Tembera i Wacu: dated trips you can join" },
  ],
  related: ["best-time-to-visit-rwanda", "rwanda-trip-cost", "lake-kivu-rwanda"],
  published: "2026-12-10",
};
