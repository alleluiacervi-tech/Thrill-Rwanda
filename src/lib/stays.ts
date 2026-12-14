/**
 * Hotels are arranged by the desk. Until stays are listed, every link that
 * would open the empty hotels page opens the request form on its stay option.
 */
export const STAY_REQUEST_HREF = "/enquire?service=STAY";
export const STAY_REQUEST_LABEL = "Accommodation help";

export function stayLink<T extends { href: string; label: string }>(item: T, hasStays: boolean): T {
  return item.href === "/hotels" && !hasStays
    ? { ...item, href: STAY_REQUEST_HREF, label: STAY_REQUEST_LABEL }
    : item;
}
