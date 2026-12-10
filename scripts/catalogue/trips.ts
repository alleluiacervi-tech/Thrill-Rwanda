/**
 * Thrill Rwanda's signature trips and Tembera i Wacu editions: the menu the
 * site sells from. Loaded by scripts/load-catalogue.ts.
 *
 * Prices are starting prices set from 2026 park fees (gorilla permit $1,500
 * non-resident, $500 resident, $200 citizen; RDB promotional rates through
 * 2026) and typical lodge and transport costs. Check them against current
 * supplier rates and your margin before approving each offer in Admin.
 *
 * Dollar prices are in cents; franc prices are in francs.
 */

export type TripSeed = {
  slug: string;
  name: string;
  collection: "SAFARI" | "PRIVATE_LUXURY" | "HONEYMOON" | "CITY_TOUR" | "TEMBERA" | "SCHOOL";
  series?: string;
  tier?: "Comfort" | "Premium";
  destination: string;
  /** National parks the trip visits; lists it on those park pages. */
  parks?: string[];
  durationDays: number;
  maxParticipants: number;
  currency: "USD" | "RWF";
  /** Citizen, resident, non-resident. */
  prices: [number, number, number];
  priceChild?: number;
  singleSupplement?: number;
  depositPercent?: number;
  instalments?: number;
  minToRun?: number;
  description: string;
  pickupInfo: string;
  activities: string[];
  images: string[];
  itinerary: string[];
  suitability: string;
  inclusions: string[];
  exclusions: string[];
  /** Dated editions: first days, YYYY-MM-DD. */
  departures?: { startsOn: string; note?: string }[];
};

const P = (file: string) => `/media/photos/${file}`;
const usd = (dollars: number) => dollars * 100;

const SAFARI_EXCLUDES = [
  "International flights and visa fees",
  "Travel insurance",
  "Drinks beyond water on the road",
  "Tips for guides and porters",
];

const COMFORT_STAYS = "Comfortable lodges and boutique hotels, rooms with private bathrooms";
const PREMIUM_STAYS = "Luxury lodges, among the finest in Rwanda";

export const signatureTrips: TripSeed[] = [
  {
    slug: "gorilla-trek-escape-3-day-comfort",
    name: "Gorilla Trek Escape",
    collection: "SAFARI",
    series: "gorilla-trek-escape",
    tier: "Comfort",
    destination: "Volcanoes National Park",
    parks: ["volcanoes"],
    durationDays: 3,
    maxParticipants: 8,
    currency: "USD",
    prices: [usd(1050), usd(1350), usd(2450)],
    singleSupplement: usd(180),
    description:
      "Three days for the hour that stays with you for life: a morning with a mountain gorilla family in the bamboo of the Virunga volcanoes, with time in Musanze on either side.",
    pickupInfo: "Pickup from your hotel in Kigali or at Kigali International Airport.",
    activities: ["Gorilla trekking", "Musanze village walk", "Twin lakes viewpoint"],
    images: [P("film-gorilla-face.jpg"), P("silverback-bamboo.jpg"), P("volcanoes-trek.jpeg"), P("film-sabyinyo-tea.jpg")],
    itinerary: [
      "Kigali to Musanze. Your driver-guide meets you in Kigali and takes the road north through the hills, about two and a half hours, with a stop at the Buhanga eco-park viewpoint. Afternoon village walk and dinner at the lodge.",
      "Gorilla trekking. Briefing at Kinigi park headquarters at 7am, then the trek with a ranger and trackers: one to six hours depending on where the family is. One hour with the gorillas. Afternoon free, or the twin lakes viewpoint.",
      "Back to Kigali. A slow breakfast, the road south and a drop-off at your hotel or the airport by mid-afternoon.",
    ],
    suitability:
      "Trekkers must be 15 or older. The trek is steep and muddy in places; a moderate level of fitness is enough, and porters can carry your bag and help on the slopes.",
    inclusions: [
      "Gorilla trekking permit for each traveller",
      "Two nights in a comfortable lodge in Musanze, two sharing",
      "All meals from lunch on day 1 to breakfast on day 3",
      "Private 4x4 with an English-speaking driver-guide",
      "Park fees and the village walk",
      "Bottled water in the vehicle",
    ],
    exclusions: [...SAFARI_EXCLUDES, "Porter fees on the trek (about $20, paid on the day)"],
  },
  {
    slug: "gorilla-trek-escape-3-day-premium",
    name: "Gorilla Trek Escape",
    collection: "PRIVATE_LUXURY",
    series: "gorilla-trek-escape",
    tier: "Premium",
    destination: "Volcanoes National Park",
    parks: ["volcanoes"],
    durationDays: 3,
    maxParticipants: 6,
    currency: "USD",
    prices: [usd(4600), usd(4900), usd(5900)],
    singleSupplement: usd(1400),
    description:
      "The same unforgettable gorilla morning, with nights at one of the luxury lodges on the edge of Volcanoes National Park: fireplaces, mountain views and every detail looked after.",
    pickupInfo: "Pickup from your hotel in Kigali or at Kigali International Airport.",
    activities: ["Gorilla trekking", "Luxury lodge stay", "Private guiding"],
    images: [P("film-gorilla-mother.jpg"), P("volcanoes-summit-mist.jpeg"), P("film-gorilla-face.jpg"), P("virunga-volcano.jpg")],
    itinerary: [
      "Kigali to the volcanoes. Private transfer north to your lodge on the edge of the park, lunch on arrival and a quiet afternoon by the fire.",
      "Gorilla trekking. Early briefing at Kinigi, the trek with your ranger, and one hour with a gorilla family. Spa or a nature walk in the afternoon.",
      "Back to Kigali. Breakfast with the volcanoes in view, then a private transfer to Kigali or the airport.",
    ],
    suitability:
      "Trekkers must be 15 or older. A moderate level of fitness is enough; porters help on the slopes.",
    inclusions: [
      "Gorilla trekking permit for each traveller",
      "Two nights at a luxury lodge, all meals and house drinks",
      "Private 4x4 with a senior driver-guide",
      "Porter for each traveller on the trek",
      "Laundry and the lodge's activities",
    ],
    exclusions: SAFARI_EXCLUDES,
  },
  {
    slug: "gorillas-golden-monkeys-4-day",
    name: "Gorillas and Golden Monkeys",
    collection: "SAFARI",
    series: "gorilla-trek-escape",
    tier: "Comfort",
    destination: "Volcanoes National Park",
    parks: ["volcanoes"],
    durationDays: 4,
    maxParticipants: 8,
    currency: "USD",
    prices: [usd(1290), usd(1690), usd(2950)],
    singleSupplement: usd(260),
    description:
      "Two treks in the Virunga bamboo forest: the mountain gorillas, and the playful golden monkeys found only in this corner of Africa.",
    pickupInfo: "Pickup from your hotel in Kigali or at Kigali International Airport.",
    activities: ["Gorilla trekking", "Golden monkey trekking", "Musanze caves"],
    images: [P("silverback-bamboo.jpg"), P("film-gorilla-face.jpg"), P("volcanoes-trek.jpeg")],
    itinerary: [
      "Kigali to Musanze, with the Buhanga eco-park on the way. Evening at the lodge.",
      "Golden monkey trek in the bamboo zone of the park, then the Musanze caves in the afternoon.",
      "Gorilla trekking: briefing at Kinigi, the trek and one hour with a gorilla family.",
      "Back to Kigali by mid-afternoon.",
    ],
    suitability: "Gorilla trekkers must be 15 or older; golden monkeys from 12. Moderate fitness.",
    inclusions: [
      "Gorilla and golden monkey permits",
      "Three nights in a comfortable lodge in Musanze, two sharing",
      "All meals on the trip",
      "Private 4x4 with an English-speaking driver-guide",
      "Park fees and the caves",
    ],
    exclusions: [...SAFARI_EXCLUDES, "Porter fees on the treks"],
  },
  {
    slug: "akagera-big-five-2-day",
    name: "Akagera Big Five Safari",
    collection: "SAFARI",
    destination: "Akagera National Park",
    parks: ["akagera"],
    durationDays: 2,
    maxParticipants: 8,
    currency: "USD",
    prices: [usd(450), usd(640), usd(890)],
    singleSupplement: usd(90),
    priceChild: usd(420),
    description:
      "Rwanda's savannah: lions, elephants, giraffes, buffalo and, with luck, rhino, on game drives across Akagera's plains and a boat trip among the hippos of Lake Ihema.",
    pickupInfo: "Pickup from your hotel in Kigali.",
    activities: ["Game drives", "Lake Ihema boat trip", "Big Five"],
    images: [P("film-lions-akagera.jpg"), P("film-giraffes-akagera.jpg"), P("film-game-drive.jpg"), P("film-hippo-akagera.jpg")],
    itinerary: [
      "Kigali to Akagera, two and a half hours east. Afternoon game drive into the south of the park and a sunset boat trip on Lake Ihema.",
      "Early game drive across the northern plains, where the lions and rhino are most often seen. Lunch, then back to Kigali by evening.",
    ],
    suitability: "All ages. Long hours in the vehicle; bring binoculars and a hat.",
    inclusions: [
      "One night in a lodge inside or beside the park, two sharing",
      "All meals from lunch on day 1 to lunch on day 2",
      "Park entry and the boat trip",
      "Private safari vehicle with a pop-up roof and driver-guide",
    ],
    exclusions: SAFARI_EXCLUDES,
  },
  {
    slug: "nyungwe-chimps-canopy-3-day",
    name: "Nyungwe Chimps and Canopy Walk",
    collection: "SAFARI",
    destination: "Nyungwe National Park",
    parks: ["nyungwe"],
    durationDays: 3,
    maxParticipants: 8,
    currency: "USD",
    prices: [usd(690), usd(950), usd(1450)],
    singleSupplement: usd(140),
    description:
      "One of Africa's oldest rainforests: a dawn chimpanzee trek, the suspended canopy walkway 50 metres above the trees, and waterfalls on the forest trails.",
    pickupInfo: "Pickup from your hotel in Kigali.",
    activities: ["Chimpanzee trekking", "Canopy walkway", "Forest trails"],
    images: [P("film-nyungwe-canopy.jpg"), P("nyungwe-canopy-walk.jpeg"), P("nyungwe-colobus.jpg"), P("film-waterfall.jpg")],
    itinerary: [
      "Kigali to Nyungwe through Huye, with a stop at the Ethnographic Museum. Evening at the forest's edge.",
      "Chimpanzee trek at dawn, then the canopy walkway in the afternoon.",
      "A waterfall trail in the morning and the drive back to Kigali.",
    ],
    suitability: "Chimp trekkers must be 15 or older. Trails are steep and slippery; good shoes needed.",
    inclusions: [
      "Chimpanzee permit and canopy walk fees",
      "Two nights near the park, two sharing, all meals",
      "Private 4x4 with an English-speaking driver-guide",
      "Museum entry in Huye",
    ],
    exclusions: SAFARI_EXCLUDES,
  },
  {
    slug: "rwanda-classic-5-day",
    name: "Rwanda Classic: Gorillas and the Big Five",
    collection: "SAFARI",
    series: "rwanda-classic",
    tier: "Comfort",
    destination: "Volcanoes National Park",
    parks: ["volcanoes", "akagera"],
    durationDays: 5,
    maxParticipants: 8,
    currency: "USD",
    prices: [usd(1650), usd(2250), usd(3450)],
    singleSupplement: usd(320),
    description:
      "Rwanda's two great wildlife experiences in five days: the savannah of Akagera with lions and elephants, and the mountain gorillas of the Virunga volcanoes.",
    pickupInfo: "Airport or Kigali hotel pickup.",
    activities: ["Gorilla trekking", "Game drives", "Kigali city tour"],
    images: [P("volcanoes-trek.jpeg"), P("film-lions-akagera.jpg"), P("film-game-drive.jpg"), P("kigali-skyline.jpg")],
    itinerary: [
      "Arrive in Kigali. City tour and the Kigali Genocide Memorial, dinner in town.",
      "Kigali to Akagera. Afternoon game drive and sunset boat trip on Lake Ihema.",
      "Morning game drive on the northern plains, then across the country to Musanze.",
      "Gorilla trekking and one hour with a gorilla family. Afternoon at leisure.",
      "Back to Kigali and the airport.",
    ],
    suitability: "Gorilla trekkers must be 15 or older. Moderate fitness.",
    inclusions: [
      "Gorilla permit, Akagera park entry and boat trip",
      "Four nights in comfortable lodges and hotels, two sharing",
      "All meals outside Kigali; breakfast in Kigali",
      "Private 4x4 with an English-speaking driver-guide",
    ],
    exclusions: SAFARI_EXCLUDES,
  },
  {
    slug: "rwanda-classic-7-day",
    name: "Primates, Big Five and Lake Kivu",
    collection: "SAFARI",
    series: "rwanda-classic",
    tier: "Comfort",
    destination: "Lake Kivu",
    parks: ["volcanoes", "akagera", "nyungwe"],
    durationDays: 7,
    maxParticipants: 8,
    currency: "USD",
    prices: [usd(2350), usd(3050), usd(4450)],
    singleSupplement: usd(450),
    description:
      "The whole country in a week: Akagera's savannah, gorillas in the volcanoes, a day on Lake Kivu, and chimpanzees in the Nyungwe rainforest.",
    pickupInfo: "Airport or Kigali hotel pickup.",
    activities: ["Gorilla trekking", "Chimpanzee trekking", "Game drives", "Lake Kivu"],
    images: [P("film-kivu-boat.jpg"), P("film-gorilla-mother.jpg"), P("film-giraffes-akagera.jpg"), P("film-nyungwe-canopy.jpg")],
    itinerary: [
      "Arrive in Kigali. City tour and dinner.",
      "Akagera: afternoon game drive and boat trip.",
      "Morning game drive, then to Musanze.",
      "Gorilla trekking.",
      "Along the lake to Karongi or Rubavu; boat trip on Lake Kivu.",
      "The Congo-Nile road to Nyungwe; canopy walkway.",
      "Chimpanzee trek at dawn, then back to Kigali.",
    ],
    suitability: "Gorilla and chimp trekkers must be 15 or older. Moderate fitness.",
    inclusions: [
      "Gorilla and chimpanzee permits, park entries and boat trips",
      "Six nights in comfortable lodges and hotels, two sharing",
      "All meals outside Kigali",
      "Private 4x4 with an English-speaking driver-guide",
    ],
    exclusions: SAFARI_EXCLUDES,
  },
  {
    slug: "rwanda-grand-safari-10-day-comfort",
    name: "Rwanda Grand Safari",
    collection: "SAFARI",
    series: "rwanda-classic",
    tier: "Comfort",
    destination: "Akagera National Park",
    parks: ["volcanoes", "akagera", "nyungwe"],
    durationDays: 10,
    maxParticipants: 8,
    currency: "USD",
    prices: [usd(3450), usd(4350), usd(5950)],
    singleSupplement: usd(650),
    description:
      "Ten unhurried days: every national park, two primate treks, the Big Five, Lake Kivu's shore and the royal history of Nyanza and Huye.",
    pickupInfo: "Airport or Kigali hotel pickup.",
    activities: ["Gorilla trekking", "Golden monkeys", "Chimpanzee trekking", "Game drives", "Culture"],
    images: [P("film-balloon-dawn.jpg"), P("film-gorilla-face.jpg"), P("film-lions-akagera.jpg"), P("kings-palace-nyanza.jpg")],
    itinerary: [
      "Arrive in Kigali. Rest, then dinner in town.",
      "Kigali city tour and the Genocide Memorial.",
      "Akagera: afternoon game drive and boat trip.",
      "A full day in Akagera, with the option of a sunrise balloon flight.",
      "Across the country to Musanze.",
      "Gorilla trekking.",
      "Golden monkey trek, then to Lake Kivu at Rubavu.",
      "Lake Kivu by boat, then south along the Congo-Nile road to Nyungwe.",
      "Chimpanzee trek and the canopy walkway.",
      "Nyanza King's Palace and the Huye museum on the way back to Kigali.",
    ],
    suitability: "Primate trekkers must be 15 or older. Moderate fitness.",
    inclusions: [
      "Gorilla, golden monkey and chimpanzee permits; all park entries",
      "Nine nights in comfortable lodges and hotels, two sharing",
      "All meals outside Kigali",
      "Private 4x4 with an English-speaking driver-guide",
      "Museum and palace entries",
    ],
    exclusions: [...SAFARI_EXCLUDES, "Balloon flight (offered separately)"],
  },
  {
    slug: "rwanda-grand-safari-10-day-premium",
    name: "Rwanda Grand Safari",
    collection: "PRIVATE_LUXURY",
    series: "rwanda-classic",
    tier: "Premium",
    destination: "Akagera National Park",
    parks: ["volcanoes", "akagera", "nyungwe"],
    durationDays: 10,
    maxParticipants: 6,
    currency: "USD",
    prices: [usd(10900), usd(11300), usd(12900)],
    singleSupplement: usd(3200),
    description:
      "The Grand Safari at Rwanda's finest lodges, with a private senior guide throughout, the Akagera balloon flight and every transfer arranged.",
    pickupInfo: "Airport meet-and-greet with fast-track where available.",
    activities: ["Gorilla trekking", "Chimpanzee trekking", "Balloon flight", "Luxury lodges"],
    images: [P("helicopter-safari.jpg"), P("film-balloon-dawn.jpg"), P("film-gorilla-mother.jpg"), P("film-kivu-boat.jpg")],
    itinerary: [
      "Arrive in Kigali; luxury hotel.",
      "Kigali city tour and the Genocide Memorial.",
      "Akagera: afternoon game drive and sundowners on Lake Ihema.",
      "Sunrise balloon flight over Akagera, then a full day on the plains.",
      "To the volcanoes; luxury lodge.",
      "Gorilla trekking.",
      "Golden monkeys, then Lake Kivu.",
      "Private boat on Lake Kivu, then to Nyungwe.",
      "Chimpanzee trek and canopy walkway.",
      "Nyanza and Huye on the way back to Kigali.",
    ],
    suitability: "Primate trekkers must be 15 or older.",
    inclusions: [
      "All permits, park entries and the balloon flight",
      "Nine nights at luxury lodges, full board with house drinks in the parks",
      "Private senior driver-guide throughout",
      "Porters on every trek",
    ],
    exclusions: SAFARI_EXCLUDES,
  },
  {
    slug: "conference-gorilla-day",
    name: "Gorilla Day from Kigali",
    collection: "PRIVATE_LUXURY",
    destination: "Volcanoes National Park",
    parks: ["volcanoes"],
    durationDays: 1,
    maxParticipants: 6,
    currency: "USD",
    prices: [usd(590), usd(890), usd(1890)],
    description:
      "For delegates and business travellers with one free day: an early start from Kigali, an hour with the mountain gorillas, and back in the city by evening.",
    pickupInfo: "Pickup at your Kigali hotel at 4:30am.",
    activities: ["Gorilla trekking", "Conference add-on"],
    images: [P("volcanoes-summit-mist.jpeg"), P("film-gorilla-face.jpg")],
    itinerary: [
      "4:30am pickup in Kigali, breakfast box on the road, briefing at Kinigi at 7am, the trek and one hour with a gorilla family, lunch in Musanze and back at your hotel by about 6pm.",
    ],
    suitability: "Trekkers must be 15 or older. A long day: about five hours on the road.",
    inclusions: ["Gorilla permit", "Private vehicle and driver-guide", "Breakfast box and lunch"],
    exclusions: ["Porter fees", "Tips"],
  },
  {
    slug: "kigali-city-day",
    name: "Kigali City Day",
    collection: "CITY_TOUR",
    destination: "Kigali",
    durationDays: 1,
    maxParticipants: 12,
    currency: "USD",
    prices: [usd(60), usd(90), usd(120)],
    priceChild: usd(40),
    description:
      "Africa's cleanest capital in a day: the Genocide Memorial, Kimironko market, craft studios, the hills' viewpoints and lunch in a local restaurant.",
    pickupInfo: "Pickup from your Kigali hotel at 9am.",
    activities: ["Genocide Memorial", "Kimironko market", "Craft studios"],
    images: [P("film-kigali-roundabout.jpg"), P("kigali-skyline.jpg"), P("film-basket-weaver.jpg"), P("film-kigali-dance.jpg")],
    itinerary: [
      "Kigali Genocide Memorial in the morning, then Kimironko market and a basket-weaving studio. Lunch in town, Nyamirambo's streets and a hilltop view at sunset. Back at your hotel by 5pm.",
    ],
    suitability: "All ages. Mostly by vehicle with short walks.",
    inclusions: ["Private vehicle and guide", "Lunch", "Entries and donations on the route"],
    exclusions: ["Shopping", "Tips"],
  },
  {
    slug: "lake-kivu-honeymoon-4-day",
    name: "Lake Kivu Honeymoon",
    collection: "HONEYMOON",
    destination: "Lake Kivu",
    durationDays: 4,
    maxParticipants: 2,
    currency: "USD",
    prices: [usd(1450), usd(1550), usd(1750)],
    description:
      "Four slow days for two on Lake Kivu: a lakeside room, a private boat to the islands, a sunset coffee cruise and dinner on the shore.",
    pickupInfo: "Pickup in Kigali or at the airport.",
    activities: ["Private boat trip", "Coffee cruise", "Lakeside stay"],
    images: [P("lake-kivu-islands.jpeg"), P("film-kivu-boat.jpg"), P("lake-kivu-dusk.jpg"), P("film-kivu-road.jpg")],
    itinerary: [
      "Kigali to the lake along the Congo-Nile road. Lakeside lodge, sunset on the terrace.",
      "Private boat to the islands, a swim and a picnic.",
      "Coffee washing station visit and a sunset cruise. Dinner on the shore.",
      "A slow breakfast and back to Kigali.",
    ],
    suitability: "Couples. Prices are per person, two sharing.",
    inclusions: ["Three nights in a lakeside room, half board", "Private boat trips", "Private transfers"],
    exclusions: ["Drinks", "Spa treatments", "Tips"],
  },
];

/* ------------------------------------------------------------ Tembera i Wacu */

const TEMBERA_INCLUDES = (nights: number) => [
  "Return transport from Kigali by coach, together",
  "Every meal on the journey",
  ...(nights > 0 ? [`${nights} ${nights === 1 ? "night" : "nights"} of accommodation, two sharing`] : []),
  "A Thrill Rwanda guide throughout",
  "Park and activity entries on the plan",
];
const TEMBERA_EXCLUDES = ["Drinks beyond those served with meals", "Personal spending", "Travel insurance"];
const TEMBERA_SUITS =
  "Open to everyone; children travel with an adult. Some walking on uneven ground. Tell us about any dietary or access needs when you book.";

/** The common terms: guaranteed once 8 book, 20% to book, the rest in up to three parts. */
const tembera = {
  collection: "TEMBERA" as const,
  series: "tembera-i-wacu",
  currency: "RWF" as const,
  maxParticipants: 20,
  minToRun: 8,
  depositPercent: 20,
  instalments: 3,
  pickupInfo: "Departure from Kigali (Nyabugogo or the city centre) at 6:30am; the meeting point is in your confirmation.",
  suitability: TEMBERA_SUITS,
  exclusions: TEMBERA_EXCLUDES,
};

export const temberaEditions: TripSeed[] = [
  {
    ...tembera,
    slug: "tembera-akagera-day-out",
    name: "Tembera i Wacu: Akagera Day Out",
    destination: "Akagera National Park",
    parks: ["akagera"],
    durationDays: 1,
    prices: [65_000, 85_000, 210_000],
    priceChild: 45_000,
    description: "Lions, giraffes and hippos in a day: Rwanda's savannah, with lunch by Lake Ihema and back in Kigali for dinner.",
    activities: ["Game drive", "Lake Ihema", "Lunch in the park"],
    images: [P("film-giraffes-akagera.jpg"), P("film-lions-akagera.jpg"), P("akagera-safari-vehicle.jpg")],
    itinerary: [
      "6:30am from Kigali. Game drive through the south of the park, lunch by Lake Ihema, an afternoon drive on the plains and back in Kigali by 8pm.",
    ],
    inclusions: TEMBERA_INCLUDES(0),
    departures: [
      { startsOn: "2026-12-19" },
      { startsOn: "2027-01-16" },
      { startsOn: "2027-02-13" },
      { startsOn: "2027-03-13" },
      { startsOn: "2027-04-10" },
      { startsOn: "2027-05-08" },
    ],
  },
  {
    ...tembera,
    slug: "tembera-nyanza-huye-heritage-day",
    name: "Tembera i Wacu: Nyanza and Huye Heritage Day",
    destination: "Nyanza and Huye",
    durationDays: 1,
    prices: [45_000, 55_000, 95_000],
    priceChild: 30_000,
    description: "The King's Palace at Nyanza with its long-horned Inyambo cattle, and the Ethnographic Museum in Huye: Rwanda's story in a day.",
    activities: ["King's Palace", "Inyambo cattle", "Ethnographic Museum"],
    images: [P("kings-palace-nyanza.jpg"), P("intore-dancers.jpg"), P("film-intore-dancer.jpg")],
    itinerary: [
      "6:30am from Kigali to the King's Palace at Nyanza and the Inyambo cattle, lunch in Huye, the Ethnographic Museum, and back in Kigali by 7pm.",
    ],
    inclusions: TEMBERA_INCLUDES(0),
    departures: [{ startsOn: "2027-01-09" }, { startsOn: "2027-02-27" }, { startsOn: "2027-04-24" }],
  },
  {
    ...tembera,
    slug: "tembera-musanze-weekend",
    name: "Tembera i Wacu: Weekend in Musanze",
    destination: "Volcanoes National Park",
    parks: ["volcanoes"],
    durationDays: 2,
    prices: [145_000, 175_000, 260_000],
    priceChild: 95_000,
    singleSupplement: 35_000,
    description: "A weekend under the volcanoes: the twin lakes of Burera and Ruhondo, the Musanze caves and a village evening with music and dance.",
    activities: ["Twin lakes boat trip", "Musanze caves", "Cultural village"],
    images: [P("film-sabyinyo-tea.jpg"), P("volcanoes-summit-mist.jpeg"), P("film-intore-dancer.jpg")],
    itinerary: [
      "Saturday: Kigali to Musanze, the caves after lunch, and an evening at the cultural village with dinner and dance.",
      "Sunday: boat trip on the twin lakes, lunch by the water and back in Kigali by evening.",
    ],
    inclusions: TEMBERA_INCLUDES(1),
    departures: [
      { startsOn: "2026-12-12" },
      { startsOn: "2027-01-23" },
      { startsOn: "2027-02-20" },
      { startsOn: "2027-03-20" },
      { startsOn: "2027-04-17" },
    ],
  },
  {
    ...tembera,
    slug: "tembera-lake-kivu-weekend",
    name: "Tembera i Wacu: Lake Kivu Weekend",
    destination: "Lake Kivu",
    durationDays: 2,
    prices: [135_000, 160_000, 230_000],
    priceChild: 90_000,
    singleSupplement: 30_000,
    description: "Sun, sand and a boat on the lake: a weekend in Rubavu with a sunset cruise and the hot springs.",
    activities: ["Boat trip", "Hot springs", "Beach time"],
    images: [P("film-kivu-road.jpg"), P("lake-kivu-dusk.jpg"), P("lake-kivu-fishermen.jpg")],
    itinerary: [
      "Saturday: Kigali to Rubavu, lunch by the beach, a sunset boat trip and dinner on the shore.",
      "Sunday: the Nyamyumba hot springs and a slow lunch, then back to Kigali.",
    ],
    inclusions: TEMBERA_INCLUDES(1),
    departures: [{ startsOn: "2027-01-02" }, { startsOn: "2027-01-30" }, { startsOn: "2027-03-06" }, { startsOn: "2027-04-03" }],
  },
  {
    ...tembera,
    slug: "tembera-nyungwe-kivu-long-weekend",
    name: "Tembera i Wacu: Nyungwe and Kivu Long Weekend",
    destination: "Nyungwe National Park",
    parks: ["nyungwe"],
    durationDays: 3,
    prices: [285_000, 360_000, 520_000],
    priceChild: 190_000,
    singleSupplement: 60_000,
    description: "Three days for the public holidays: the canopy walkway above one of Africa's oldest rainforests, a waterfall trail and a night by Lake Kivu.",
    activities: ["Canopy walkway", "Waterfall trail", "Lake Kivu"],
    images: [P("film-nyungwe-canopy.jpg"), P("film-waterfall.jpg"), P("film-kivu-boat.jpg")],
    itinerary: [
      "Day 1: Kigali to Nyungwe through Huye, the canopy walkway in the afternoon.",
      "Day 2: a waterfall trail in the morning, then down to Lake Kivu at Rusizi or Karongi.",
      "Day 3: a boat on the lake, lunch, and the drive back to Kigali.",
    ],
    inclusions: TEMBERA_INCLUDES(2),
    departures: [
      { startsOn: "2026-12-25", note: "Christmas" },
      { startsOn: "2027-01-30", note: "Heroes' Day weekend" },
      { startsOn: "2027-03-26", note: "Easter" },
      { startsOn: "2027-07-02", note: "Liberation Day weekend" },
      { startsOn: "2027-08-06", note: "Umuganura" },
    ],
  },
  {
    ...tembera,
    slug: "tembera-explorer-5-day",
    name: "Tembera i Wacu: Explorer",
    destination: "Akagera National Park",
    parks: ["akagera"],
    durationDays: 5,
    prices: [590_000, 720_000, 1_050_000],
    priceChild: 390_000,
    singleSupplement: 120_000,
    description: "Five days across Rwanda for annual leave or a visit home: the savannah of Akagera, the volcanoes of Musanze and the shore of Lake Kivu.",
    activities: ["Game drives", "Twin lakes", "Lake Kivu", "Cultural village"],
    images: [P("film-game-drive.jpg"), P("film-sabyinyo-tea.jpg"), P("film-kivu-road.jpg"), P("film-hippo-akagera.jpg")],
    itinerary: [
      "Day 1: Kigali to Akagera, afternoon game drive and boat trip.",
      "Day 2: morning game drive, then across the country to Musanze.",
      "Day 3: twin lakes and the cultural village (gorilla trek can be added).",
      "Day 4: to Rubavu on Lake Kivu, boat trip at sunset.",
      "Day 5: hot springs in the morning, back to Kigali.",
    ],
    inclusions: TEMBERA_INCLUDES(4),
    departures: [
      { startsOn: "2026-12-28", note: "Diaspora holidays" },
      { startsOn: "2027-04-05" },
      { startsOn: "2027-07-19", note: "Summer" },
      { startsOn: "2027-08-16", note: "Summer" },
    ],
  },
  {
    ...tembera,
    slug: "tembera-grand-tour-10-day",
    name: "Tembera i Wacu: Grand Tour",
    destination: "Nyungwe National Park",
    parks: ["volcanoes", "akagera", "nyungwe", "gishwati-mukura"],
    durationDays: 10,
    prices: [1_390_000, 1_750_000, 2_600_000],
    priceChild: 950_000,
    singleSupplement: 290_000,
    description: "All of Rwanda in ten days, together: the four national parks, Lake Kivu from north to south, and the royal heritage of Nyanza and Huye.",
    activities: ["All four national parks", "Lake Kivu", "Heritage", "Canopy walkway"],
    images: [P("film-balloon-dawn.jpg"), P("film-nyungwe-canopy.jpg"), P("kings-palace-nyanza.jpg"), P("film-kivu-boat.jpg")],
    itinerary: [
      "Day 1: Kigali city tour and welcome dinner.",
      "Day 2: Akagera, afternoon game drive and boat trip.",
      "Day 3: a full day in Akagera.",
      "Day 4: across the country to Musanze, the caves.",
      "Day 5: twin lakes and the cultural village (gorilla trek can be added).",
      "Day 6: Gishwati-Mukura forest, then Rubavu on Lake Kivu.",
      "Day 7: down the Congo-Nile road along the lake to Karongi.",
      "Day 8: Nyungwe: the canopy walkway.",
      "Day 9: a waterfall trail, then Huye and the Ethnographic Museum.",
      "Day 10: the King's Palace at Nyanza and back to Kigali.",
    ],
    inclusions: TEMBERA_INCLUDES(9),
    departures: [
      { startsOn: "2027-07-12", note: "Summer" },
      { startsOn: "2027-08-09", note: "Summer" },
      { startsOn: "2027-12-18", note: "Diaspora holidays" },
    ],
  },
];
