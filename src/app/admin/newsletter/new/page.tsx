import { z } from "zod";
import { Panel } from "@/components/dashboard/dash-ui";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { LetterForm } from "@/components/dashboard/letter-form";
import { blogPath } from "@/lib/blog";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Write a newsletter", robots: { index: false, follow: false } };

export default async function NewLetterPage({ searchParams }: { searchParams: Promise<{ post?: string }> }) {
  await requireAdmin("/admin/newsletter/new");
  const { post: id } = await searchParams;
  // "Send as a newsletter" on a blog post starts the letter from it.
  const post = z.uuid().safeParse(id).success ? await db.blogPost.findFirst({ where: { id, isPublished: true } }) : null;
  return (
    <>
      <DashboardHead back={{ href: "/admin/newsletter", label: "Newsletter" }} title="Write a newsletter" lede="Save it first. You can then send yourself a test, and send it to everyone when it looks right." />
      <Panel className="max-w-3xl">
        <LetterForm
          letter={{
            id: "",
            subject: post?.title ?? "",
            message: post?.excerpt ?? "",
            buttonLabel: post ? "Read the story" : "",
            buttonHref: post ? blogPath(post.slug) : "",
          }}
        />
      </Panel>
    </>
  );
}
