/**
 * Photographs whose licence asks for the photographer's name, a link to the
 * original and a link to the licence wherever they are used. They are listed
 * in full at the foot of /about, which stays open whatever Admin → Launch hides, and which
 * every footer links to.
 * Everything else is recorded in docs/PHOTO_SOURCES.md.
 */
const LICENCE = {
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
} as const;

export type PhotoCredit = { src: string; shows: string; by: string; page: string; licence: keyof typeof LICENCE };

export const licenceUrl = (credit: PhotoCredit) => LICENCE[credit.licence];

const LION = { by: "Romain Boisseau", page: "https://www.inaturalist.org/observations/291770610", licence: "CC BY-SA 4.0" } as const;

export const photoCredits: PhotoCredit[] = [
  { src: "/media/photos/akagera-lion-standing.jpg", shows: "A lion walking toward the camera, Akagera", ...LION },
  { src: "/media/photos/akagera-lion.jpg", shows: "A lion in the shade, Akagera", ...LION },
  { src: "/media/photos/golden-monkey.jpg", shows: "A golden monkey, Virunga mountains", by: "Wood Wildlife Photography", page: "https://commons.wikimedia.org/wiki/File:GOLDEN_MONKEY.jpg", licence: "CC BY-SA 4.0" },
  { src: "/media/photos/mount-sabyinyo.jpg", shows: "Mount Sabyinyo", by: "Lionpock", page: "https://commons.wikimedia.org/wiki/File:Mountain_Sabyinyo.jpg", licence: "CC BY-SA 4.0" },
  { src: "/media/photos/intore-leap.jpg", shows: "Intore dancers and drummers", by: "Muhirehussein12", page: "https://commons.wikimedia.org/wiki/File:Ababyinnyi.jpg", licence: "CC BY-SA 4.0" },
  { src: "/media/photos/rwandair-wing.jpg", shows: "Kilimanjaro from a RwandAir window", by: "Adam Jones", page: "https://commons.wikimedia.org/wiki/File:View_of_Mount_Kilimanjaro_from_Window_of_RwandAir_Jet_-_Tanzania_(8928661388).jpg", licence: "CC BY-SA 2.0" },
  { src: "/media/photos/virunga-mist.jpg", shows: "Cloud over the Virunga volcanoes", by: "Bill Hallier, Channel City Camera Club", page: "https://commons.wikimedia.org/wiki/File:Mist_over_Gorilla_Mountain_Rwanda_by_Bill_Hallier.jpg", licence: "CC BY 2.0" },
];
