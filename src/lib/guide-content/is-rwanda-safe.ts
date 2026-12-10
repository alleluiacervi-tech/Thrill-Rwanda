import type { GuideContent } from "@/lib/guides";

/**
 * Three governments' advice, quoted and dated. This page gives no view of
 * our own on whether Rwanda is safe: do not add one without a first-hand
 * statement from the team.
 */
export const isRwandaSafe: GuideContent = {
  slug: "is-rwanda-safe-to-visit",
  title: "Is Rwanda safe to visit? What three governments say",
  kicker: "Before you decide",
  description:
    "The current travel advice for Rwanda from the United Kingdom, the United States and Australia, quoted word for word with links and the date each was written.",
  group: "Before you decide",
  photo: "kigali",
  answer:
    "Governments publish their own advice on travel to Rwanda, and when we read three of them on {advice-uk-rusizi:date} they did not say the same thing. The United Kingdom advises against all but essential travel to part of one district on the border with the DR Congo. The United States advises against travel within ten kilometers of that border, and Australia against travel to Rubavu district. Their words are quoted below with links and dates. Read your own government's advice before you book.",
  sections: [
    {
      heading: "United Kingdom",
      blocks: [{ quote: "advice-uk-rusizi" }, { quote: "advice-uk-crime" }],
    },
    {
      heading: "United States",
      blocks: [{ quote: "advice-us-level" }, { quote: "advice-us-border" }],
    },
    {
      heading: "Australia",
      blocks: [{ quote: "advice-au-overall" }, { quote: "advice-au-rubavu" }, { quote: "advice-au-parks" }],
    },
    {
      heading: "The three side by side",
      blocks: [
        {
          table: {
            head: ["Government", "For Rwanda as a whole", "Areas it advises against", "Date of its advice"],
            rows: [
              ["United Kingdom", "{advice-uk-crime}", "{advice-uk-rusizi}", "{advice-uk-rusizi:note}"],
              ["United States", "{advice-us-level}", "{advice-us-border}", "{advice-us-level:note}"],
              ["Australia", "{advice-au-overall}", "{advice-au-rubavu}", "{advice-au-overall:note}"],
            ],
          },
        },
        {
          p: "The table shortens each government's wording. The quotations above are complete sentences from their pages.",
        },
      ],
    },
    {
      heading: "Health checks and rules at the border",
      blocks: [
        { quote: "entry-health-screening" },
        {
          list: [
            "Travellers arriving from a country with yellow fever must show a vaccination certificate, Rwanda's embassies say.",
            "Plastic bags have been banned by law since {plastic-bag-ban} and are taken from luggage at the airport.",
            "Vapes and e-cigarettes are banned, the UK government notes, and it is illegal to bring them in.",
            "Visit Rwanda advises against drinking tap water, and says malaria is present and preventive medicine is recommended.",
          ],
        },
      ],
    },
    {
      heading: "How we keep this page",
      blocks: [
        {
          p: "We read each government's page on {advice-uk-rusizi:date} and will read them again by {advice-uk-rusizi:review}. Advice can change on any day, so follow the links for the current wording. If we have not re-read a page by that date, its quotation is removed until we have.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "Is it safe to travel to Rwanda right now?",
      a: "We do not rate countries. On {advice-uk-rusizi:date}, the United States rated Rwanda {advice-us-level}, Australia's overall advice was {advice-au-overall}, and the United Kingdom's page said: {advice-uk-crime}. Each of the three names areas near the border with the DR Congo that it advises against. Their full wording is quoted on this page.",
    },
    {
      q: "Does the advice cover gorilla trekking?",
      a: "{advice-us-border:if}{advice-au-parks:if}{advice-uk-rusizi:if}The United States says Volcanoes National Park is not included in the border area it advises against. Australia says to visit Volcanoes National Park and Nyungwe only as part of an organised tour group. The United Kingdom asks anyone trekking close to the DR Congo border to check its advice for the border region.",
    },
    {
      q: "Can I bring plastic bags into Rwanda?",
      a: "No. Visit Rwanda says plastic bags have been banned by law since {plastic-bag-ban}, and any in your luggage will be confiscated at the airport or other point of entry.",
    },
  ],
  sourceKeys: ["yellow-fever-certificate", "vape-ban", "rwanda-tap-water", "rwanda-malaria"],
  bookable: [
    { href: "/enquire", label: "Ask our Kigali desk about your route and dates" },
    { href: "/experiences", label: "Trips across Rwanda" },
    { href: "/flights", label: "Flights to and from Kigali" },
  ],
  related: ["arriving-at-kigali-airport", "rwanda-visa-on-arrival", "best-time-to-visit-rwanda"],
  published: "2026-12-10",
};
