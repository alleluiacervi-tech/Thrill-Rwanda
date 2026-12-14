import { cache } from "react";
import { unstable_cache } from "next/cache";
import { listHotels } from "@/lib/catalogue";
import { platformRating } from "@/lib/reviews";

/**
 * Whether the two public lists that can be empty have anything to show.
 * Navigation uses this so no menu item leads to an empty page: stays fall
 * back to the enquiry form, reviews disappear until one is published.
 */
export type PublicListings = { stays: boolean; reviews: boolean };

export const NO_LISTINGS: PublicListings = { stays: false, reviews: false };

// A failed read must never be cached: a brief database outage would otherwise hide the hotels and reviews links for the next
// five minutes. The cached function throws on failure (so nothing is stored); the caller then falls back for this request only.
const read = unstable_cache(
  async (): Promise<PublicListings> => {
    const [stays, reviews] = await Promise.all([
      listHotels().then((rows) => rows.length),
      platformRating().then((summary) => summary.count),
    ]);
    return { stays: stays > 0, reviews: reviews > 0 };
  },
  ["public-listings"],
  // Same tag as the catalogue, so publishing a hotel refreshes it at once.
  { tags: ["catalogue"], revalidate: 300 },
);

export const publicListings = cache(async (): Promise<PublicListings> => {
  try {
    return await read();
  } catch {
    return NO_LISTINGS;
  }
});
