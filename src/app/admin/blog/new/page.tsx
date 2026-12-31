import { BlogForm } from "@/components/dashboard/blog-form";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { requireAdmin } from "@/lib/session";
import { getSite } from "@/lib/settings";

export const metadata = { title: "Write a post", robots: { index: false, follow: false } };

export default async function NewBlogPostPage() {
  await requireAdmin("/admin/blog/new");
  return (
    <>
      <DashboardHead back={{ href: "/admin/blog", label: "Blog" }} title="Write a post" lede="Save it as a draft whenever you like. Nothing shows on the website until you publish." />
      <BlogForm author={(await getSite()).name} />
    </>
  );
}
