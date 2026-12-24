import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { currentPhotos } from "@/lib/photo-updates";
import { photoCredits } from "@/lib/photo-credits";

const p = (file: string) => `/media/photos/${file}`;

describe("replacement photographs", () => {
  it("swaps a soft photograph and leaves an uploaded one alone", () => {
    expect(currentPhotos("any-trip", [p("film-game-drive.jpg"), "https://files.example/upload.jpg"])).toEqual([p("akagera-game-drive.jpg"), "https://files.example/upload.jpg"]);
  });

  it("never shows one photograph twice", () => {
    expect(currentPhotos("any-trip", [p("lake-kivu-islands.jpeg"), p("film-kivu-road.jpg")])).toEqual([p("lake-kivu-karongi.jpg")]);
  });

  it("gives a trip its own choice where it has one", () => {
    expect(currentPhotos("rwanda-grand-safari-10-day-comfort", [p("film-balloon-dawn.jpg")])).toEqual([p("akagera-elephants.jpg")]);
  });

  it("points only at files that exist", () => {
    const old = ["film-balloon-dawn.jpg", "film-basket-weaver.jpg", "film-gorilla-face.jpg", "film-gorilla-mother.jpg", "film-hippo-akagera.jpg", "film-kigali-dance.jpg", "film-kigali-roundabout.jpg", "film-kivu-boat.jpg", "film-lions-akagera.jpg", "film-nyungwe-canopy.jpg", "film-sabyinyo-tea.jpg", "film-waterfall.jpg", "kigali-skyline.jpg", "kings-palace-nyanza.jpg", "lake-kivu-dusk.jpg", "nyungwe-canopy-walk.jpeg", "virunga-volcano.jpg", "volcanoes-trek.jpeg"];
    for (const src of [...currentPhotos("x", old.map(p)), ...photoCredits.map((c) => c.src)]) expect(existsSync(`public${src}`), src).toBe(true);
  });
});
