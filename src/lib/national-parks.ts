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
  /** A second, smaller photograph. */
  detail?: { src: string; alt: string };
  pins: { x: number; y: number }[];
  links: { href: string; label: string }[];
};

export const PARKS_PATH = "/rwanda/national-parks";

export const parks: Park[] = [
  {
    id: "volcanoes",
    name: "Volcanoes National Park",
    region: "Northern Rwanda · the Virunga volcanoes",
    title: "Where the mountain gorillas live",
    intro: "A chain of extinct and dormant volcanoes on the borders with Uganda and the DR Congo, cloaked in bamboo and montane forest.",
    body: "This is the park that put Rwanda on the map: families of habituated mountain gorillas live on these slopes, and a morning trek to spend an hour with one is the trip most visitors come for. The same forests hold golden monkeys, and the trails lead to crater lakes and the old research camp of Dian Fossey. Treks start at the park headquarters in Kinigi, near Musanze.",
    highlights: ["Gorilla trekking", "Golden monkeys", "Dian Fossey's research site", "Volcano and crater-lake hikes"],
    bestFor: "Gorillas, hiking and cool mountain air.",
    image: "/media/photos/silverback-bamboo.jpg",
    imageAlt: "A silverback mountain gorilla in bamboo forest, Volcanoes National Park",
    detail: { src: "/media/photos/virunga-volcano.jpg", alt: "Cloud over a Virunga volcano" },
    pins: [{ x: 33.7, y: 24.3 }],
    links: [
      { href: "/tours", label: "Gorilla trips" },
      { href: "/guides/rwanda-gorilla-permit-price", label: "Gorilla permit prices" },
    ],
  },
  {
    id: "akagera",
    name: "Akagera National Park",
    region: "Eastern Rwanda · on the Tanzanian border",
    title: "Rwanda's savannah, and its Big Five",
    intro: "Warm, low-lying plains of grassland, woodland and wetland, threaded with lakes along the Akagera river.",
    body: "Akagera is Rwanda's safari park. Lions and rhinos have been brought back, so a game drive here can mean the Big Five, along with giraffes, zebras, hippos and a huge variety of birds. Boat trips on Lake Ihema bring you close to hippos and crocodiles, and the park is near enough to Kigali for a day trip.",
    highlights: ["Game drives", "Lions, elephants, rhinos, buffalo and leopards", "Giraffes and zebras", "Boat trips on Lake Ihema"],
    bestFor: "A classic safari, close to Kigali.",
    image: "/media/photos/film-giraffes-akagera.jpg",
    imageAlt: "Giraffes on the savannah in Akagera National Park",
    detail: { src: "/media/photos/film-elephant-akagera.jpg", alt: "An elephant in Akagera National Park" },
    pins: [{ x: 85.1, y: 39.7 }],
    links: [
      { href: "/tours", label: "Akagera trips" },
      { href: "/tembera-iwacu", label: "Tembera i Wacu: Akagera day out" },
    ],
  },
  {
    id: "nyungwe",
    name: "Nyungwe National Park",
    region: "South-western Rwanda · near Lake Kivu",
    title: "An ancient rainforest, from above",
    intro: "One of the oldest rainforests in Africa, covering steep mountains in the south-west.",
    body: "Nyungwe is Rwanda's primate forest. Chimpanzees live here alongside many other monkeys, including large troops of colobus, and the forest is famous for its birds and orchids. The canopy walkway, a suspension bridge strung between the treetops, gives a view few rainforests offer. Tea estates line the roads at its edge.",
    highlights: ["Chimpanzee tracking", "Canopy walkway", "Colobus monkeys", "Forest hikes and waterfalls"],
    bestFor: "Primates, birds and forest walks.",
    image: "/media/photos/nyungwe-canopy-walk.jpeg",
    imageAlt: "The canopy walkway over Nyungwe forest",
    detail: { src: "/media/photos/nyungwe-colobus.jpg", alt: "Colobus monkeys in Nyungwe forest" },
    pins: [{ x: 20.1, y: 77.3 }],
    links: [
      { href: "/tours", label: "Nyungwe trips" },
      { href: "/tembera-iwacu", label: "Tembera i Wacu: Nyungwe and Kivu" },
    ],
  },
  {
    id: "gishwati-mukura",
    name: "Gishwati-Mukura National Park",
    region: "Western Rwanda · two forests",
    title: "Rwanda's newest park, two forests in one",
    intro: "Rwanda's fourth national park joins two separate forests: the larger Gishwati and the smaller Mukura.",
    body: "Gishwati-Mukura is quiet and little visited, which is its charm. The forests are home to a small group of chimpanzees, golden, blue and L'Hoest's monkeys, and many forest birds, and local community guides lead the walks. It sits between Lake Kivu and the volcanoes, so it fits into a trip along the western side of the country.",
    highlights: ["Chimpanzees", "Golden, blue and L'Hoest's monkeys", "Birdwatching", "Community-led walks"],
    bestFor: "Quiet forest walks off the usual route.",
    pins: [
      { x: 27.3, y: 42.3 },
      { x: 35.1, y: 54.1 },
    ],
    links: [{ href: "/enquire", label: "Ask us to plan a visit" }],
  },
];
