/**
 * The Thrill Art Gallery: Rwandan art and craft the desk sells for its
 * makers. Shared by the public pages, the admin form and the tests; the
 * database side is src/lib/art-store.ts.
 */
export const ART_PATH = "/art-gallery";
export const ART_NAME = "Thrill Art Gallery";

export const ART_KINDS = [
  { id: "imigongo", label: "Imigongo" },
  { id: "imitako", label: "Imitako" },
  { id: "baskets", label: "Baskets" },
  { id: "paintings", label: "Paintings" },
  { id: "carving", label: "Wood and carving" },
  { id: "pottery", label: "Pottery" },
  { id: "textiles", label: "Textiles" },
  { id: "jewellery", label: "Jewellery" },
] as const;
export type ArtKind = (typeof ART_KINDS)[number]["id"];

export const ART_STATUS = {
  AVAILABLE: "Available",
  TO_ORDER: "Made to order",
  SOLD: "Sold",
} as const;
export type ArtStatus = keyof typeof ART_STATUS;

export const kindLabel = (id: string) => ART_KINDS.find((k) => k.id === id)?.label ?? "Art";
export const isArtStatus = (value: string): value is ArtStatus => Object.hasOwn(ART_STATUS, value);

export type ArtPieceView = {
  slug: string;
  title: string;
  kind: string;
  maker: string | null;
  origin: string | null;
  story: string;
  materials: string | null;
  size: string | null;
  priceRwf: number | null;
  status: ArtStatus;
  images: string[];
  alt: string;
};

export const artPath = (slug: string) => `${ART_PATH}/${slug}`;

/** "Imigongo panel, Nyakarambi" → "imigongo-panel-nyakarambi-3f2a9c"; the ending keeps two pieces of one name apart. */
export function artSlug(title: string, id: string) {
  const words = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${words || "piece"}-${id.replace(/-/g, "").slice(0, 6)}`;
}

/** What the desk reads when someone asks for a piece. */
export const artSubject = (piece: Pick<ArtPieceView, "title" | "slug">) => `Art Gallery: ${piece.title} (${piece.slug})`;
