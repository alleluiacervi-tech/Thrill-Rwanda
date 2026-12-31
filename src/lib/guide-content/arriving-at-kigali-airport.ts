import type { GuideContent } from "@/lib/guides";

export const arrivingAtKigaliAirport: GuideContent = {
  slug: "arriving-at-kigali-airport",
  title: "Arriving at Kigali airport: visa, health check, money and SIM",
  kicker: "Once you are here",
  description:
    "What happens when you land at Kigali International Airport: the visa on arrival, the health check, what you may not bring in, and how to pay and get online.",
  group: "Once you are here",
  photo: "kigali",
  answer:
    "At Kigali International Airport every nationality can get a visa on arrival: {visa-on-arrival-single} for a single entry, and free for many passports. Expect a health check, leave plastic bags and vapes at home, and carry some Rwandan francs in cash for local services.",
  sections: [
    {
      heading: "Visa",
      blocks: [
        {
          list: [
            "Single entry, up to thirty days: {visa-on-arrival-single}.",
            "Multiple entries, up to ninety days: {visa-multiple-entry}.",
            "African Union, Commonwealth and Francophonie citizens: free for thirty days.",
            "East African Community citizens: free for up to six months.",
          ],
        },
        {
          p: "You can also apply online before you fly, on Irembo, the Government of Rwanda's services portal. Rwanda's embassy in Türkiye gives the processing time as {visa-online-processing}. More in [Rwanda visa on arrival](/guides/rwanda-visa-on-arrival).",
        },
      ],
    },
    {
      heading: "Health check",
      blocks: [
        { quote: "entry-health-screening" },
        {
          p: "Travellers arriving from a country with yellow fever must show a vaccination certificate.",
        },
      ],
    },
    {
      heading: "What you may not bring in",
      blocks: [
        {
          list: [
            "Plastic bags. Banned by law since {plastic-bag-ban}; any in your luggage are confiscated at the airport.",
            "Vapes and e-cigarettes. The UK government notes they are banned and illegal to bring in, even for personal use.",
          ],
        },
      ],
    },
    {
      heading: "Money",
      blocks: [
        {
          list: [
            "Expect to pay for local services in cash, in Rwandan francs.",
            "A growing number of places take cards. Visa is more widely accepted than Mastercard.",
            "Banks and forex bureaux change money. Both close on Sundays and public holidays.",
          ],
        },
      ],
    },
    {
      heading: "Phone and internet",
      blocks: [
        {
          p: "Local SIM cards are easy to buy, even in remote towns, Visit Rwanda says. MTN is the main provider, followed by Airtel.",
        },
      ],
    },
    {
      heading: "Getting into town",
      blocks: [
        {
          p: "The airport is in Kanombe, in Kigali itself. Taxis operate in the city. If you would rather be met at arrivals, our desk books [airport pickups](/transfers).",
        },
        {
          p: "If you land on the last Saturday of the month, most normal services are closed during Umuganda, {umuganda}.",
        },
      ],
    },
    {
      heading: "The new airport",
      blocks: [
        {
          p: "A new airport at Bugesera is expected to open in {bugesera-airport-opening}. Until then, international flights use Kigali International Airport (KGL).",
        },
      ],
    },
  ],
  questions: [
    {
      q: "Can I get a visa on arrival at Kigali airport?",
      a: "Yes, whatever your nationality. A single entry costs {visa-on-arrival-single}, and citizens of African Union, Commonwealth, Francophonie and East African Community countries pay nothing.",
    },
    {
      q: "Is there a health check at Kigali airport?",
      a: "The UK government's travel advice, which we read on {entry-health-screening:date}, says Rwanda has introduced health screening at Kigali International Airport in response to the Ebola outbreak in the DR Congo, and that the measures may change at short notice.",
    },
    {
      q: "Can I use my bank card in Rwanda?",
      a: "In a growing number of places, Visit Rwanda says, with Visa more widely accepted than Mastercard. Carry francs in cash for local services.",
    },
  ],
  sourceKeys: [
    "visa-waiver-au-commonwealth-francophonie",
    "visa-waiver-eac",
    "yellow-fever-certificate",
    "vape-ban",
    "rwanda-cash",
    "rwanda-cards",
    "rwanda-forex",
    "rwanda-sim-cards",
    "rwanda-taxis",
  ],
  bookable: [
    { href: "/transfers", label: "Kigali airport pickup" },
    { href: "/flights", label: "Flights to and from Kigali, priced in francs" },
    { href: "/experiences", label: "Trips across Rwanda" },
  ],
  related: ["rwanda-visa-on-arrival", "things-to-do-in-kigali", "is-rwanda-safe-to-visit"],
  published: "2026-12-10",
};
