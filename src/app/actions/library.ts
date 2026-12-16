"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { db } from "@/lib/db";
import { LIBRARY_PATH, libraryPlaces } from "@/lib/library";
import { requireAdmin } from "@/lib/session";
import { LOCAL_URL_PREFIX } from "@/lib/storage";

export type LibraryState = { status: "idle" | "ok" | "error"; message?: string };

const PLACES = libraryPlaces.map((p) => p.id) as [string, ...string[]];

const photoSchema = z
  .object({
    id: z.uuid().or(z.literal("")),
    src: z
      .string()
      .trim()
      .min(1, "Upload a photo first")
      .max(1000)
      .refine((v) => /^https:\/\/\S+$/i.test(v) || v.startsWith(LOCAL_URL_PREFIX), "Upload a photo first"),
    width: z.coerce.number().int().min(200, "That photo is too small to show well (200 px or more)").max(20000),
    height: z.coerce.number().int().min(200, "That photo is too small to show well (200 px or more)").max(20000),
    title: z.string().trim().min(3, "Give it a short title").max(80),
    alt: z.string().trim().min(10, "Describe what the photo shows (10 characters or more)").max(200),
    place: z.enum(PLACES, { message: "Choose a place" }),
    location: z.string().trim().min(2, "Say where it was taken").max(80),
    source: z.enum(["own", "credited"]),
    credit: z.string().trim().max(120).default(""),
    publish: z.enum(["true", "false"]).default("false"),
  })
  .refine((v) => v.source === "own" || v.credit.length >= 2, { message: "Name whose photograph it is", path: ["credit"] });

function refresh() {
  revalidatePath("/admin/library");
  revalidatePath(LIBRARY_PATH);
  revalidatePath("/experiences");
}

export async function saveLibraryPhoto(_prev: LibraryState, form: FormData): Promise<LibraryState> {
  const admin = await requireAdmin("/admin/library");
  const parsed = photoSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the details." };
  const { id, publish, credit, ...rest } = parsed.data;
  const data = { ...rest, credit: rest.source === "credited" ? credit : null };
  try {
    const saved = id
      ? await db.libraryPhoto.update({ where: { id }, data })
      : await db.libraryPhoto.create({ data: { ...data, isPublished: publish === "true" } });
    await logActivity(admin.id, {
      action: id ? "library.update" : "library.create",
      area: "Content",
      target: saved.title,
      targetId: saved.id,
      summary: `${id ? "Updated" : "Added"} library photo "${saved.title}"${!id && saved.isPublished ? " and published it" : ""}`,
    });
    refresh();
    return { status: "ok", message: id ? "Photo saved." : saved.isPublished ? "Photo added to the library." : "Photo saved as a draft." };
  } catch (err) {
    console.error("[library] save failed", err);
    return { status: "error", message: "We couldn't save that photo. Nothing was changed." };
  }
}

const rowSchema = z.object({ id: z.uuid() });

export async function setLibraryPhotoPublished(_prev: LibraryState, form: FormData): Promise<LibraryState> {
  const admin = await requireAdmin("/admin/library");
  const parsed = rowSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return { status: "error", message: "Reload the page and try again." };
  const publish = form.get("publish") === "true";
  const photo = await db.libraryPhoto.update({ where: { id: parsed.data.id }, data: { isPublished: publish } }).catch(() => null);
  if (!photo) return { status: "error", message: "That photo no longer exists." };
  await logActivity(admin.id, {
    action: publish ? "library.publish" : "library.hide",
    area: "Content",
    target: photo.title,
    targetId: photo.id,
    summary: `${publish ? "Published" : "Hid"} library photo "${photo.title}"`,
  });
  refresh();
  return { status: "ok" };
}

export async function moveLibraryPhoto(_prev: LibraryState, form: FormData): Promise<LibraryState> {
  await requireAdmin("/admin/library");
  const parsed = rowSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return { status: "error", message: "Reload the page and try again." };
  const up = form.get("direction") === "up";
  const rows = await db.libraryPhoto.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], select: { id: true } });
  const i = rows.findIndex((r) => r.id === parsed.data.id);
  const j = up ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return { status: "ok" };
  [rows[i], rows[j]] = [rows[j]!, rows[i]!];
  await db.$transaction(rows.map((r, n) => db.libraryPhoto.update({ where: { id: r.id }, data: { sortOrder: n } })));
  refresh();
  return { status: "ok" };
}

export async function deleteLibraryPhoto(_prev: LibraryState, form: FormData): Promise<LibraryState> {
  const admin = await requireAdmin("/admin/library");
  const parsed = rowSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return { status: "error", message: "Reload the page and try again." };
  const photo = await db.libraryPhoto.delete({ where: { id: parsed.data.id } }).catch(() => null);
  if (!photo) return { status: "error", message: "That photo was already removed." };
  await logActivity(admin.id, {
    action: "library.delete",
    area: "Content",
    target: photo.title,
    targetId: photo.id,
    summary: `Removed library photo "${photo.title}"`,
  });
  refresh();
  return { status: "ok" };
}
