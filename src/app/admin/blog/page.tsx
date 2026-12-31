import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { addStarterPosts, deleteBlogPost, setBlogPublished } from "@/app/actions/blog";
import { ActionButton } from "@/components/dashboard/action-button";
import { Panel, StatusPill } from "@/components/dashboard/dash-ui";
import { DashboardHead, EmptyPanel } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { blogDate, blogPath, topicLabel } from "@/lib/blog";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Blog", robots: { index: false, follow: false } };

export default async function AdminBlogPage() {
  await requireAdmin("/admin/blog");
  const posts = await db.blogPost.findMany({
    orderBy: [{ isPublished: "asc" }, { publishedAt: "desc" }, { updatedAt: "desc" }],
    select: { id: true, slug: true, title: true, topic: true, cover: true, isPublished: true, publishedAt: true, updatedAt: true },
  });
  const live = posts.filter((p) => p.isPublished).length;

  return (
    <>
      <DashboardHead
        title="Blog"
        lede="Stories and news for the website. Blog joins the website's menu when the first post is published."
        action={
          <Button href="/admin/blog/new" variant="accent">
            <Plus className="size-4" aria-hidden />
            Write a post
          </Button>
        }
      />
      {posts.length ? (
        <Panel title={`${posts.length} ${posts.length === 1 ? "post" : "posts"}`} description={`${live} on the website, ${posts.length - live} hidden`} flush>
          <ul className="divide-y divide-[var(--line)]">
            {posts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:px-5">
                <span className="relative block h-16 w-24 shrink-0 overflow-hidden rounded-[var(--radius-inset)] bg-[var(--paper-sunken)]">
                  <Image src={p.cover} alt="" fill sizes="96px" className="object-cover" />
                </span>
                <div className="min-w-48 flex-1">
                  <Link href={`/admin/blog/${p.id}`} className="font-medium hover:underline">{p.title}</Link>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-muted)]">
                    <StatusPill tone={p.isPublished ? "good" : "neutral"}>{p.isPublished ? "On the website" : p.publishedAt ? "Hidden" : "Draft"}</StatusPill>
                    {topicLabel(p.topic)}, {p.isPublished && p.publishedAt ? blogDate(p.publishedAt.toISOString()) : `last changed ${blogDate(p.updatedAt.toISOString())}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {p.isPublished ? <Button href={blogPath(p.slug)} variant="ghost" size="sm">View</Button> : null}
                  <Button href={`/admin/blog/${p.id}`} variant="outline" size="sm">Edit</Button>
                  <ActionButton action={setBlogPublished} fields={{ id: p.id, publish: String(!p.isPublished) }} variant={p.isPublished ? "outline" : "primary"}>
                    {p.isPublished ? "Hide" : "Publish"}
                  </ActionButton>
                  {p.isPublished ? null : (
                    <ActionButton action={deleteBlogPost} fields={{ id: p.id }} variant="ghost" confirm="Delete for good">Delete</ActionButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <EmptyPanel
          title="Write your first story"
          body="A place you love, news of a trip, or a question clients often ask. Prefer not to start from an empty page? Add three drafts we wrote from what is already on the website. They stay hidden until you publish them."
          action={
            <div className="flex flex-wrap items-start justify-center gap-3">
              <Button href="/admin/blog/new" variant="accent" size="sm">Write a post</Button>
              <ActionButton action={addStarterPosts} fields={{}} variant="outline">Add three ready-made drafts</ActionButton>
            </div>
          }
        />
      )}
    </>
  );
}
