import Image from "next/image";
import Link from "next/link";
import { blogDate, blogPath, topicLabel, type BlogPostView } from "@/lib/blog";
import { cn } from "@/lib/utils";

/** Posts in an even row: one shape of photograph, the title and its date. */
export function PostTiles({ posts, className }: { posts: BlogPostView[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {posts.map((post) => (
        <li key={post.slug} className="group relative min-w-0">
          <span className="relative block aspect-[4/3] overflow-hidden bg-bone-200">
            <Image
              src={post.cover}
              alt=""
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.03]"
            />
          </span>
          <h3 className="mt-5 text-balance break-words text-subtitle">
            <Link href={blogPath(post.slug)} className="underline-offset-[0.16em] after:absolute after:inset-0 group-hover:underline">{post.title}</Link>
          </h3>
          <p className="mt-2 line-clamp-3 leading-relaxed text-[var(--ink-muted)]">{post.excerpt}</p>
          <p className="mt-3 text-sm text-[var(--ink-faint)]">{topicLabel(post.topic)}, {blogDate(post.publishedAt)}</p>
        </li>
      ))}
    </ul>
  );
}
