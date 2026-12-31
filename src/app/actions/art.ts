"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { ART_KINDS, ART_STATUS, artSlug, type ArtStatus } from "@/lib/art";
import { refreshPublicCatalogue } from "@/lib/catalogue";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { LOCAL_URL_PREFIX } from "@/lib/storage";

export type ArtState = { status: "idle" | "ok" | "error"; message?: string };

const KINDS = ART_KINDS.map((k) => k.id) as [string, ...string[]];
const STATUSES = Object.keys(ART_STATUS) as [ArtStatus, ...ArtStatus[]];
const optional = (max: number) => z.string().trim().max(max).transform((v) => v || null);

const pieceSchema = z.object({
  id: z.uuid().or(z.literal("")),
  images: z
    .array(z.string().trim().max(1000).refine((v) => /^https:\/\/\S+$/i.test(v) || v.startsWith(LOCAL_URL_PREFIX), "Upload the photo again"))
    .min(1, "Upload at least one photo")
    .max(6, "Six photos at most"),
  title: z.string().trim().min(3, "Give the piece a name").max(80),
  kind: z.enum(KINDS, { message: "Choose what kind of piece it is" }),
  alt: z.string().trim().min(10, "Describe what the first photo shows (10 characters or more)").max(200),
  story: z.string().trim().min(20, "Say a little about the piece (20 characters or more)").max(2000),
  maker: optional(80),
  origin: optional(80),
  materials: optional(160),
  size: optional(60),
  priceRwf: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s,]/g, ""))
    .refine((v) => v === "" || (/^\d{1,9}$/.test(v) && Number(v) > 0), "Enter the price in francs, numbers only, or leave it empty")
    .transform((v) => (v ? Number(v) : null)),
  status: z.enum(STATUSES),
  publish: z.enum(["true", "false"]).default("false"),
});

function refresh() {
  revalidatePath("/admin/art");
  refreshPublicCatalogue();
}

export async function saveArtPiece(_prev: ArtState, form: FormData): Promise<ArtState> {
  const admin = await requireAdmin("/admin/art");
  const parsed = pieceSchema.safeParse({ ...Object.fromEntries(form), images: form.getAll("images") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the details." };
  const { id, publish, ...data } = parsed.data;
  try {
    const fresh = randomUUID();
    const saved = id
      ? // The address stays as it was: people may have shared it.
        await db.artPiece.update({ where: { id }, data })
      : await db.artPiece.create({ data: { ...data, id: fresh, slug: artSlug(data.title, fresh), isPublished: publish === "true" } });
    await logActivity(admin.id, {
      action: id ? "art.update" : "art.create",
      area: "Content",
      target: saved.title,
      targetId: saved.id,
      summary: `${id ? "Updated" : "Added"} art piece "${saved.title}"${!id && saved.isPublished ? " and published it" : ""}`,
    });
    refresh();
    return { status: "ok", message: id ? "Piece saved." : saved.isPublished ? "Piece added to the gallery." : "Piece saved, hidden for now." };
  } catch (err) {
    console.error("[art] save failed", err);
    return { status: "error", message: "We couldn't save that piece. Nothing was changed." };
  }
}

const rowSchema = z.object({ id: z.uuid() });
const GONE: ArtState = { status: "error", message: "That piece no longer exists." };

export async function setArtPublished(_prev: ArtState, form: FormData): Promise<ArtState> {
  const admin = await requireAdmin("/admin/art");
  const parsed = rowSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return GONE;
  const isPublished = form.get("publish") === "true";
  const piece = await db.artPiece.update({ where: { id: parsed.data.id }, data: { isPublished } }).catch(() => null);
  if (!piece) return GONE;
  await logActivity(admin.id, {
    action: isPublished ? "art.publish" : "art.hide",
    area: "Content",
    target: piece.title,
    targetId: piece.id,
    summary: `${isPublished ? "Published" : "Hid"} art piece "${piece.title}"`,
  });
  refresh();
  return { status: "ok" };
}

export async function moveArtPiece(_prev: ArtState, form: FormData): Promise<ArtState> {
  await requireAdmin("/admin/art");
  const parsed = rowSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return GONE;
  const rows = await db.artPiece.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], select: { id: true } });
  const i = rows.findIndex((r) => r.id === parsed.data.id);
  const j = form.get("direction") === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return { status: "ok" };
  [rows[i], rows[j]] = [rows[j]!, rows[i]!];
  await db.$transaction(rows.map((r, n) => db.artPiece.update({ where: { id: r.id }, data: { sortOrder: n } })));
  refresh();
  return { status: "ok" };
}

export async function deleteArtPiece(_prev: ArtState, form: FormData): Promise<ArtState> {
  const admin = await requireAdmin("/admin/art");
  const parsed = rowSchema.safeParse({ id: form.get("id") });
  if (!parsed.success) return GONE;
  const piece = await db.artPiece.delete({ where: { id: parsed.data.id } }).catch(() => null);
  if (!piece) return GONE;
  await logActivity(admin.id, {
    action: "art.delete",
    area: "Content",
    target: piece.title,
    targetId: piece.id,
    summary: `Removed art piece "${piece.title}"`,
  });
  refresh();
  return { status: "ok" };
}
