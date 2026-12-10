import type { GuideContent } from "@/lib/guides";

export const visaOnArrival: GuideContent = {
  slug: "rwanda-visa-on-arrival",
  title: "Rwanda visa on arrival: fees and who pays nothing",
  kicker: "Before you fly",
  description:
    "Rwanda gives every nationality a visa on arrival. What it costs, which passports pay nothing, how long you can stay and how to apply online, from the Government of Rwanda's own pages.",
  group: "Planning the trip",
  photo: "film",
  answer:
    "Every nationality can get a visa on arrival in Rwanda. A single entry of up to thirty days costs {visa-on-arrival-single}, and multiple entries over ninety days cost {visa-multiple-entry}. Nationals of African Union, Commonwealth and Francophonie countries pay nothing for thirty days, and East African Community nationals pay nothing for up to six months. Checked {visa-on-arrival-single:date} against the Government of Rwanda's own pages.",
  tableKeys: ["visa-on-arrival-single", "visa-multiple-entry", "visa-waiver-au-commonwealth-francophonie", "visa-waiver-eac"],
  sections: [
    {
      heading: "Your passport, and what you pay",
      blocks: [
        {
          list: [
            "A US passport: {visa-on-arrival-single} for a single entry. The United States is not a member of the African Union, the Commonwealth or La Francophonie.",
            "A British passport: free for thirty days. The UK government tells its citizens that, as citizens of a Commonwealth country, they get a free visa on arrival.",
            "A passport from any other Commonwealth or Francophonie country, such as Canada, Australia, India or France: free for thirty days.",
            "A passport from an African Union country: free for thirty days. From an East African Community country: free for up to six months.",
            "Any other passport: {visa-on-arrival-single}, or {visa-multiple-entry} for multiple entries.",
          ],
        },
        {
          p: "Citizens of these countries get ninety days free on arrival, Visit Rwanda says: {visa-free-ninety-days}.",
        },
      ],
    },
    {
      heading: "Before you fly",
      blocks: [
        {
          list: [
            "You do not have to apply before you travel: the visa is issued and paid for when you land.",
            "You can apply online beforehand on [Irembo](https://irembo.gov.rw), the Government of Rwanda's services portal. Rwanda's embassy in Türkiye gives the processing time as {visa-online-processing}.",
            "Visa fees are not refundable.",
            "Travellers from countries where yellow fever is endemic, or with an active outbreak, must show a valid yellow fever vaccination certificate on arrival.",
          ],
        },
      ],
    },
    {
      heading: "Arriving in Kigali",
      blocks: [
        {
          p: "International flights land at Kigali International Airport (KGL) in Kanombe. What to expect there is in [Arriving at Kigali airport](/guides/arriving-at-kigali-airport). If you would rather be met at arrivals, our desk books airport pickups; if you are still choosing flights, our fare pages show what each route from Kigali has cost.",
        },
      ],
    },
  ],
  questions: [
    {
      q: "Do Americans need a visa for Rwanda?",
      a: "Yes, and it can be bought on arrival: {visa-on-arrival-single} for a single entry of up to thirty days, or {visa-multiple-entry} for multiple entries.",
    },
    {
      q: "Do British citizens need a visa for Rwanda?",
      a: "They get one free on arrival for thirty days, as citizens of a Commonwealth country, the UK government says.",
    },
    {
      q: "Which countries get a free visa for Rwanda?",
      a: "Members of the African Union, the Commonwealth and La Francophonie for thirty days, the East African Community for up to six months, and for ninety days: {visa-free-ninety-days}.",
    },
  ],
  sourceKeys: ["visa-commonwealth-example", "yellow-fever-certificate"],
  bookable: [
    { href: "/flights", label: "Flights from Kigali, priced in francs" },
    { href: "/transfers", label: "Kigali airport pickup" },
    { href: "/experiences", label: "Trips across Rwanda" },
  ],
  related: ["arriving-at-kigali-airport", "rwanda-trip-cost", "is-rwanda-safe-to-visit"],
  published: "2026-12-06",
};
