import "server-only";
import { db } from "@/lib/db";
import { isLibraryPlace, libraryItems, type LibraryItem, type LibraryPhoto } from "@/lib/library";

/**
 * The library as the public page shows it: photographs added from Admin →
 * Photos & films first (newest trips are the most useful to see), then the
 * built-in pictures and films from src/lib/library.ts.
 */
export async function publishedLibraryPhotos(): Promise<LibraryPhoto[]> {
  const rows = await db.libraryPhoto
    .findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] })
    .catch((error) => {
      // A database without the table yet (migration not applied) shows the built-in library only.
      console.error("[library] uploads unavailable", error);
      return [];
    });
  return rows.map((r) => ({
    kind: "photo",
    src: r.src,
    width: r.width,
    height: r.height,
    title: r.title,
    alt: r.alt,
    place: isLibraryPlace(r.place) ? r.place : undefined,
    where: r.location,
    source: r.source === "credited" ? "credited" : "own",
    credit: r.credit ?? undefined,
  }));
}

export async function fullLibrary(): Promise<LibraryItem[]> {
  return [...(await publishedLibraryPhotos()), ...libraryItems];
}
