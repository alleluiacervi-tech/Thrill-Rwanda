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

/** A film still is 1600 x 899. */
const still = (file: string, place: LibraryPlace, where: string, title: string, alt: string) =>
  photo(file, 1600, 899, "film", place, where, title, alt);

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
  still("film-giraffes-akagera.jpg", "akagera", "Akagera National Park", "Giraffes on the savannah", "Giraffes in Akagera National Park"),
  photo("lake-kivu-islands.jpeg", 1920, 1079, "visit-rwanda", "kivu", "Lake Kivu", "Islands on Lake Kivu", "Islands on Lake Kivu seen from the air"),
  photo("volcanoes-summit-mist.jpeg", 1215, 1215, "own", "volcanoes", "Virunga mountains", "Above the clouds with our rangers", "A park ranger above the cloud line in the Virunga mountains"),
  photo("intore-dancers.jpg", 1500, 1000, "visit-rwanda", "culture", "Nyanza", "Intore dancers", "Intore dancers performing at Nyanza"),
  ownFilms[1]!,
  photo("silverback-bamboo.jpg", 1500, 1000, "visit-rwanda", "volcanoes", "Volcanoes National Park", "A silverback in the bamboo", "A silverback mountain gorilla in bamboo forest"),
  photo("kigali-convention-centre-night.jpeg", 1440, 1440, "own", "kigali", "Kigali", "Kigali after dark", "Kigali Convention Centre lit in the national colours at night"),
  still("film-game-drive.jpg", "akagera", "Akagera National Park", "Out on a game drive", "A safari vehicle on a game drive in Akagera"),
  photo("nyungwe-canopy-walk-2.jpeg", 1440, 1440, "own", "nyungwe", "Nyungwe National Park", "Walking among the treetops", "A traveller crossing the Nyungwe canopy walkway"),
  photo("lake-kivu-fishermen.jpg", 1500, 1000, "visit-rwanda", "kivu", "Lake Kivu", "Fishermen by an island", "A fishing boat beside an island on Lake Kivu"),
  ownFilms[2]!,
  photo("akagera-lioness.jpg", 1280, 843, "visit-rwanda", "akagera", "Akagera National Park", "A lioness in a tree", "A lioness resting in a tree in Akagera"),
  photo("kings-palace-nyanza.jpg", 1500, 1000, "visit-rwanda", "culture", "Nyanza", "The King's Palace", "The King's Palace in Nyanza"),
  still("film-gorilla-mother.jpg", "volcanoes", "Volcanoes National Park", "A mother and her infant", "A mountain gorilla mother holding her infant"),
  photo("kigali-skyline.jpg", 1280, 853, "visit-rwanda", "kigali", "Kigali", "The Kigali skyline", "The Kigali skyline toward the city centre"),
  still("film-nyungwe-canopy.jpg", "nyungwe", "Nyungwe National Park", "The forest from above", "Rainforest canopy in Nyungwe"),
  still("film-elephant-akagera.jpg", "akagera", "Akagera National Park", "An elephant at the water", "An elephant in Akagera National Park"),
  ownFilms[3]!,
  still("film-kivu-boat.jpg", "kivu", "Lake Kivu", "Out on the lake", "A boat on Lake Kivu"),
  still("film-choir.jpg", "culture", "Rwanda", "A choir in song", "A Rwandan choir singing"),
  photo("virunga-volcano.jpg", 1500, 1000, "visit-rwanda", "volcanoes", "Virunga volcanoes", "Cloud over a volcano", "Cloud over a Virunga volcano"),
  photo("akagera-safari-vehicle.jpg", 1500, 1000, "visit-rwanda", "akagera", "Akagera National Park", "The view from the vehicle", "Akagera's plains seen from a safari vehicle"),
  still("film-waterfall.jpg", "nyungwe", "Nyungwe National Park", "A forest waterfall", "A waterfall in Nyungwe forest"),
  photo("kigali-convention-centre-day.jpg", 1280, 853, "visit-rwanda", "kigali", "Kigali", "The convention centre and gardens", "Kigali Convention Centre and its gardens by day"),
  still("film-lions-akagera.jpg", "akagera", "Akagera National Park", "Lions at rest", "Lions in Akagera National Park"),
  still("film-intore-dancer.jpg", "culture", "Rwanda", "The dance of heroes", "An Intore dancer in traditional dress"),
  photo("lake-kivu-dusk.jpg", 1280, 720, "visit-rwanda", "kivu", "Lake Kivu", "The hills at dusk", "Hills and Lake Kivu at dusk"),
  still("film-sabyinyo-tea.jpg", "volcanoes", "Musanze", "Tea below the volcanoes", "Tea fields below the Virunga volcanoes"),
  still("film-balloon-dawn.jpg", "akagera", "Akagera National Park", "A balloon at dawn", "A hot-air balloon over Akagera at dawn"),
  still("film-kigali-dance.jpg", "kigali", "Kigali", "Dancing in the street", "Dancers on a Kigali street"),
  still("film-kivu-road.jpg", "kivu", "Lake Kivu", "The road along the shore", "The road along the shore of Lake Kivu"),
  still("film-basket-weaver.jpg", "culture", "Rwanda", "Weaving a basket", "A woman weaving a traditional basket"),
  still("film-fish-eagle.jpg", "akagera", "Akagera National Park", "An African fish eagle", "An African fish eagle in Akagera"),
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
