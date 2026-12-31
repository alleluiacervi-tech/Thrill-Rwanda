import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogBody } from "@/components/blog/blog-body";
import { PostTiles } from "@/components/blog/post-tiles";
import { PageHero, PageShell } from "@/components/layout/page-shell";
import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { Container, SectionHead } from "@/components/ui/primitives";
import { BLOG_PATH, blogDate, blogPath, type BlogPostView } from "@/lib/blog";
import { getPost, listPosts } from "@/lib/blog-store";
import { readingMinutes } from "@/lib/blog-text";
import { TEMBERA } from "@/lib/journeys";
import { pageMetadata } from "@/lib/seo";
import { getSite } from "@/lib/settings";
import { site as siteMeta } from "@/lib/site";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  return pageMetadata({ title: post.title, description: post.excerpt, path: blogPath(post.slug), photo: "volcanoes", kicker: "Stories from Rwanda", type: "article" });
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const [site, all] = await Promise.all([getSite(), listPosts().catch((): BlogPostView[] => [])]);
  const others = all.filter((p) => p.slug !== post.slug);
  const more = [...others.filter((p) => p.topic === post.topic), ...others.filter((p) => p.topic !== post.topic)].slice(0, 3);
  const url = new URL(blogPath(post.slug), siteMeta.url).toString();
  // A post about our own trips leads to them; any other keeps the site's two lead products.
  const offer = post.topic === "tembera" ? { href: TEMBERA.href, label: "See Tembera i Wacu", short: "See trips", service: "TRIP" as const, second: null } : undefined;

  return (
    <PageShell overHero offer={offer}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          url,
          mainEntityOfPage: url,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          image: new URL(post.cover, siteMeta.url).toString(),
          // A person when the desk names one; the company otherwise.
          author: post.author === site.name ? { "@type": "Organization", name: site.name, url: siteMeta.url } : { "@type": "Person", name: post.author },
          publisher: { "@type": "Organization", name: site.name, logo: { "@type": "ImageObject", url: new URL("/icon.png", siteMeta.url).toString() } },
        }}
      />
      <PageHero
        title={post.title}
        crumbs={[{ label: "Blog", href: BLOG_PATH }, { label: post.title }]}
        image={post.cover}
      />
      <Container className="max-w-3xl py-12 sm:py-16">
        <p className="text-sm text-[var(--ink-muted)]">
          By {post.author}, <time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time>. {readingMinutes(post.body)} min read.
        </p>
        <p className="mb-10 mt-6 text-[1.25rem] leading-relaxed text-forest-950">{post.excerpt}</p>
        <BlogBody body={post.body} />
        <section aria-labelledby="post-newsletter" className="mt-16 bg-bone-100 p-6 sm:p-10">
          <h2 id="post-newsletter" className="text-subtitle">Get the next story by email</h2>
          <p className="mb-6 mt-2 leading-relaxed text-[var(--ink-muted)]">New trips, Tembera i Wacu dates and stories like this one.</p>
          <NewsletterForm source="BLOG" />
        </section>
      </Container>
      {more.length ? (
        <section className="border-t border-[var(--line)] py-16 sm:py-20">
          <Container wide>
            <SectionHead title="Keep reading" action={<Button href={BLOG_PATH} variant="outline">All stories</Button>} />
            <PostTiles posts={more} className="mt-10 lg:mt-14" />
          </Container>
        </section>
      ) : null}
    </PageShell>
  );
}
