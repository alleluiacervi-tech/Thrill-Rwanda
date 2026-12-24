import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { isArtStatus, type ArtPieceView } from "@/lib/art";
import { db } from "@/lib/db";

const select = {
  slug: true, title: true, kind: true, maker: true, origin: true, story: true, materials: true,
  size: true, priceRwf: true, status: true, images: true, alt: true,
} as const;

// Same tag as the catalogue: publishing a piece (refreshPublicCatalogue) shows it at once.
const read = unstable_cache(
  async (): Promise<ArtPieceView[]> => {
    const rows = await db.artPiece.findMany({ where: { isPublished: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], select });
    return rows.map((row) => ({ ...row, status: isArtStatus(row.status) ? row.status : "AVAILABLE" }));
  },
  ["art-pieces"],
  { tags: ["catalogue"], revalidate: 300 },
);

/** Every published piece, in the desk's order. Throws when the database cannot be read. */
export const listArt = cache(read);

export const getArtPiece = cache(async (slug: string) => (await listArt()).find((piece) => piece.slug === slug) ?? null);
