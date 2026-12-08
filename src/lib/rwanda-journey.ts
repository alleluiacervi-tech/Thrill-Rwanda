/**
 * The scroll journey across Rwanda (experiences page): one stop per iconic
 * area, placed on our own relief map (public/media/photos/rwanda-relief.webp,
 * rendered from SRTM elevation data with the geoBoundaries national border).
 *
 * `x` and `y` are the place's position on that image, in percent, from the
 * same projection the map was rendered with. Media is our own footage and
 * film stills, or Visit Rwanda photographs used with permission
 * (docs/PHOTO_SOURCES.md).
 */

export type JourneyStop = {
  id: string;
  place: string;
  /** The pin label on phones. */
  short: string;
  /** Hang the pin label below the point, where a neighbour's label sits above it. */
  labelBelow?: boolean;
  /** Short line under the place name. */
  region: string;
  title: string;
  body: string;
  highlights: string[];
  x: number;
  y: number;
  image: string;
  imageAlt: string;
  /** Our own clip, played while the stop is in view. */
  video?: string;
  link?: { href: string; label: string };
};

/** The relief image's size, for its aspect ratio. */
export const RELIEF_MAP = { src: "/media/photos/rwanda-relief.webp", width: 1602, height: 1414 } as const;

export const journeyStops: JourneyStop[] = [
  {
    id: "kigali",
    short: "Kigali",
    place: "Kigali",
    region: "The capital",
    title: "Where every trip begins",
    body: "A green, hilly, famously clean capital, and the first stop for most visitors. Spend a day before heading out to the parks.",
    highlights: ["Kigali Genocide Memorial", "Kimironko market", "Art galleries and coffee"],
    x: 58.3,
    y: 49.7,
    image: "/media/photos/film-kigali-roundabout.jpg",
    imageAlt: "A roundabout in central Kigali",
    link: { href: "/experiences/kigali-city-tour", label: "Kigali city tour" },
  },
  {
    id: "akagera",
    short: "Akagera",
    place: "Akagera National Park",
    region: "Eastern Rwanda",
    title: "Giraffes on the savannah",
    body: "Rolling grassland, lakes and wetlands along the Tanzanian border: Rwanda's Big Five park, and the place to see giraffes.",
    highlights: ["Lions, elephants, rhinos, buffalo and leopards", "Giraffes and zebras", "Boat trips on Lake Ihema"],
    x: 85.5,
    y: 42.3,
    image: "/media/photos/film-giraffes-akagera.jpg",
    imageAlt: "Giraffes in Akagera National Park",
  },
  {
    id: "volcanoes",
    short: "Volcanoes",
    place: "Volcanoes National Park",
    region: "Northern Rwanda",
    title: "Face to face with mountain gorillas",
    body: "The bamboo and montane forest of the Virunga volcanoes, home to habituated mountain gorilla families.",
    highlights: ["Gorilla trekking", "Golden monkeys", "Hike to Dian Fossey's research site"],
    x: 36.9,
    y: 23.2,
    image: "/media/posters/mountain-gorilla.webp",
    imageAlt: "A mountain gorilla in Volcanoes National Park",
    video: "/media/videos/mountain-gorilla.m4v",
    link: { href: "/guides/rwanda-gorilla-permit-price", label: "Gorilla permit prices" },
  },
  {
    id: "musanze",
    short: "Musanze",
    labelBelow: true,
    place: "Musanze",
    region: "At the foot of the volcanoes",
    title: "Twin lakes and lava caves",
    body: "The town below the Virungas, with lakes Burera and Ruhondo, lava caves and village life on the volcanic slopes.",
    highlights: ["Lakes Burera and Ruhondo", "Musanze caves", "Village and cultural visits"],
    x: 42.8,
    y: 26.3,
    image: "/media/photos/volcanoes-trek.jpeg",
    imageAlt: "Trekkers walking toward the Virunga volcanoes",
  },
  {
    id: "kivu",
    short: "Lake Kivu",
    place: "Lake Kivu",
    region: "Western Rwanda",
    title: "Beaches on a Great Lake",
    body: "Rwanda's shore of one of Africa's Great Lakes: sandy beaches at Rubavu, islands off Karongi and the Congo Nile Trail between them.",
    highlights: ["Rubavu beaches", "Island boat trips", "Congo Nile Trail"],
    x: 21.9,
    y: 36.6,
    image: "/media/posters/lake-kivu-aerial.webp",
    imageAlt: "Lake Kivu from above",
    video: "/media/videos/lake-kivu-aerial.m4v",
  },
  {
    id: "nyungwe",
    short: "Nyungwe",
    place: "Nyungwe Forest",
    region: "South-western Rwanda",
    title: "A walk above the rainforest",
    body: "One of Africa's oldest montane rainforests, with primates in the trees and a walkway strung across the canopy.",
    highlights: ["Canopy walkway", "Chimpanzee tracking", "Colobus monkeys"],
    x: 20.1,
    y: 77.3,
    image: "/media/photos/nyungwe-canopy-walk.jpeg",
    imageAlt: "The suspended canopy walkway over Nyungwe forest",
  },
  {
    id: "nyanza",
    short: "Nyanza",
    place: "Nyanza",
    region: "Southern Rwanda",
    title: "The royal heart of Rwanda",
    body: "The King's Palace, a reconstruction of the traditional royal residence, and the long-horned Inyambo cattle.",
    highlights: ["King's Palace Museum", "Inyambo cattle", "Intore dance"],
    x: 44.2,
    y: 70.6,
    image: "/media/photos/kings-palace-nyanza.jpg",
    imageAlt: "The King's Palace in Nyanza",
  },
];
