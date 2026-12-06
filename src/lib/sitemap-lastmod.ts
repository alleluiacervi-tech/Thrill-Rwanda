/** A sitemap lastmod only when the row stores an updatedAt. Never "now". */
export function lastModifiedFrom(updatedAt: Date | null | undefined): Date | undefined {
  if (!(updatedAt instanceof Date) || Number.isNaN(updatedAt.getTime())) return undefined;
  return updatedAt;
}
