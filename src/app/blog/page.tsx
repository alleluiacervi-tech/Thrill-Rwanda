import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PostTiles } from "@/components/blog/post-tiles";
import { Breadcrumbs, PageShell } from "@/components/layout/page-shell";
import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import { Container } from "@/components/ui/primitives";
import { BLOG_PATH, blogDate, blogPath, topicLabel, type BlogPostView } from "@/lib/blog";
import { listPosts } from "@/lib/blog-store";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

const posts = () => listPosts().catch((): BlogPostView[] => []);

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Blog: stories and travel news from Rwanda",
    description: "Stories from the road, places worth the drive, Rwandan culture and news of our trips, written by the Thrill Rwanda desk in Kigali.",
    path: BLOG_PATH,
    photo: "volcanoes",
    // Out of search until there is something to read.
    index: (await posts()).length > 0,
  });
}

export default async function BlogPage() {
  const [lead, ...rest] = await posts();
  return (
    <PageShell>
      <Container wide className="pb-20 pt-8 sm:pb-24 sm:pt-10">
        <Breadcrumbs items={[{ label: "Blog" }]} className="text-[var(--ink-muted)]" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h1 className="text-display">Stories from Rwanda</h1>
          <p className="max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)] lg:justify-self-end">
            {lead ? (
              <>
                Notes from the road, from our desk in Kigali. Planning a trip? Permits, fees and seasons are in the{" "}
                <Link href="/guides" className="underline underline-offset-4">travel guides</Link>.
              </>
            ) : (
              "Our first stories are being written. Leave your email and we will send them to you."
            )}
          </p>
        </div>

        {lead ? (
          <article className="group relative mt-12 grid gap-8 sm:mt-16 lg:grid-cols-[7fr_5fr] lg:items-center lg:gap-14">
            <div className="relative aspect-[3/2] overflow-hidden bg-bone-200">
              <Image src={lead.cover} alt="" fill priority sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.02]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-balance break-words text-title">
                <Link href={blogPath(lead.slug)} className="underline-offset-[0.14em] after:absolute after:inset-0 group-hover:underline">{lead.title}</Link>
              </h2>
              <p className="mt-5 text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{lead.excerpt}</p>
              <p className="mt-5 text-sm text-[var(--ink-faint)]">{topicLabel(lead.topic)}, {blogDate(lead.publishedAt)}</p>
            </div>
          </article>
        ) : (
          <div className="mt-12 max-w-xl"><NewsletterForm source="BLOG" /></div>
        )}

        {rest.length ? (
          <>
            <h2 className="sr-only">Earlier stories</h2>
            <PostTiles posts={rest} className="mt-16 border-t border-[var(--line-strong)] pt-12 sm:mt-20 sm:pt-16" />
          </>
        ) : null}
      </Container>
    </PageShell>
  );
}
