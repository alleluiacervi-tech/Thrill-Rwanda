/**
 * The photo and film library at /experiences/gallery: what a trip looks like,
 * before anyone asks for a quote.
 *
 * Every item says where it came from (docs/PHOTO_SOURCES.md). "own" is only
 * for pictures taken on Thrill Rwanda trips; Visit Rwanda's photographs and
 * stills from the Rwanda film are labelled as theirs, so the page never passes
 * them off as ours. Left out on purpose: venue and RwandAir photographs (reuse
 * not yet confirmed), the colobus photograph (may belong to a hotel), and the
 * one-second place cuts (too short to watch on their own).
 *
 * To add a picture: put the file in /public/media, add a line here with its
 * real pixel size, and list it in docs/PHOTO_SOURCES.md.
 */

import { TEMBERA } from "@/lib/journeys";
import { reels, rwandaFilm, type Crop } from "@/lib/media";
import { PARKS_PATH } from "@/lib/national-parks";
import { photoCredits } from "@/lib/photo-credits";

export const LIBRARY_PATH = "/experiences/gallery";

export type LibrarySource = "own" | "visit-rwanda" | "film" | "credited";

export const sourceLabel: Record<LibrarySource, string> = {
  own: "Taken on a Thrill Rwanda trip",
  "visit-rwanda": "Photograph: Visit Rwanda",
  film: "From the Rwanda film, footage by Visit Rwanda",
  credited: "Photograph used with permission",
};

/** The places a visitor can filter by, each with the page that sells trips there. */
export const libraryPlaces = [
  { id: "volcanoes", label: "Volcanoes & Musanze", link: { href: `${PARKS_PATH}/volcanoes`, label: "Volcanoes National Park" } },
  { id: "akagera", label: "Akagera", link: { href: `${PARKS_PATH}/akagera`, label: "Akagera National Park" } },
  { id: "nyungwe", label: "Nyungwe", link: { href: `${PARKS_PATH}/nyungwe`, label: "Nyungwe National Park" } },
  { id: "kivu", label: "Lake Kivu", link: { href: "/experiences/honeymoon", label: "Lake Kivu journeys" } },
  { id: "kigali", label: "Kigali", link: { href: "/experiences/kigali-city-tour", label: "Kigali city tour" } },
  { id: "culture", label: "Culture & heritage", link: { href: TEMBERA.href, label: `${TEMBERA.name} editions` } },
] as const;

export type LibraryPlace = (typeof libraryPlaces)[number]["id"];

type Base = {
  /** The file, or for a film its video. */
  src: string;
  title: string;
  alt: string;
  /** Unset only for the film, which crosses the whole country. */
  place?: LibraryPlace;
  /** Shown under the title, e.g. the park's full name. */
  where: string;
  source: LibrarySource;
  /** Whose photograph, for a "credited" one added from the dashboard. */
  credit?: string;
  width: number;
  height: number;
};

export type LibraryPhoto = Base & { kind: "photo" };
export type LibraryFilm = Base & Crop & { kind: "film"; poster: string; duration: number; sound: boolean };
export type LibraryItem = LibraryPhoto | LibraryFilm;

const photo = (
  file: string,
  width: number,
  height: number,
  source: LibrarySource,
  place: LibraryPlace,
  where: string,
  title: string,
  alt: string,
): LibraryPhoto => ({ kind: "photo", src: `/media/photos/${file}`, width, height, source, place, where, title, alt });

/** One whose licence asks for the photographer's name (src/lib/photo-credits.ts). */
const licensed = (...args: [string, number, number, LibraryPlace, string, string, string]): LibraryPhoto => {
  const [file, width, height, place, where, title, alt] = args;
  const credit = photoCredits.find((item) => item.src === `/media/photos/${file}`);
  return { ...photo(file, width, height, "credited", place, where, title, alt), credit: credit ? `${credit.by}, ${credit.licence}` : undefined };
};

const reelPlace: Record<string, LibraryPlace> = {
  "/media/videos/mountain-gorilla.m4v": "volcanoes",
  "/media/videos/lake-kivu-aerial.m4v": "kivu",
  "/media/videos/crater-lake.m4v": "volcanoes",
  "/media/videos/cultural-village-drive.m4v": "volcanoes",
};

/** Our own reels, filmed on trips. */
const ownFilms: LibraryFilm[] = reels.map((reel) => ({
  kind: "film",
  src: reel.src,
  poster: reel.poster,
  title: reel.title,
  alt: reel.title,
  place: reelPlace[reel.src],
  where: reel.place,
  source: "own",
  width: reel.width,
  height: reel.height,
  cropTop: reel.cropTop,
  maxZoom: reel.maxZoom,
  duration: reel.duration,
  sound: true,
}));

/** The one-minute film from the homepage, with its sound. */
export const featuredFilm: LibraryFilm = {
  kind: "film",
  src: rwandaFilm.video.hd,
  poster: rwandaFilm.poster.landscape,
  title: "Rwanda in under a minute",
  alt: rwandaFilm.alt,
  where: "Gorillas, savannah, forest, lake and city",
  source: "film",
  width: 1920,
  height: 1080,
  duration: 48,
  sound: true,
};

/**
 * In the order they are shown under "All": places mixed, our own pictures
 * early, so the first screen already looks like a trip.
 */
export const libraryItems: LibraryItem[] = [
  photo("volcanoes-trek.jpeg", 1215, 1215, "own", "volcanoes", "Volcanoes National Park", "On the trail to the gorillas", "Trekkers walking toward the Virunga volcanoes"),
  ownFilms[0]!,
  photo("nyungwe-canopy-walk.jpeg", 1440, 1440, "own", "nyungwe", "Nyungwe National Park", "The canopy walkway", "Suspended canopy walkway over Nyungwe forest"),
  photo("akagera-zebras.jpg", 1920, 1280, "visit-rwanda", "akagera", "Akagera National Park", "Zebras and giraffes", "Zebras and giraffes on the plains of Akagera"),
  photo("lake-kivu-karongi.jpg", 2560, 1439, "visit-rwanda", "kivu", "Karongi, Lake Kivu", "Islands on Lake Kivu", "Wooded islands on Lake Kivu seen from the air"),
  photo("volcanoes-summit-mist.jpeg", 1215, 1215, "own", "volcanoes", "Virunga mountains", "Above the clouds with our rangers", "A park ranger above the cloud line in the Virunga mountains"),
  photo("intore-dancers.jpg", 1500, 1000, "visit-rwanda", "culture", "Nyanza", "Intore dancers", "Intore dancers performing at Nyanza"),
  ownFilms[1]!,
  photo("silverback-bamboo.jpg", 1500, 1000, "visit-rwanda", "volcanoes", "Volcanoes National Park", "A silverback in the bamboo", "A silverback mountain gorilla in bamboo forest"),
  photo("kigali-convention-centre-night.jpeg", 1440, 1440, "own", "kigali", "Kigali", "Kigali after dark", "Kigali Convention Centre lit in the national colours at night"),
  photo("akagera-game-drive.jpg", 2048, 1365, "visit-rwanda", "akagera", "Akagera National Park", "Out on a game drive", "A safari vehicle on the plains of Akagera, with giraffes beyond"),
  photo("nyungwe-canopy-walk-2.jpeg", 1440, 1440, "own", "nyungwe", "Nyungwe National Park", "Walking among the treetops", "A traveller crossing the Nyungwe canopy walkway"),
  photo("lake-kivu-fishermen.jpg", 1500, 1000, "visit-rwanda", "kivu", "Lake Kivu", "Fishermen by an island", "A fishing boat beside an island on Lake Kivu"),
  ownFilms[2]!,
  licensed("akagera-lion-standing.jpg", 1366, 2048, "akagera", "Akagera National Park", "The king, head on", "A male lion walking toward the camera in Akagera"),
  photo("nyanza-palace-gate.jpg", 2560, 1706, "visit-rwanda", "culture", "Nyanza", "The King's Palace", "The King's Palace in Nyanza seen through its reed gate"),
  photo("gorilla-infant.jpg", 2560, 1920, "visit-rwanda", "volcanoes", "Volcanoes National Park", "A young gorilla", "A young mountain gorilla looking out through the leaves"),
  photo("kigali-evening.jpg", 2560, 1668, "visit-rwanda", "kigali", "Kigali", "The city at dusk", "The towers of central Kigali at dusk"),
  photo("nyungwe-tea-road.jpg", 2560, 1438, "visit-rwanda", "nyungwe", "Nyungwe", "The road past the tea", "A road between tea fields and the Nyungwe forest"),
  photo("akagera-elephants.jpg", 2048, 1365, "visit-rwanda", "akagera", "Akagera National Park", "Right of way", "Two elephants on a track in Akagera National Park"),
  ownFilms[3]!,
  licensed("golden-monkey.jpg", 2560, 1707, "volcanoes", "Virunga mountains", "A golden monkey", "A golden monkey on a branch in the Virunga mountains"),
  photo("lake-kivu-kayak.jpg", 2560, 1440, "visit-rwanda", "kivu", "Lake Kivu", "Kayaks by an island", "Kayaks passing an island on Lake Kivu"),
  photo("nyungwe-canopy-friends.jpg", 2560, 1709, "visit-rwanda", "nyungwe", "Nyungwe National Park", "One for the album", "Friends taking a photograph on the Nyungwe canopy walkway"),
  licensed("virunga-mist.jpg", 2560, 1572, "volcanoes", "Virunga volcanoes", "Cloud on the summit", "An aloe in flower with cloud over a Virunga volcano"),
  photo("akagera-safari-vehicle.jpg", 1500, 1000, "visit-rwanda", "akagera", "Akagera National Park", "The view from the vehicle", "Akagera's plains seen from a safari vehicle"),
  photo("nyungwe-waterfall.jpg", 2560, 1707, "visit-rwanda", "nyungwe", "Nyungwe National Park", "A forest waterfall", "A waterfall in Nyungwe forest"),
  photo("kigali-convention-centre.jpg", 2560, 1438, "visit-rwanda", "kigali", "Kigali", "The convention centre and gardens", "Kigali Convention Centre and its gardens from the air"),
  licensed("akagera-lion.jpg", 2048, 1365, "akagera", "Akagera National Park", "A lion in the shade", "The face of a male lion resting in the shade in Akagera"),
  licensed("intore-leap.jpg", 2560, 1707, "culture", "Rwanda", "The dance of heroes", "Intore dancers leaping to the sound of drums"),
  photo("lake-kivu-evening.jpg", 1500, 1124, "visit-rwanda", "kivu", "Lake Kivu", "The islands at dusk", "Islands on Lake Kivu at dusk"),
  licensed("mount-sabyinyo.jpg", 2560, 1554, "volcanoes", "Virunga volcanoes", "Mount Sabyinyo", "Mount Sabyinyo above farmland"),
  photo("akagera-lake.jpg", 2560, 1707, "visit-rwanda", "akagera", "Akagera National Park", "Lakes and savannah", "Lakes and savannah in Akagera from the air"),
  photo("kigali-centre-night.jpg", 2560, 1707, "visit-rwanda", "kigali", "Kigali", "The centre at night", "The centre of Kigali at night, from above"),
  photo("lake-kivu-hills.jpg", 2560, 1546, "visit-rwanda", "kivu", "Lake Kivu", "Above the lake", "Two travellers on a green hillside above Lake Kivu"),
  photo("craft-market.jpg", 2560, 1706, "visit-rwanda", "culture", "Rwanda", "In a craft shop", "A traveller and a stallholder in a craft shop hung with baskets and printed cloth"),
  photo("akagera-hippo.jpg", 1500, 1000, "visit-rwanda", "akagera", "Akagera National Park", "A hippo in the reeds", "A hippo at the water's edge in Akagera"),
];

/** The credit line for one item: "filmed" for a film, "taken" for a photograph. */
export const creditFor = (item: { kind: "photo" | "film"; source: LibrarySource; credit?: string }) =>
  item.kind === "film" && item.source === "own"
    ? "Filmed on a Thrill Rwanda trip"
    : item.source === "credited" && item.credit
      ? `Photograph: ${item.credit}`
      : sourceLabel[item.source];

export const isLibraryPlace = (value: unknown): value is LibraryPlace => libraryPlaces.some((p) => p.id === value);

export const placeFor = (id: LibraryPlace | undefined) => libraryPlaces.find((p) => p.id === id);
