/**
 * How much film a connection can take.
 *
 * "off" is a poster only: data saver, or a 2G link. "light" is a 3G link: a
 * small cut where one exists, else the poster. "sd" skips 1080p when
 * the downlink is under 5 Mbps. "full" is a fast link, or a browser that does
 * not report a connection (Safari), which still avoids preloading off screen.
 */

export type LinkBudget = "off" | "light" | "sd" | "full";

type NetInfo = {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

function connection() {
  return (navigator as Navigator & { connection?: NetInfo }).connection;
}

export function linkBudget(): LinkBudget {
  const c = connection();
  if (!c) return "full";
  if (c.saveData) return "off";
  if (c.effectiveType === "slow-2g" || c.effectiveType === "2g") return "off";
  if (c.effectiveType === "3g") return "light";
  if (typeof c.downlink === "number" && c.downlink > 0 && c.downlink < 5) return "sd";
  return "full";
}

export function subscribeLink(onChange: () => void) {
  const c = connection();
  c?.addEventListener?.("change", onChange);
  return () => c?.removeEventListener?.("change", onChange);
}
