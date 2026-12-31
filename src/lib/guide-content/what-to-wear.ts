import type { GuideContent } from "@/lib/guides";

export const whatToWear: GuideContent = {
  slug: "what-to-wear-in-rwanda",
  title: "What to wear in Rwanda, and when to avoid blue",
  kicker: "Before you decide",
  description:
    "What to pack for Kigali, gorilla trekking, Nyungwe and Akagera, from the tourism board's own advice, including why blue is the colour to leave out in Akagera.",
  group: "Before you decide",
  photo: "summit",
  answer:
    "Dress in Rwanda is informal yet respectful, the tourism board says: light clothes for warm days, a sweater for cool evenings and a waterproof for the mountains. You can wear blue in Rwanda, with one exception. Visit Rwanda advises against blue in Akagera National Park, because it attracts tsetse flies.",
  sections: [
    {
      heading: "Can you wear blue in Rwanda?",
      blocks: [
        {
          p: "Yes, anywhere except on safari in Akagera. The advice is about insects, not custom: blue attracts tsetse flies there. The tourism board gives no such advice for Kigali, the forest parks or a gorilla trek.",
        },
      ],
    },
    {
      heading: "In Kigali and the towns",
      blocks: [
        {
          list: [
            "Men tend to wear trousers. Shorts are fine, but going without a shirt is frowned upon.",
            "Women will feel more comfortable in knee-length or longer.",
            "Days are warm, so bring light clothing, a hat and sunglasses.",
            "Evenings are cool, and a light sweater is welcome. Temperatures usually run from {rwanda-temperature-range}.",
          ],
        },
      ],
    },
    {
      heading: "For gorilla trekking",
      blocks: [
        {
          list: [
            "Long trousers and long sleeves, to keep off stinging nettles.",
            "Solid walking shoes or hiking boots.",
            "Gardening or leather gloves, and gaiters.",
            "A waterproof: the weather around Musanze can turn from sun to rain in a day.",
            "Something warm for the evening, which is cold at that altitude.",
            "A water bottle and a small snack, to eat away from the gorillas.",
          ],
        },
        {
          p: "This list combines Visit Rwanda's advice with the Rwanda Development Board's trekking page. Flash photography is not allowed near the gorillas.",
        },
      ],
    },
    {
      heading: "For Nyungwe and the volcanoes",
      blocks: [
        {
          p: "Slightly heavier clothing is useful in Volcanoes and Nyungwe National Parks, and a lightweight waterproof jacket for the wet mountains. Paths in Nyungwe can be muddy after rain. Visit Rwanda says boots, a raincoat and a walking stick can be borrowed or rented at the park headquarters.",
        },
      ],
    },
    {
      heading: "For Akagera",
      blocks: [
        {
          list: [
            "Leave blue clothes out.",
            "Akagera is generally the warmest part of Rwanda, so dress light.",
            "Take sensible precautions against mosquitoes and other bites.",
          ],
        },
      ],
    },
    {
      heading: "What not to pack",
      blocks: [
        {
          list: [
            "Plastic bags. They have been banned by law since {plastic-bag-ban} and are confiscated at the airport.",
            "Vapes and e-cigarettes. The UK government notes they are banned in Rwanda and illegal to bring in.",
          ],
        },
        {
          p: "If you wear contact lenses, bring glasses too: Visit Rwanda says cleaning fluid is hard to find.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "Can you wear blue in Rwanda?",
      a: "Yes, except in Akagera National Park, where Visit Rwanda advises against it because blue attracts tsetse flies.",
    },
    {
      q: "Can I wear shorts in Kigali?",
      a: "Yes. Visit Rwanda says men tend to wear trousers but shorts are fine, and that women will feel more comfortable in knee-length or longer.",
    },
    {
      q: "What shoes do I need for gorilla trekking?",
      a: "Solid walking shoes or hiking boots. The Rwanda Development Board calls them essential, and Visit Rwanda suggests gaiters as well.",
    },
  ],
  sourceKeys: ["akagera-avoid-blue", "gorilla-trek-clothing", "rwanda-dress-code", "rwanda-park-clothing", "vape-ban", "gorilla-trek-clothing-board", "canopy-walkway-start"],
  bookable: [
    { href: "/experiences", label: "Trips across Rwanda, planned by our Kigali desk" },
    { href: "/national-parks", label: "Rwanda's national parks and the trips that go there" },
    { href: "/tembera-iwacu", label: "Tembera i Wacu: dated trips for residents" },
  ],
  related: ["best-time-to-visit-rwanda", "how-to-book-a-gorilla-permit-in-rwanda", "arriving-at-kigali-airport"],
  published: "2026-12-10",
};
