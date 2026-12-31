import type { CatalogueTour } from "@/lib/catalogue";

/**
 * Trips sold in more than one style (Comfort and Premium of the same name)
 * become one card on a list, so two cards never share a name. The cheapest
 * version leads; the others ride along as "versions" with their own price.
 * Trips of the same series but a different name ("Gorillas and Golden
 * Monkeys") stay separate cards: they are different trips.
 */
export type TourWithVersions = CatalogueTour & { versions: CatalogueTour[] };

const key = (tour: CatalogueTour) => `${tour.series ?? tour.slug}::${tour.name.trim().toLowerCase()}`;

export function groupTourVersions(tours: CatalogueTour[]): TourWithVersions[] {
  const groups = new Map<string, CatalogueTour[]>();
  for (const tour of tours) {
    const k = key(tour);
    groups.set(k, [...(groups.get(k) ?? []), tour]);
  }
  // Keeps the list's own order: a group sits where its first member was.
  const seen = new Set<string>();
  const out: TourWithVersions[] = [];
  for (const tour of tours) {
    const k = key(tour);
    if (seen.has(k)) continue;
    seen.add(k);
    const members = [...groups.get(k)!].sort((a, b) => a.priceMinor - b.priceMinor);
    out.push({ ...members[0], versions: members.length > 1 ? members : [] });
  }
  return out;
}
