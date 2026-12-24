/**
 * Sharper photographs for older ones.
 *
 * Trips keep their photographs' addresses in the database, and the first ones
 * were frames cut from the film or small copies, which look soft on a large
 * screen. This says which photograph replaces which when a trip is shown, so a
 * published trip gets the better picture without being edited and approved
 * again. A photograph uploaded in Admin is never touched.
 */
const at = (file: string) => `/media/photos/${file}`;

const REPLACED: Record<string, string> = {
  "film-balloon-dawn.jpg": "nyungwe-tea-road.jpg",
  "film-basket-weaver.jpg": "craft-market.jpg",
  "film-game-drive.jpg": "akagera-game-drive.jpg",
  "film-giraffes-akagera.jpg": "akagera-zebras.jpg",
  "film-gorilla-face.jpg": "gorilla-silverback.jpg",
  "film-gorilla-mother.jpg": "gorilla-infant.jpg",
  "film-hippo-akagera.jpg": "akagera-hippo.jpg",
  "film-kigali-dance.jpg": "kigali-centre-night.jpg",
  "film-kigali-roundabout.jpg": "kigali-convention-centre.jpg",
  "film-kivu-boat.jpg": "lake-kivu-kayak.jpg",
  "film-kivu-road.jpg": "lake-kivu-hills.jpg",
  "film-lions-akagera.jpg": "akagera-lion.jpg",
  "film-nyungwe-canopy.jpg": "nyungwe-canopy-walkway.jpg",
  "film-sabyinyo-tea.jpg": "mount-sabyinyo.jpg",
  "film-waterfall.jpg": "nyungwe-waterfall.jpg",
  "akagera-lioness.jpg": "akagera-lion.jpg",
  "kigali-skyline.jpg": "kigali-evening.jpg",
  "kings-palace-nyanza.jpg": "nyanza-palace-gate.jpg",
  "lake-kivu-dusk.jpg": "lake-kivu-evening.jpg",
  "lake-kivu-islands.jpeg": "lake-kivu-karongi.jpg",
  "nyungwe-canopy-walk.jpeg": "nyungwe-canopy-friends.jpg",
  "nyungwe-canopy-walk-2.jpeg": "nyungwe-canopy-friends.jpg",
  "virunga-volcano.jpg": "virunga-mist.jpg",
  "volcanoes-trek.jpeg": "volcanoes-bamboo-trek.jpg",
};

/** Where the general replacement would repeat another trip's lead, or miss what the trip is about. */
const FOR_TRIP: Record<string, Record<string, string>> = {
  "gorillas-golden-monkeys-4-day": { "silverback-bamboo.jpg": "golden-monkey.jpg" },
  "rwanda-grand-safari-10-day-comfort": { "film-balloon-dawn.jpg": "akagera-elephants.jpg" },
  "rwanda-grand-safari-10-day-premium": { "film-balloon-dawn.jpg": "akagera-elephants.jpg" },
  "rwanda-classic-5-day": { "volcanoes-trek.jpeg": "gorilla-bamboo.jpg" },
  "conference-gorilla-day": { "volcanoes-summit-mist.jpeg": "virunga-mist.jpg" },
  "tembera-nyungwe-kivu-long-weekend": { "film-nyungwe-canopy.jpg": "nyungwe-canopy-friends.jpg" },
};

/** A trip's photographs as they should be shown: replaced where a better one exists, and none twice. */
export function currentPhotos(slug: string, stored: string[]): string[] {
  const shown = stored.map((src) => {
    const file = src.startsWith("/media/photos/") ? src.slice("/media/photos/".length) : "";
    const next = FOR_TRIP[slug]?.[file] ?? REPLACED[file];
    return next ? at(next) : src;
  });
  return [...new Set(shown)];
}
