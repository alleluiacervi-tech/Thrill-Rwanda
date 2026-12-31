import { artSlug } from "@/lib/art";

/**
 * The blog: stories and news from the desk, written in Admin → Blog. Travel
 * guides (src/lib/guides.ts) stay separate: they answer one planning question
 * each, with every figure tied to its source.
 */
export const BLOG_PATH = "/blog";
export const blogPath = (slug: string) => `${BLOG_PATH}/${slug}`;

export const BLOG_TOPICS = [
  { id: "stories", label: "Travel stories" },
  { id: "places", label: "Places" },
  { id: "culture", label: "Culture" },
  { id: "tembera", label: "Tembera i Wacu" },
  { id: "tips", label: "Travel tips" },
  { id: "news", label: "Company news" },
] as const;
export const topicLabel = (id: string) => BLOG_TOPICS.find((t) => t.id === id)?.label ?? "Stories";

export type BlogPostView = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  topic: string;
  cover: string;
  coverAlt: string;
  author: string;
  /** ISO dates: the cache keeps text, not Date objects. */
  publishedAt: string;
  updatedAt: string;
};

/** The web address made from a title: letters and digits only. */
export const blogSlug = (title: string) => artSlug(title, "").replace(/-$/, "").replace(/^piece$/, "post");

export const blogDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Kigali" }).format(new Date(iso));
