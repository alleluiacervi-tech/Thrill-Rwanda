"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { BLOG_TOPICS, blogSlug } from "@/lib/blog";
import { BLOG_STARTERS } from "@/lib/blog-starters";
import { refreshPublicCatalogue } from "@/lib/catalogue";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getSite } from "@/lib/settings";
import { LOCAL_URL_PREFIX } from "@/lib/storage";

export type BlogState = { status: "idle" | "ok" | "error"; message?: string };

const TOPICS = BLOG_TOPICS.map((t) => t.id) as [string, ...string[]];
const photo = (v: string) => /^https:\/\/\S+$/i.test(v) || v.startsWith(LOCAL_URL_PREFIX) || /^\/media\/photos\/[\w.-]+$/.test(v);

const schema = z.object({
  id: z.uuid().or(z.literal("")),
  title: z.string().trim().min(5, "Give the post a title (5 letters or more)").max(120, "Keep the title under 120 letters"),
  topic: z.enum(TOPICS, { message: "Choose a topic" }),
  excerpt: z.string().trim().min(20, "Write a short summary (20 letters or more)").max(260, "Keep the summary under 260 letters"),
  cover: z.string().trim().max(1000).refine(photo, "Add a cover photo"),
  coverAlt: z.string().trim().min(10, "Say what the cover photo shows (10 letters or more)").max(200),
  body: z.string().trim().min(50, "Write the story (at least a few sentences)").max(40_000, "This story is too long to save in one post"),
  author: z.string().trim().min(2, "Say who wrote it").max(80),
  intent: z.enum(["save", "publish"]).default("save"),
});

function refresh() {
  revalidatePath("/admin/blog");
  refreshPublicCatalogue();
}

/** The title as an address, with a number added when another post already has it. */
async function freeSlug(title: string, id: string) {
  const base = blogSlug(title);
  const taken = new Set((await db.blogPost.findMany({ where: { slug: { startsWith: base }, id: { not: id } }, select: { slug: true } })).map((p) => p.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function saveBlogPost(_prev: BlogState, form: FormData): Promise<BlogState> {
  const admin = await requireAdmin("/admin/blog");
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the details." };
  const { id, intent, ...data } = parsed.data;
  let created: string | null = null;
  let message = "Saved.";
  try {
    const before = id ? await db.blogPost.findUnique({ where: { id }, select: { publishedAt: true, isPublished: true, slug: true } }) : null;
    if (id && !before) return { status: "error", message: "That post no longer exists." };
    const live = before?.isPublished || intent === "publish";
    const target = id || randomUUID();
    const values = {
      ...data,
      isPublished: live,
      publishedAt: before?.publishedAt ?? (live ? new Date() : null),
      // Once readers have had the address it never changes.
      slug: before?.publishedAt ? before.slug : await freeSlug(data.title, target),
    };
    const saved = id ? await db.blogPost.update({ where: { id }, data: values }) : await db.blogPost.create({ data: { id: target, ...values } });
    const wentLive = live && !before?.isPublished;
    await logActivity(admin.id, {
      action: wentLive ? "blog.publish" : id ? "blog.update" : "blog.create",
      area: "Content",
      target: saved.title,
      targetId: saved.id,
      summary: `${wentLive ? "Published" : id ? "Updated" : "Drafted"} blog post "${saved.title}"`,
    });
    refresh();
    message = wentLive ? "Published. It is on the website now." : live ? "Saved. The website is updated." : "Draft saved. Only the team can see it.";
    if (!id) created = saved.id;
  } catch (err) {
    console.error("[blog] save failed", err);
    return { status: "error", message: "We couldn't save that post. Your text is still here; try again." };
  }
  if (created) redirect(`/admin/blog/${created}?saved=1`);
  return { status: "ok", message };
}

const row = z.object({ id: z.uuid() });
const GONE: BlogState = { status: "error", message: "That post no longer exists." };

export async function setBlogPublished(_prev: BlogState, form: FormData): Promise<BlogState> {
  const admin = await requireAdmin("/admin/blog");
  const parsed = row.safeParse({ id: form.get("id") });
  if (!parsed.success) return GONE;
  const post = await db.blogPost.findUnique({ where: { id: parsed.data.id } });
  if (!post) return GONE;
  const isPublished = form.get("publish") === "true";
  await db.blogPost.update({ where: { id: post.id }, data: { isPublished, publishedAt: post.publishedAt ?? (isPublished ? new Date() : null) } });
  await logActivity(admin.id, {
    action: isPublished ? "blog.publish" : "blog.hide",
    area: "Content",
    target: post.title,
    targetId: post.id,
    summary: `${isPublished ? "Published" : "Hid"} blog post "${post.title}"`,
  });
  refresh();
  return { status: "ok", message: isPublished ? "Published. It is on the website now." : "Hidden from the website." };
}

export async function deleteBlogPost(_prev: BlogState, form: FormData): Promise<BlogState> {
  const admin = await requireAdmin("/admin/blog");
  const parsed = row.safeParse({ id: form.get("id") });
  if (!parsed.success) return GONE;
  const post = await db.blogPost.delete({ where: { id: parsed.data.id } }).catch(() => null);
  if (!post) return GONE;
  await logActivity(admin.id, { action: "blog.delete", area: "Content", target: post.title, targetId: post.id, summary: `Deleted blog post "${post.title}"` });
  refresh();
  return { status: "ok", message: "Post deleted." };
}

/** Adds the ready-made drafts, once, to an empty blog. Nothing is published. */
export async function addStarterPosts(): Promise<BlogState> {
  const admin = await requireAdmin("/admin/blog");
  if (await db.blogPost.count()) return { status: "error", message: "The blog already has posts." };
  const author = (await getSite()).name;
  await db.blogPost.createMany({ data: BLOG_STARTERS.map((post) => ({ ...post, slug: blogSlug(post.title), author })), skipDuplicates: true });
  await logActivity(admin.id, { action: "blog.create", area: "Content", summary: `Added ${BLOG_STARTERS.length} ready-made blog drafts` });
  refresh();
  return { status: "ok", message: "Three drafts added. Read each one, change what you like, then publish." };
}
