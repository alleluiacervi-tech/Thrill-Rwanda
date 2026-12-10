import type { GuideContent } from "@/lib/guides";

export const bestTimeToVisit: GuideContent = {
  slug: "best-time-to-visit-rwanda",
  title: "Best time to visit Rwanda: weather and permit prices by month",
  kicker: "Before you decide",
  description:
    "Rwanda's dry and rainy seasons as the tourism board gives them, set beside the months when gorilla permits cost less, so you can choose between drier paths and lower prices.",
  group: "Before you decide",
  photo: "summit",
  answer:
    "Rwanda's dry season runs from {rwanda-dry-season}, when Visit Rwanda says roads and paths are easier, so those are the simplest months for gorilla trekking and hiking. Gorilla permits can cost less outside them: the Rwanda Development Board's low season discount runs from {gorilla-low-season-months}.",
  sections: [
    {
      heading: "The seasons",
      blocks: [
        {
          p: "Visit Rwanda, the tourism board's site, names two rainy seasons, {rwanda-rainy-seasons}, and one dry season, {rwanda-dry-season}. Even then it expects light cloud and occasional light rain.",
        },
        {
          p: "That leaves a gap between the rains, from mid-December to mid-February. The tourism board does not call it a dry season, and we do not either.",
        },
        {
          p: "Temperatures change little through the year: usually from {rwanda-temperature-range}. Akagera is generally the warmest part of the country and the Virunga mountains the coolest.",
        },
      ],
    },
    {
      heading: "Month by month",
      blocks: [
        {
          table: {
            head: ["Months", "Weather", "Gorilla permit"],
            rows: [
              ["January to mid-February", "Between the rainy seasons", "{gorilla-low-season-months:if}Low season discount applies"],
              ["Mid-February to May", "Rainy season", "{gorilla-low-season-months:if}Low season discount applies"],
              ["June to mid-September", "Dry season", "{gorilla-low-season-months:if}Standard rate only"],
              ["Mid-September and October", "Rainy season", "{gorilla-low-season-months:if}Standard rate only"],
              ["November to mid-December", "Rainy season", "{gorilla-low-season-months:if}Low season discount applies"],
              ["Mid-December to the end of the year", "Between the rainy seasons", "{gorilla-low-season-months:if}Low season discount applies"],
            ],
          },
        },
        {
          p: "The low season discount is {gorilla-low-season-discount} off a gorilla permit for visitors who also stay in Akagera or Nyungwe. Without it, foreign visitors pay {gorilla-permit-standard} in every month.",
        },
        {
          p: "Separately, until {gorilla-permit-promo-rwandan-eac:until} Rwandan and East African Community citizens pay {gorilla-permit-promo-rwandan-eac} and African citizens and residents {gorilla-permit-promo-african}, except from {gorilla-promo-excluded-months}. The Board had not said whether those rates continue after that date when we checked on {gorilla-permit-standard:date}. See [Rwanda gorilla permit price](/guides/rwanda-gorilla-permit-price).",
        },
      ],
    },
    {
      heading: "Best time for gorilla trekking",
      blocks: [
        {
          p: "Gorillas are tracked every day of the year. In the dry season the paths are easier. In the other months, pack for rain: the Rwanda Development Board describes the weather around Musanze as changeable, with sun and rain in the same day.",
        },
        {
          p: "So the choice is between easier walking, from {rwanda-dry-season}, and a lower permit price, from {gorilla-low-season-months}. What to pack for either is in [What to wear in Rwanda](/guides/what-to-wear-in-rwanda).",
        },
      ],
    },
    {
      heading: "Mornings to plan around in any month",
      blocks: [
        {
          list: [
            "Umuganda, the national morning of community work: {umuganda}. Most normal services close.",
            "Kigali's car-free mornings: {kigali-car-free}.",
          ],
        },
      ],
    },
  ],
  questions: [
    {
      q: "What is the best month to visit Rwanda?",
      a: "For drier paths, {rwanda-dry-season}. For a lower gorilla permit price, {gorilla-low-season-months}. The tourism board gives no single best month.",
    },
    {
      q: "When is the rainy season in Rwanda?",
      a: "There are two, Visit Rwanda says: {rwanda-rainy-seasons}.",
    },
    {
      q: "Is Rwanda hot?",
      a: "Rarely. Much of the country lies at altitude, and temperatures usually run from {rwanda-temperature-range}.",
    },
  ],
  bookable: [
    { href: "/experiences", label: "Trips across Rwanda, planned for your dates" },
    { href: "/tembera-iwacu", label: "Tembera i Wacu: dated trips you can join" },
    { href: "/flights", label: "Flights to and from Kigali" },
  ],
  related: ["rwanda-gorilla-permit-price", "what-to-wear-in-rwanda", "how-many-days-in-rwanda"],
  published: "2026-12-10",
};
