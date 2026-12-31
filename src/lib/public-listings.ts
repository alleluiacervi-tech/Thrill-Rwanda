import { cache } from "react";
import { unstable_cache } from "next/cache";
import { listArt } from "@/lib/art-store";
import { listPosts } from "@/lib/blog-store";
import { listHotels } from "@/lib/catalogue";
import { platformRating } from "@/lib/reviews";

/**
 * Whether the public lists that can be empty have anything to show.
 * Navigation uses this so no menu item leads to an empty page: stays fall
 * back to the enquiry form; reviews, the Art Gallery and the blog disappear until one is published.
 */
export type PublicListings = { stays: boolean; reviews: boolean; art: boolean; blog: boolean };

export const NO_LISTINGS: PublicListings = { stays: false, reviews: false, art: false, blog: false };

// A failed read must never be cached: a brief database outage would otherwise hide the hotels and reviews links for the next
// five minutes. The cached function throws on failure (so nothing is stored); the caller then falls back for this request only.
const read = unstable_cache(
  async (): Promise<PublicListings> => {
    const [stays, reviews, art, blog] = await Promise.all([
      listHotels().then((rows) => rows.length),
      platformRating().then((summary) => summary.count),
      listArt().then((rows) => rows.length),
      listPosts().then((rows) => rows.length),
    ]);
    return { stays: stays > 0, reviews: reviews > 0, art: art > 0, blog: blog > 0 };
  },
  ["public-listings-v3"],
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
