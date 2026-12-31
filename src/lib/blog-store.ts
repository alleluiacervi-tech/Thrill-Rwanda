import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { BlogPostView } from "@/lib/blog";
import { db } from "@/lib/db";

// Same tag as the catalogue: publishing a post (refreshPublicCatalogue) shows it at once.
const read = unstable_cache(
  async (): Promise<BlogPostView[]> => {
    const rows = await db.blogPost.findMany({
      where: { isPublished: true, publishedAt: { not: null } },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      select: { slug: true, title: true, excerpt: true, body: true, topic: true, cover: true, coverAlt: true, author: true, publishedAt: true, updatedAt: true },
    });
    return rows.map((row) => ({ ...row, publishedAt: row.publishedAt!.toISOString(), updatedAt: row.updatedAt.toISOString() }));
  },
  ["blog-posts"],
  { tags: ["catalogue"], revalidate: 300 },
);

/** Every published post, newest first. Throws when the database cannot be read. */
export const listPosts = cache(read);
export const getPost = cache(async (slug: string) => (await listPosts()).find((post) => post.slug === slug) ?? null);
