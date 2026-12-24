import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { currentPhotos } from "@/lib/photo-updates";
import { photoCredits } from "@/lib/photo-credits";

/** The lists the live database was filled with, before the replacements. */
const TRIPS_AS_STORED = [
  { slug: "gorilla-trek-escape-3-day-comfort", files: ["film-gorilla-face.jpg", "silverback-bamboo.jpg", "volcanoes-trek.jpeg", "film-sabyinyo-tea.jpg"] },
  { slug: "gorilla-trek-escape-3-day-premium", files: ["film-gorilla-mother.jpg", "volcanoes-summit-mist.jpeg", "film-gorilla-face.jpg", "virunga-volcano.jpg"] },
  { slug: "gorillas-golden-monkeys-4-day", files: ["silverback-bamboo.jpg", "film-gorilla-face.jpg", "volcanoes-trek.jpeg"] },
  { slug: "akagera-big-five-2-day", files: ["film-lions-akagera.jpg", "film-giraffes-akagera.jpg", "film-game-drive.jpg", "film-hippo-akagera.jpg"] },
  { slug: "nyungwe-chimps-canopy-3-day", files: ["film-nyungwe-canopy.jpg", "nyungwe-canopy-walk.jpeg", "nyungwe-colobus.jpg", "film-waterfall.jpg"] },
  { slug: "rwanda-classic-5-day", files: ["volcanoes-trek.jpeg", "film-lions-akagera.jpg", "film-game-drive.jpg", "kigali-skyline.jpg"] },
  { slug: "rwanda-classic-7-day", files: ["film-kivu-boat.jpg", "film-gorilla-mother.jpg", "film-giraffes-akagera.jpg", "film-nyungwe-canopy.jpg"] },
  { slug: "rwanda-grand-safari-10-day-comfort", files: ["film-balloon-dawn.jpg", "film-gorilla-face.jpg", "film-lions-akagera.jpg", "kings-palace-nyanza.jpg"] },
  { slug: "rwanda-grand-safari-10-day-premium", files: ["helicopter-safari.jpg", "film-balloon-dawn.jpg", "film-gorilla-mother.jpg", "film-kivu-boat.jpg"] },
  { slug: "conference-gorilla-day", files: ["volcanoes-summit-mist.jpeg", "film-gorilla-face.jpg"] },
  { slug: "kigali-city-day", files: ["film-kigali-roundabout.jpg", "kigali-skyline.jpg", "film-basket-weaver.jpg", "film-kigali-dance.jpg"] },
  { slug: "lake-kivu-honeymoon-4-day", files: ["lake-kivu-islands.jpeg", "film-kivu-boat.jpg", "lake-kivu-dusk.jpg", "film-kivu-road.jpg"] },
  { slug: "tembera-nyungwe-kivu-long-weekend", files: ["film-nyungwe-canopy.jpg", "film-waterfall.jpg", "film-kivu-boat.jpg"] },
  { slug: "tembera-explorer-5-day", files: ["film-game-drive.jpg", "film-sabyinyo-tea.jpg", "film-kivu-road.jpg", "film-hippo-akagera.jpg"] },
  { slug: "tembera-grand-tour-10-day", files: ["film-balloon-dawn.jpg", "film-nyungwe-canopy.jpg", "kings-palace-nyanza.jpg", "film-kivu-boat.jpg"] },
];

const p = (file: string) => `/media/photos/${file}`;

describe("replacement photographs", () => {
  it("swaps a soft photograph and leaves an uploaded one alone", () => {
    expect(currentPhotos("any-trip", [p("film-game-drive.jpg"), "https://files.example/upload.jpg"])).toEqual([p("akagera-game-drive.jpg"), "https://files.example/upload.jpg"]);
  });

  it("never shows one photograph twice", () => {
    expect(currentPhotos("any-trip", [p("film-lions-akagera.jpg"), p("akagera-lioness.jpg")])).toEqual([p("akagera-lion.jpg")]);
  });

  it("gives a trip its own choice where it has one", () => {
    expect(currentPhotos("rwanda-grand-safari-10-day-comfort", [p("film-balloon-dawn.jpg")])).toEqual([p("akagera-elephants.jpg")]);
  });

  it("leaves every standard trip the four photographs its page needs", () => {
    for (const trip of TRIPS_AS_STORED) expect(currentPhotos(trip.slug, trip.files.map(p)).length, trip.slug).toBe(trip.files.length);
  });

  it("points only at files that exist", () => {
    const old = ["film-balloon-dawn.jpg", "film-basket-weaver.jpg", "film-gorilla-face.jpg", "film-gorilla-mother.jpg", "film-hippo-akagera.jpg", "film-kigali-dance.jpg", "film-kigali-roundabout.jpg", "film-kivu-boat.jpg", "film-lions-akagera.jpg", "film-nyungwe-canopy.jpg", "film-sabyinyo-tea.jpg", "film-waterfall.jpg", "kigali-skyline.jpg", "kings-palace-nyanza.jpg", "lake-kivu-dusk.jpg", "nyungwe-canopy-walk.jpeg", "virunga-volcano.jpg", "volcanoes-trek.jpeg"];
    for (const src of [...currentPhotos("x", old.map(p)), ...photoCredits.map((c) => c.src)]) expect(existsSync(`public${src}`), src).toBe(true);
  });
});
