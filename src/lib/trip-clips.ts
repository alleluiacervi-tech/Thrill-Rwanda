import { reels, type Reel } from "@/lib/media";

/**
 * Our own footage on the trips that go there (src/lib/media.ts reels). A clip
 * is matched to a trip only where the trip visits the place it shows.
 */
const CLIP_FOR_TRIP: Record<string, string> = {
  // The crater lake in the Virunga volcanoes.
  "gorilla-trek-escape-3-day-comfort": "/media/videos/crater-lake.m4v",
  "gorilla-trek-escape-3-day-premium": "/media/videos/crater-lake.m4v",
  "gorillas-golden-monkeys-4-day": "/media/videos/crater-lake.m4v",
  "tembera-musanze-weekend": "/media/videos/crater-lake.m4v",
  // Lake Kivu from the air.
  "lake-kivu-honeymoon-4-day": "/media/videos/lake-kivu-aerial.m4v",
  "tembera-lake-kivu-weekend": "/media/videos/lake-kivu-aerial.m4v",
  "rwanda-classic-7-day": "/media/videos/lake-kivu-aerial.m4v",
  "tembera-nyungwe-kivu-long-weekend": "/media/videos/lake-kivu-aerial.m4v",
};

export function clipForTrip(slug: string): Reel | null {
  const src = CLIP_FOR_TRIP[slug];
  return src ? (reels.find((reel) => reel.src === src) ?? null) : null;
}
