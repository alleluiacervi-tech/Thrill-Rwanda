/**
 * Quality gate for a tour page (brief §6.4 Tour, §2 prices).
 *
 * Published tours already carry an approved price (Admin → Launch), so the
 * gate checks the rest: a price with its basis, a day-by-day itinerary,
 * inclusions and exclusions, at least four photographs that are not stock,
 * and francs unless an RDB Tourism Operating Licence number is set (the
 * central bank fines pricing in foreign currency without one).
 */
import type { CatalogueTour } from "@/lib/catalogue";

export const MIN_TOUR_PHOTOS = 4;

/** Stock photography (src/lib/images.ts placeholders) does not count as ours. */
export const isStockPhoto = (src: string) => /(^https?:\/\/)?images\.unsplash\.com/.test(src);

export type TourGate = { index: boolean; reasons: string[] };

export function tourGate(
  tour: Pick<CatalogueTour, "priceMinor" | "currency" | "itinerary" | "durationDays" | "inclusions" | "exclusions" | "images">,
  licence: string | null,
): TourGate {
  const reasons: string[] = [];
  if (!(tour.priceMinor > 0)) reasons.push("no per-person price");
  const days = tour.itinerary.split(/\n+/).map((line) => line.trim()).filter(Boolean).length;
  if (days < Math.max(1, tour.durationDays)) reasons.push(`itinerary covers ${days} of ${tour.durationDays} days`);
  if (!tour.inclusions.length) reasons.push("no inclusions listed");
  if (!tour.exclusions.length) reasons.push("no exclusions listed");
  const own = tour.images.filter((src) => !isStockPhoto(src)).length;
  if (own < MIN_TOUR_PHOTOS) reasons.push(`${own} of ${MIN_TOUR_PHOTOS} photographs are our own`);
  if (tour.currency !== "RWF" && !licence?.trim()) {
    reasons.push(`priced in ${tour.currency} without an RDB Tourism Operating Licence number in Admin → Settings`);
  }
  return { index: reasons.length === 0, reasons };
}
