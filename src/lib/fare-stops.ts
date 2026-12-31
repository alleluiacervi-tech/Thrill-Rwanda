/**
 * How the `stops` stored on a fare check may be worded.
 *
 * Every fare source counts flight numbers, not landings: 0 means one flight
 * number from Kigali to the destination. Such a flight can still land on the
 * way, and nothing we store says whether it does. So a stored 0 is a
 * "direct" flight and is never called "nonstop".
 */

/** Shown wherever a page says "direct", so the word is not read as "nonstop". */
export const DIRECT_NOTE =
  "Direct means one flight number from Kigali. A direct flight can still land on the way, and our fare data does not record whether it does.";

/** "direct", "1 stop", "2 stops", or "connecting" when the source gave no count (-1). */
export function fareStopsLabel(stops: number) {
  if (stops === 0) return "direct";
  if (stops < 0) return "connecting";
  return stops === 1 ? "1 stop" : `${stops} stops`;
}

/** The same label, capitalised for a table cell. */
export function fareStopsCell(stops: number) {
  const label = fareStopsLabel(stops);
  return label.charAt(0).toUpperCase() + label.slice(1);
}
