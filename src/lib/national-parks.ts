/**
 * Rwanda's four national parks, in our own words. Photographs are our own
 * film stills and photos, or Visit Rwanda images used with permission
 * (docs/PHOTO_SOURCES.md). `x`/`y` place each park on our relief map
 * (src/lib/rwanda-journey.ts RELIEF_MAP), in percent.
 */

export type Park = {
  id: string;
  name: string;
  region: string;
  title: string;
  intro: string;
  body: string;
  highlights: string[];
  bestFor: string;
  /** Left out where we hold no photograph of the park itself: its map stands in. */
  image?: string;
  imageAlt?: string;
  /** Where the subject sits, so the words at the foot of the hero stay off it. */
  imagePosition?: string;
  /** A second, smaller photograph. */
  detail?: { src: string; alt: string };
  /** What a visitor does here, each shown in its own photograph of the place. Text-only things go in the story. */
  doing: { title: string; line: string; image: string; alt: string; position?: string }[];
  /** Where people sleep nearby, in general terms: no property is named without an agreement. */
  stay?: string;
  /** Lines for "at a glance" that come from the facts registry: shown only while the fact is in date. */
  registry?: { label: string; key: string }[];
  pins: { x: number; y: number }[];
  links: { href: string; label: string }[];
  /** The park's own page: the longer story, in our words. */
  story: { heading: string; paragraphs: string[] }[];
  /** Figures as the official tourism board states them, linked under the list. */
  facts: { label: string; value: string }[];
  goodToKnow: string[];
  source: { name: string; url: string; checked: string };
  /** Other pages of the same source that statements on this page rest on, linked beside it. */
  moreSources?: { name: string; url: string; checked: string }[];
  /**
   * What the park charges, as facts-registry keys (src/lib/facts.ts): the page prints each
   * figure from the registry, only while that fact is in date, and links the guide that
   * gives every rate with its source.
   */
  fees?: { label: string; key: string }[];
  feesGuide?: { href: string; label: string };
};

export const parkPath = (park: Pick<Park, "id">) => `${PARKS_PATH}/${park.id}`;

/** The park ids a trip form may send; anything else is dropped. */
export const PARK_IDS = ["volcanoes", "akagera", "nyungwe", "gishwati-mukura"] as const;

export const PARK_NAMES: Record<string, string> = {
  volcanoes: "Volcanoes National Park",
  akagera: "Akagera National Park",
  nyungwe: "Nyungwe National Park",
  "gishwati-mukura": "Gishwati-Mukura National Park",
};

/** The trips that visit a park: ticked for it in Admin, or (for older trips) named after it. */
export function tripsInPark<T extends { parks: string[]; destination: string }>(parkId: string, trips: T[]) {
  const name = PARK_NAMES[parkId]?.toLowerCase().split(" ")[0] ?? parkId;
  return trips.filter((trip) =>
    trip.parks.length ? trip.parks.includes(parkId) : trip.destination.toLowerCase().startsWith(name),
  );
}

export const PARKS_PATH = "/national-parks";

export const parks: Park[] = [
  {
    id: "volcanoes",
    name: "Volcanoes National Park",
    region: "Northern Rwanda, in the Virunga volcanoes",
    title: "Where the mountain gorillas live",
    intro: "A chain of extinct and dormant volcanoes on the borders with Uganda and the DR Congo, cloaked in bamboo and montane forest.",
    body: "This is the park that put Rwanda on the map: families of habituated mountain gorillas live on these slopes, and a morning trek to spend an hour with one is the trip most visitors come for. The same forests hold golden monkeys, and the trails lead to crater lakes and to the site of the research centre Dian Fossey founded. Treks start at the park headquarters in Kinigi.",
    highlights: ["Gorilla trekking", "Golden monkeys", "Dian Fossey's research site", "Volcano and crater-lake hikes"],
    bestFor: "Gorillas, hiking and cool mountain air.",
    image: "/media/photos/gorilla-bamboo.jpg",
    imagePosition: "60% 38%",
    imageAlt: "A mountain gorilla eating in the bamboo, Volcanoes National Park",
    detail: { src: "/media/photos/virunga-mist.jpg", alt: "Cloud over a Virunga volcano" },
    doing: [
      { title: "Meet a gorilla family", line: "Rangers lead you up from Kinigi, and you spend an hour with one habituated family.", image: "/media/photos/gorilla-infant.jpg", alt: "A young mountain gorilla looking out through the leaves" },
      { title: "Climb above the clouds", line: "Longer hikes go to Bisoke's crater lake, or to the saddle where Dian Fossey worked.", image: "/media/photos/volcanoes-summit-mist.jpeg", alt: "A ranger above the clouds in the Virungas" },
      { title: "Stay for the farmland", line: "Tea, village visits, canoeing and cycling on the lower slopes around Musanze.", image: "/media/photos/mount-sabyinyo.jpg", alt: "Mount Sabyinyo above farmland" },
    ],
    stay: "From simple guesthouses in Musanze to lodges by the park. Treks start early at Kinigi, so sleep close to it.",
    pins: [{ x: 33.7, y: 24.3 }],
    links: [
      { href: "/tours", label: "Gorilla trips" },
      { href: "/guides/rwanda-gorilla-permit-price", label: "Gorilla permit prices" },
      { href: "/guides/how-to-book-a-gorilla-permit-in-rwanda", label: "How to book a gorilla permit" },
    ],
    fees: [
      { label: "Gorilla permit, foreign visitors", key: "gorilla-permit-standard" },
      { label: "Gorilla permit, African citizens and residents", key: "gorilla-permit-promo-african" },
      { label: "Gorilla permit, Rwandan and EAC citizens", key: "gorilla-permit-promo-rwandan-eac" },
      { label: "Golden monkey permit, foreign visitors", key: "golden-monkey-permit" },
    ],
    feesGuide: { href: "/guides/rwanda-gorilla-permit-price", label: "Rwanda gorilla permit price" },
    story: [
      {
        heading: "A wall of volcanoes",
        paragraphs: [
          "Five volcanoes of the Virunga range rise along Rwanda's north-western border: Karisimbi, the highest, then Bisoke with the crater lake on its summit, Sabyinyo, Gahinga and Muhabura. Their slopes step up through farmland, bamboo, montane forest and open heath, often in cloud.",
          "The park protects those slopes, and with them the mountain gorillas that made the Virungas famous.",
        ],
      },
      {
        heading: "The gorilla trek",
        paragraphs: [
          "Each trek follows one habituated gorilla family. Rangers brief you at the park headquarters in Kinigi, then you walk into the forest with a guide and trackers who know where the family slept the night before. The walk can be short or long, depending on where the gorillas have moved.",
          "Once you reach them you spend an hour close by, watching a family go about its day. Permits are limited each day, so we book them as soon as your dates are set.",
        ],
      },
      {
        heading: "More than gorillas",
        paragraphs: [
          "Golden monkeys live in the bamboo and are lively company on a shorter trek. Longer hikes climb to Bisoke's crater lake, or to the saddle between Karisimbi and Bisoke where Dian Fossey founded the Karisoke Research Centre in 1967 and where she is buried.",
          "Around the park there is Buhanga Eco-Park's old forest, the Musanze caves, the twin lakes Burera and Ruhondo, and village visits, canoeing and cycling on the lower slopes.",
        ],
      },
    ],
    facts: [
      { label: "Highest peak", value: "Karisimbi, 4,507 m" },
      { label: "Volcanoes in the park", value: "Karisimbi, Bisoke, Sabyinyo, Gahinga, Muhabura" },
      { label: "Bird species", value: "About 200" },
      { label: "Where treks start", value: "Park headquarters, Kinigi" },
    ],
    goodToKnow: [
      "Wear sturdy clothes and solid walking shoes; bring a light waterproof and gaiters in case of rain.",
      "Gorilla permits are limited each day, so book well in advance.",
      "Musanze is the nearest town, with stays from simple guesthouses to lodges by the park.",
    ],
    source: { name: "Visit Rwanda", url: "https://visitrwanda.com/destinations/volcanoes-national-park/", checked: "2026-12-10" },
    // Where treks start and the daily permit limit; the Karisoke Research Centre and Dian Fossey's grave.
    moreSources: [
      { name: "Visit Rwanda's gorilla tracking page", url: "https://visitrwanda.com/interests/gorilla-tracking/", checked: "2026-12-10" },
      { name: "Visit Rwanda's hiking page", url: "https://visitrwanda.com/interests/hiking/", checked: "2026-12-10" },
    ],
  },
  {
    id: "akagera",
    name: "Akagera National Park",
    region: "Eastern Rwanda, on the Tanzanian border",
    title: "Rwanda's savannah, and its Big Five",
    intro: "Warm, low-lying plains of grassland, woodland and wetland, threaded with lakes along the Akagera river.",
    body: "Akagera is Rwanda's safari park. Lions and rhinos have been brought back, so a game drive here can mean the Big Five, along with giraffes, zebras, hippos and a huge variety of birds. Boat trips on Lake Ihema bring you close to hippos and crocodiles, and the park is near enough to Kigali for a day trip.",
    highlights: ["Game drives", "Lions, elephants, rhinos, buffalo and leopards", "Giraffes and zebras", "Boat trips on Lake Ihema"],
    bestFor: "A classic safari, close to Kigali.",
    image: "/media/photos/akagera-zebras.jpg",
    imageAlt: "Zebras and giraffes on the savannah in Akagera National Park",
    detail: { src: "/media/photos/akagera-elephant.jpg", alt: "An elephant raising its trunk in Akagera National Park" },
    doing: [
      { title: "Drive out at first light", line: "Lions, leopards, elephants, buffalo and rhinos, with giraffes and zebras on the open plains.", image: "/media/photos/akagera-zebra-track.jpg", alt: "Zebras crossing a wet track in Akagera National Park" },
      { title: "Cross Lake Ihema by boat", line: "Large pods of hippos, crocodiles on the banks and an island crowded with birds.", image: "/media/photos/akagera-hippo.jpg", alt: "A hippo at the water's edge in Akagera" },
      { title: "See it from the air", line: "A hot-air balloon at dawn, over the lakes and the savannah.", image: "/media/photos/akagera-lake.jpg", alt: "Lakes and savannah in Akagera from the air" },
    ],
    stay: "Inside the park at a lodge, at a bush camp in the north at select periods, or camping at set sites.",
    pins: [{ x: 85.1, y: 39.7 }],
    links: [
      { href: "/tours", label: "Akagera trips" },
      { href: "/tembera-iwacu", label: "Tembera i Wacu: Akagera day out" },
      { href: "/guides/akagera-national-park-entrance-fees", label: "Akagera entrance fees" },
    ],
    fees: [
      { label: "Day or night entry, Rwandan and EAC citizens", key: "akagera-entry-citizen" },
      { label: "Day or night entry, foreign residents of Rwanda and the EAC", key: "akagera-entry-foreign-resident" },
      { label: "Day or night entry, international visitors", key: "akagera-entry-international" },
      { label: "Boat trip on Lake Ihema", key: "akagera-boat-trip" },
    ],
    feesGuide: { href: "/guides/akagera-national-park-entrance-fees", label: "Akagera National Park entrance fees" },
    story: [
      {
        heading: "Savannah, lakes and wetland",
        paragraphs: [
          "Akagera is different from the rest of Rwanda: low, warm and open. Rolling grassland and acacia woodland run down to a chain of lakes and papyrus swamps along the Akagera river and the border with Tanzania.",
          "Wide views make it the best place in the country for a game drive, and the light at dawn and dusk is spectacular.",
        ],
      },
      {
        heading: "The return of the Big Five",
        paragraphs: [
          "The park is run in partnership with African Parks. Poaching has been brought to a record low, lions were brought in from South Africa and are breeding, and eastern black rhinos have been returned to the park.",
          "Today a drive can bring lions, leopards, elephants, buffalo and rhinos, as well as giraffes, zebras, antelope, baboons and an extraordinary number of birds.",
        ],
      },
      {
        heading: "On the water",
        paragraphs: [
          "A boat trip on Lake Ihema is a highlight of any visit: large pods of hippos, Nile crocodiles basking on the banks, and waterbirds crowding the island in the middle of the lake.",
        ],
      },
    ],
    facts: [
      { label: "Eastern black rhinos reintroduced", value: "18" },
      { label: "Bird species", value: "About 490" },
      { label: "Managed with", value: "African Parks" },
      { label: "How to explore", value: "By vehicle only, with a tour operator or self-drive" },
      { label: "Night drives", value: "Individual seats in the park's own vehicle" },
    ],
    goodToKnow: [
      "The park is explored by vehicle only: with a tour operator such as us, or self-drive. The park recommends taking a guide, booked through the park.",
      "You can sleep inside the park: at a lodge, at a bush camp in the north at select periods, or camping at set sites.",
      "It is close enough to Kigali for a long day trip; a night inside gives the best game drives.",
    ],
    source: { name: "Visit Rwanda", url: "https://visitrwanda.com/destinations/akagera-national-park/", checked: "2026-12-10" },
  },
  {
    id: "nyungwe",
    name: "Nyungwe National Park",
    region: "South-western Rwanda, near Lake Kivu",
    title: "An ancient rainforest, from above",
    intro: "One of the oldest rainforests in Africa, covering steep mountains in the south-west.",
    body: "Nyungwe is Rwanda's primate forest. Chimpanzees live here alongside many other monkeys, including large troops of colobus, and the forest is famous for its birds and orchids. The canopy walkway, a suspension bridge strung between the treetops, gives a view few rainforests offer. Tea estates line the roads at its edge.",
    highlights: ["Chimpanzee tracking", "Canopy walkway", "Colobus monkeys", "Forest hikes and waterfalls"],
    bestFor: "Primates, birds and forest walks.",
    image: "/media/photos/nyungwe-canopy-walkway.jpg",
    imageAlt: "The canopy walkway over Nyungwe forest",
    detail: { src: "/media/photos/nyungwe-road.jpg", alt: "The road through Nyungwe forest" },
    doing: [
      { title: "Walk above the trees", line: "The canopy walkway hangs over the forest, with the valley falling away below.", image: "/media/photos/nyungwe-canopy-friends.jpg", alt: "Friends taking a photograph on the Nyungwe canopy walkway" },
      { title: "Find the primates", line: "Chimpanzees at dawn, and large troops of black-and-white colobus.", image: "/media/photos/nyungwe-colobus.jpg", alt: "Colobus monkeys in Nyungwe forest" },
      { title: "Follow a trail to water", line: "Forest paths lead on from the walkway to waterfalls.", image: "/media/photos/nyungwe-waterfall.jpg", alt: "A waterfall in Nyungwe forest" },
    ],
    stay: "Chimpanzee tracking starts before dawn, so a night close to the park makes the morning possible.",
    pins: [{ x: 20.1, y: 77.3 }],
    links: [
      { href: "/tours", label: "Nyungwe trips" },
      { href: "/tembera-iwacu", label: "Tembera i Wacu: Nyungwe and Kivu" },
      { href: "/guides/nyungwe-canopy-walk-and-chimpanzee-trekking-prices", label: "Canopy walk and chimpanzee prices" },
    ],
    fees: [
      { label: "Park entry, Rwandan and EAC citizens", key: "nyungwe-entry-citizen" },
      { label: "Park entry, international visitors", key: "nyungwe-entry-international" },
      { label: "Canopy walk, Rwandan and EAC citizens", key: "nyungwe-canopy-citizen" },
      { label: "Canopy walk, international visitors", key: "nyungwe-canopy-international" },
      { label: "Chimpanzee tracking, international visitors", key: "nyungwe-chimp-international" },
    ],
    feesGuide: {
      href: "/guides/nyungwe-canopy-walk-and-chimpanzee-trekking-prices",
      label: "Nyungwe canopy walk and chimpanzee trekking prices",
    },
    story: [
      {
        heading: "One of Africa's oldest rainforests",
        paragraphs: [
          "Nyungwe covers steep, misty mountains in the south-west, on the Albertine Rift. It is one of the oldest rainforests in Africa: tall hardwoods, tree ferns, orchids and a constant chorus of birds.",
        ],
      },
      {
        heading: "Primates in the canopy",
        paragraphs: [
          "Chimpanzees live here with a dozen other kinds of primate, among them the L'Hoest's monkey found only in this part of Africa, and large troops of black-and-white colobus. Chimpanzee tracking starts early in the morning, when the chimps are most active.",
        ],
      },
      {
        heading: "The canopy walkway",
        paragraphs: [
          "A suspension bridge strung between the treetops takes you out over the forest at canopy height, with the valley falling away below. Trails lead on to waterfalls, and tea estates line the roads at the forest's edge.",
        ],
      },
    ],
    facts: [
      { label: "Primate species", value: "Chimpanzees and 12 others" },
      { label: "Found only in the region", value: "L'Hoest's monkey (Albertine Rift)" },
      { label: "Signature walk", value: "The canopy walkway, 160 m long and 70 m high" },
    ],
    goodToKnow: [
      "Bring a waterproof: it rains often in the forest, even in the dry seasons.",
      "Chimpanzee tracking starts before dawn, so plan a night close to the park.",
      "Nyungwe pairs naturally with Lake Kivu on the way back north.",
    ],
    source: { name: "Visit Rwanda", url: "https://visitrwanda.com/destinations/nyungwe-national-park/", checked: "2026-12-09" },
    // The length and height of the canopy walkway.
    moreSources: [{ name: "Visit Rwanda's canopy walkway page", url: "https://visitrwanda.com/interests/canopy-walkway/", checked: "2026-12-10" }],
  },
  {
    id: "gishwati-mukura",
    name: "Gishwati-Mukura National Park",
    region: "Western Rwanda",
    title: "Rwanda's newest park, two forests in one",
    intro: "Rwanda's fourth national park joins two separate forests: the larger Gishwati and the smaller Mukura.",
    body: "Gishwati-Mukura is quiet and little visited, which is its charm. The forests are home to a small group of chimpanzees, golden, blue and L'Hoest's monkeys, and many forest birds, and local community guides lead the walks. It sits between Lake Kivu and the volcanoes, so it fits into a trip along the western side of the country.",
    highlights: ["Chimpanzees", "Golden, blue and L'Hoest's monkeys", "Birdwatching", "Community-led walks"],
    bestFor: "Quiet forest walks off the usual route.",
    doing: [],
    pins: [
      { x: 27.3, y: 42.3 },
      { x: 35.1, y: 54.1 },
    ],
    links: [{ href: "/enquire", label: "Ask us to plan a visit" }],
    story: [
      {
        heading: "Two forests on the Congo-Nile divide",
        paragraphs: [
          "Gishwati and Mukura sit on the ridge that divides the Congo and Nile watersheds, in the biodiverse Albertine Rift. The forests were nearly lost to resettlement, mining and grazing; becoming a national park in 2015 began their recovery.",
        ],
      },
      {
        heading: "Chimpanzees and forest birds",
        paragraphs: [
          "Gishwati's small chimpanzee group lives alongside golden, L'Hoest's and blue monkeys, and both forests are rich in birds, including species found only in the Albertine Rift.",
          "Visits began in 2019: guided nature walks, chimp and monkey tracking, birdwatching and a walk to the waterfalls.",
        ],
      },
      {
        heading: "With the community",
        paragraphs: [
          "Around the park, local families host farm stays, cultural dance, handicrafts, beekeeping, a tea plantation tour and time with traditional healers. Visiting helps the forest and the people living beside it.",
        ],
      },
    ],
    facts: [
      { label: "Size", value: "34 km² plus a buffer zone" },
      { label: "Chimpanzees in Gishwati", value: "A group of about 20" },
      { label: "Bird species seen", value: "232 in Gishwati, 163 in Mukura" },
      { label: "National park since", value: "2015" },
    ],
    goodToKnow: [
      "It is quiet and little visited: book walks ahead so guides are ready.",
      "It fits between Lake Kivu and the volcanoes on a trip along the west.",
    ],
    source: { name: "Visit Rwanda", url: "https://visitrwanda.com/destinations/gishwati-mukura-national-park/", checked: "2026-12-09" },
  },
];
