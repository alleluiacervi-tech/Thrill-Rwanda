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

// Same tag as the catalogue, so publishing a hotel refreshes it at once.
export const publicListings = cache(
  unstable_cache(
    async (): Promise<PublicListings> => {
      const [stays, reviews] = await Promise.all([
        listHotels().then((rows) => rows.length).catch(() => 0),
        platformRating().then((summary) => summary.count).catch(() => 0),
      ]);
      return { stays: stays > 0, reviews: reviews > 0 };
    },
    ["public-listings"],
    { tags: ["catalogue"], revalidate: 300 },
  ),
);
