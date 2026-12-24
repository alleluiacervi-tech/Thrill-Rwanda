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
  /** Where the map camera looks, and from which side. */
  camera: { lon: number; lat: number; zoom: number; bearing: number };
  image: string;
  imageAlt: string;
  /** Silent landscape cut from the brand film. Plays in the map after the camera arrives. */
  video?: string;
  link?: { href: string; label: string };
};

/** The relief image's size, for its aspect ratio. */
/** The country view the satellite map opens on. */
export const RWANDA_VIEW = { lon: 29.9, lat: -1.98, zoom: 7.55, bearing: 0 } as const;

/**
 * The live map: OpenFreeMap's street map (free, no key, OpenStreetMap data)
 * with our own terrain tiles under it for real hills, and Rwanda's border.
 */
export const LIVE_MAP = {
  style: "https://tiles.openfreemap.org/styles/liberty",
  dem: "/media/map/dem/{z}/{x}/{y}.png",
  bounds: [28.75, -2.95, 31.0, -0.95] as [number, number, number, number],
  border: "/media/map/rwanda-border.geojson",
  mask: "/media/map/rwanda-mask.geojson",
  attribution: "Terrain: Mapzen / AWS Terrain Tiles · Border: geoBoundaries",
} as const;

export const RELIEF_MAP = { src: "/media/photos/rwanda-relief.webp", width: 1602, height: 1414 } as const;

/**
 * A thread across the relief, in geographic order: the volcanoes, the lake,
 * the forest, the capital, then the savannah. It shows that the places share
 * one small country. It is not a driving itinerary.
 */
export const JOURNEY_THREAD = ["volcanoes", "musanze", "kivu", "nyungwe", "nyanza", "kigali", "akagera"] as const;

export function journeyThread(stops: JourneyStop[]) {
  return JOURNEY_THREAD.flatMap((id) => {
    const stop = stops.find((s) => s.id === id);
    return stop ? [stop] : [];
  });
}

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
    camera: { lon: 30.0619, lat: -1.9441, zoom: 11.6, bearing: -20 },
    image: "/media/photos/kigali-centre-night.jpg",
    imageAlt: "The centre of Kigali at night",
    video: "/media/videos/places/kigali.mp4",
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
    camera: { lon: 30.72, lat: -1.83, zoom: 10.4, bearing: 25 },
    image: "/media/photos/akagera-zebras.jpg",
    imageAlt: "Zebras and giraffes in Akagera National Park",
    video: "/media/videos/places/akagera-wildlife.mp4",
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
    camera: { lon: 29.55, lat: -1.5, zoom: 11.2, bearing: 0 },
    image: "/media/photos/gorilla-silverback.jpg",
    imageAlt: "A mountain gorilla in Volcanoes National Park",
    video: "/media/videos/places/volcanoes-gorillas.mp4",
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
    camera: { lon: 29.72, lat: -1.47, zoom: 11.0, bearing: -30 },
    image: "/media/posters/crater-lake.webp",
    imageAlt: "A crater lake above the clouds in the Virunga volcanoes",
    video: "/media/videos/places/musanze-volcanoes.mp4",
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
    camera: { lon: 29.25, lat: -1.8, zoom: 9.9, bearing: -60 },
    image: "/media/posters/lake-kivu-aerial.webp",
    imageAlt: "Lake Kivu from above",
    video: "/media/videos/places/lake-kivu.mp4",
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
    camera: { lon: 29.22, lat: -2.48, zoom: 10.6, bearing: 40 },
    image: "/media/photos/nyungwe-canopy-friends.jpg",
    imageAlt: "The suspended canopy walkway over Nyungwe forest",
    video: "/media/videos/places/nyungwe-canopy.mp4",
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
    camera: { lon: 29.75, lat: -2.35, zoom: 11.6, bearing: 10 },
    image: "/media/photos/nyanza-palace-gate.jpg",
    imageAlt: "The King's Palace in Nyanza",
    video: "/media/videos/places/nyanza-inyambo.mp4",
  },
];
