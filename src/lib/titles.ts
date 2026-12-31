/**
 * Title formulas. A section page is `{section} · {business name}` via the
 * root layout template. The homepage is the one page that does not use it.
 * Do not put a licence, TIN, price or review into a title.
 */

export function homeTitle(businessName: string) {
  return `${businessName} — Rwanda trips & air tickets`;
}

export function sectionTitle(section: string, businessName: string) {
  return `${section} · ${businessName}`;
}
