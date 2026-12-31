import { notFound } from "next/navigation";
import { z } from "zod";
import { BlogForm } from "@/components/dashboard/blog-form";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { blogPath } from "@/lib/blog";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Edit post", robots: { index: false, follow: false } };

export default async function EditBlogPostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin("/admin/blog");
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const post = z.uuid().safeParse(id).success ? await db.blogPost.findUnique({ where: { id } }) : null;
  if (!post) notFound();
  return (
    <>
      <DashboardHead
        back={{ href: "/admin/blog", label: "Blog" }}
        title={post.title}
        lede={post.isPublished ? "On the website. Changes show as soon as you save." : `${saved ? "Saved. " : ""}Only the team can see this until you publish it.`}
        action={
          post.isPublished ? (
            <div className="flex flex-wrap gap-2">
              <Button href={blogPath(post.slug)} variant="outline">View on the website</Button>
              <Button href={`/admin/newsletter/new?post=${post.id}`} variant="outline">Send as a newsletter</Button>
            </div>
          ) : undefined
        }
      />
      <BlogForm existing={post} author={post.author} />
    </>
  );
}
