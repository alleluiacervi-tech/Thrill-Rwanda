/**
 * Thrill Rwanda's own footage and photographs, served from /public/media.
 * Replace or add files there and list them here — pages read through this module.
 *
 * Videos are vertical reels at 720p, never autoplayed with sound.
 */

import type { CSSProperties } from "react";

export type Reel = {
  src: string;
  /** Still frame shown until the clip is played. */
  poster: string;
  title: string;
  place: string;
  /** Seconds, shown on the card. */
  duration: number;
  /** The day the clip went up on the site (git history), for VideoObject uploadDate. */
  publishedOn: string;
  /** The clip's real pixel size, so a frame of another shape can show it whole instead of zooming. */
  width: number;
  height: number;
} & Crop;

/**
 * Some reels carry a title burned into the footage. `cropTop` hides that
 * share of the frame (0.21 = the top 21%) wherever the clip is shown, and
 * `maxZoom` lets such a clip still fill its frame after losing that band.
 */
export type Crop = { cropTop?: number; maxZoom?: number };

/** The part of a clip that is actually shown, after `cropTop`. */
export function visibleSize(c: { width: number; height: number } & Crop) {
  return { w: c.width, h: c.height * (1 - (c.cropTop ?? 0)) };
}

/**
 * Inline style that pushes the cropped band above the frame: the media
 * element is made taller than its (overflow-hidden) frame and shifted up,
 * so the bottom `1 - cropTop` of the picture fills it.
 */
export function cropStyle(cropTop?: number): CSSProperties | undefined {
  if (!cropTop) return undefined;
  return {
    top: `${(-cropTop / (1 - cropTop)) * 100}%`,
    bottom: "auto",
    height: `${100 / (1 - cropTop)}%`,
  };
}

/** "This is RWANDA" sits in the top ~11-19% of the gorilla reel for its whole length. */
const GORILLA_CROP: Crop = { cropTop: 0.21, maxZoom: 1.6 };

export const reels: Reel[] = [
  { src: "/media/videos/mountain-gorilla.m4v", poster: "/media/posters/mountain-gorilla.webp", title: "Face to face with a mountain gorilla", place: "Volcanoes National Park", duration: 18, publishedOn: "2026-11-14", width: 720, height: 1280, ...GORILLA_CROP },
  { src: "/media/videos/lake-kivu-aerial.m4v", poster: "/media/posters/lake-kivu-aerial.webp", title: "Lake Kivu from above", place: "Western Province", duration: 27, publishedOn: "2026-11-14", width: 720, height: 1280 },
  { src: "/media/videos/crater-lake.m4v", poster: "/media/posters/crater-lake.webp", title: "The crater lake above the clouds", place: "Virunga volcanoes", duration: 14, publishedOn: "2026-11-14", width: 720, height: 720 },
  { src: "/media/videos/cultural-village-drive.m4v", poster: "/media/posters/cultural-village-drive.webp", title: "Welcome to Volcanoes National Park", place: "Musanze, Northern Province", duration: 53, publishedOn: "2026-11-14", width: 720, height: 1280 },
];

export type Fit = "cover" | "contain";

/**
 * Whether footage of `w`x`h` may fill a box of `boxW`x`boxH`, or should be
 * shown whole. Filling is allowed while it enlarges the clip at most
 * `maxZoom` times past "fits whole" (1.25: at most a fifth cropped away);
 * beyond that the clip is shown whole, over a blurred copy of itself.
 */
export function fitFor(boxW: number, boxH: number, w: number, h: number, maxZoom = 1.25): Fit {
  if (!boxW || !boxH || !w || !h) return "cover";
  const sx = boxW / w;
  const sy = boxH / h;
  return Math.max(sx, sy) / Math.min(sx, sy) <= maxZoom ? "cover" : "contain";
}

/**
 * For footage shown whole (`object-fit: contain`): a mask that feathers the
 * clip's own edges into the blurred surround, so it reads as part of the
 * frame rather than a box pasted on top. Apply as `maskImage` on the element.
 */
export function featherMask(boxW: number, boxH: number, w: number, h: number, feather = 7): string | undefined {
  if (!boxW || !boxH || !w || !h) return undefined;
  const sideBars = boxW / boxH > w / h;
  // Share of the box (in %) left empty on each side of the clip.
  const gap = sideBars ? ((1 - (boxH * w) / h / boxW) / 2) * 100 : ((1 - (boxW * h) / w / boxH) / 2) * 100;
  const a = Math.max(0, gap);
  const b = Math.min(50, a + feather);
  const dir = sideBars ? "to right" : "to bottom";
  return `linear-gradient(${dir}, transparent ${a}%, #000 ${b}%, #000 ${100 - b}%, transparent ${100 - a}%)`;
}

export type TrailPhoto = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

export const trailPhotos: TrailPhoto[] = [
  { src: "/media/photos/nyungwe-canopy-walk.jpeg", alt: "Suspended canopy walkway over Nyungwe forest", caption: "Nyungwe canopy walk", width: 1440, height: 1440 },
  { src: "/media/photos/volcanoes-trek.jpeg", alt: "Trekkers walking toward the Virunga volcanoes", caption: "On the trail to the gorillas", width: 1215, height: 1215 },
  { src: "/media/photos/kigali-convention-centre-night.jpeg", alt: "Kigali Convention Centre lit in the national colours at night", caption: "Kigali after dark", width: 1440, height: 1440 },
  { src: "/media/photos/volcanoes-summit-mist.jpeg", alt: "A park ranger above the cloud line in the Virunga mountains", caption: "Above the clouds with our rangers", width: 1215, height: 1215 },
  { src: "/media/photos/nyungwe-canopy-walk-2.jpeg", alt: "A traveller crossing the Nyungwe canopy walkway", caption: "Walking among the treetops", width: 1440, height: 1440 },
];

/**
 * The Rwanda film, playing full-bleed behind the homepage hero.
 *
 * Cut from /media/videos/thrill-rwanda-60s-web.mp4 (the 1080p master): the
 * footage from 5.6 s to 53.8 s, gorillas through to the Intore dancers. The
 * burned-in opening title and end card are left out so they never sit under
 * the hero's own headline. H.264 with AAC sound, index at the front so
 * playback starts on the first bytes:
 *  - 1080p (28 MB) for wide or dense screens
 *  - 720p (14 MB) for the rest
 *  - a 720x1280 portrait framing (12 MB) for phones held upright
 *  - 360p cuts of both framings (under 3 MB each) for a 3G link
 * Chapters are in seconds of this cut and name the place on screen.
 */
export type FilmChapter = { at: number; title: string; place: string };

export const rwandaFilm = {
  poster: { portrait: "/media/film/poster-portrait.webp", landscape: "/media/film/poster.webp" },
  video: {
    hd: "/media/film/hero-1080.mp4",
    sd: "/media/film/hero-720.mp4",
    portrait: "/media/film/hero-portrait.mp4",
    light: "/media/film/hero-lite.mp4",
    portraitLight: "/media/film/hero-portrait-lite.mp4",
  },
  alt: "A mountain gorilla looking out from the leaves in Volcanoes National Park",
  chapters: [
    { at: 0, title: "Mountain gorillas", place: "Volcanoes National Park" },
    { at: 3, title: "The savannah", place: "Akagera National Park" },
    { at: 12, title: "Intore, the dance of heroes", place: "Rwanda" },
    { at: 16, title: "Game drive", place: "Akagera National Park" },
    { at: 22.2, title: "Under the volcanoes", place: "Virunga massif" },
    { at: 25.2, title: "Canopy walkway", place: "Nyungwe National Park" },
    { at: 28.2, title: "Tea hills", place: "The Land of a Thousand Hills" },
    { at: 31.2, title: "Lake Kivu", place: "Lake Kivu" },
    { at: 36.9, title: "Kigali", place: "Kigali" },
    { at: 46.8, title: "Intore dancers", place: "Rwanda" },
  ] satisfies FilmChapter[],
};

/** schema.org VideoObject for an owned reel, as shown on `pageUrl`. */
export function reelJsonLd(reel: Reel, siteUrl: string) {
  return {
    "@type": "VideoObject",
    name: reel.title,
    description: `${reel.title}: ${reel.place}, Rwanda. Filmed on a Thrill Rwanda trip.`,
    thumbnailUrl: new URL(reel.poster, siteUrl).toString(),
    contentUrl: new URL(reel.src, siteUrl).toString(),
    uploadDate: `${reel.publishedOn}T08:00:00+02:00`,
    duration: `PT${reel.duration}S`,
    width: reel.width,
    height: reel.height,
  };
}
