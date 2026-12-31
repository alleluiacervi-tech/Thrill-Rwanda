import type { GuideContent } from "@/lib/guides";

export const thingsToDoInKigali: GuideContent = {
  slug: "things-to-do-in-kigali",
  title: "Things to do in Kigali: places and opening hours",
  kicker: "Once you are here",
  description:
    "Where to go in Kigali, from the Kigali Genocide Memorial to the city's own list of museums and parks, with opening hours and the two mornings each month to plan around.",
  group: "Once you are here",
  photo: "kigali",
  answer:
    "Start at the Kigali Genocide Memorial in Gisozi, open {kgm-opening-hours}. The City of Kigali's own guide adds the Campaign Against Genocide Museum, the Rwanda Art Museum, Nyandungu Eco Park, Umusambi Village and the car-free Imbuga City Walk. Two mornings change the plan: Umuganda, on the last Saturday of the month, and the car-free Sundays.",
  sections: [
    {
      heading: "Kigali Genocide Memorial",
      blocks: [
        {
          p: "The memorial is the final resting place for {kgm-victims} victims of the Genocide against the Tutsi, and a place of remembrance and learning. It is in {kgm-location}.",
        },
        {
          list: [
            "Open {kgm-opening-hours}.",
            "On the last Saturday of the month it opens from {kgm-umuganda-hours}, because of Umuganda.",
            "An audio guide is offered at the memorial.",
          ],
        },
        {
          p: "The memorial's visitor page did not state an entrance fee when we read it, so we give none. Its details are on [kgm.rw](https://kgm.rw/visit/).",
        },
      ],
    },
    {
      heading: "Museums",
      blocks: [
        {
          list: [
            "Campaign Against Genocide Museum, in the Parliamentary building.",
            "Rwanda Art Museum in Kanombe, {kigali-art-museum-distance} from Kigali International Airport. Once the Presidential Palace Museum, it now shows contemporary work by Rwandan and international artists.",
          ],
        },
      ],
    },
    {
      heading: "Outdoors",
      blocks: [
        {
          list: [
            "Nyandungu Eco Park, on the city's list of places to visit.",
            "Umusambi Village, a restored wetland that is a sanctuary for endangered Grey Crowned Cranes rescued from the illegal pet trade.",
            "Imbuga City Walk, Kigali's car-free zone, made for walking and cycling.",
          ],
        },
      ],
    },
    {
      heading: "Two mornings to plan around",
      blocks: [
        {
          list: [
            "Umuganda, the national morning of community work: {umuganda}. Most normal services close.",
            "Car-free mornings: {kigali-car-free}, to promote exercise and cut car emissions.",
          ],
        },
      ],
    },
    {
      heading: "Getting around",
      blocks: [
        {
          p: "Taxis operate in Kigali, and the city's buses use a smart card called Tap&Go. Motorbike taxis are common, but Visit Rwanda warns that travel insurance may not cover them.",
        },
      ],
    },
    {
      heading: "With a guide",
      blocks: [
        {
          p: "If you would rather have someone who lives here plan the day, our [Kigali city tour](/experiences/kigali-city-tour) is a guided day through the city. If you have a day to spare beyond Kigali, Akagera National Park is {kigali-akagera-drive} away by road.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "What are the opening hours of the Kigali Genocide Memorial?",
      a: "{kgm-opening-hours}. On the last Saturday of the month it opens from {kgm-umuganda-hours}.",
    },
    {
      q: "What is Umuganda, and does it affect visitors?",
      a: "A national morning of community work: {umuganda}. Most normal services close for those hours, and the Kigali Genocide Memorial opens in the afternoon that day.",
    },
    {
      q: "Is there a car-free day in Kigali?",
      a: "Yes: {kigali-car-free}, the UK government's travel advice notes.",
    },
  ],
  sourceKeys: ["kigali-campaign-museum", "kigali-art-museum", "kigali-umusambi-village", "kigali-car-free-zone", "rwanda-taxis", "kigali-buses"],
  bookable: [
    { href: "/experiences/kigali-city-tour", label: "A guided day in Kigali" },
    { href: "/transfers", label: "Kigali airport pickup" },
    { href: "/national-parks/akagera", label: "Akagera National Park, the nearest safari to Kigali" },
  ],
  related: ["arriving-at-kigali-airport", "how-many-days-in-rwanda", "what-to-wear-in-rwanda"],
  published: "2026-12-10",
};
