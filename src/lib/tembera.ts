/**
 * Tembera i Wacu is three products: a 3-day, a 5-day and a 10-day trip,
 * each with one fixed price per person and set group departure dates. It is
 * sold to Rwandan citizens and East African residents; visitors from abroad
 * are pointed to the private tours, whose prices carry visitor park fees.
 *
 * The rules live here so the form, the server actions, the listing status
 * and the public page agree.
 */
export const TEMBERA_LENGTHS = [3, 5, 10] as const;
export type TemberaLength = (typeof TEMBERA_LENGTHS)[number];

export const isTemberaLength = (days: number): days is TemberaLength =>
  (TEMBERA_LENGTHS as readonly number[]).includes(days);

export const TEMBERA_WHO = "Rwandan citizens and East African residents";

/** A Tembera trip has one price: these per-person extras are always cleared. */
export const TEMBERA_SINGLE_PRICE = {
  priceResidentMinor: null,
  priceNonResidentMinor: null,
  priceChildMinor: null,
  singleSupplementMinor: null,
} as const;

export const lengthRule = `Tembera i Wacu trips are ${TEMBERA_LENGTHS.slice(0, -1).join(", ")} or ${TEMBERA_LENGTHS.at(-1)} days.`;
