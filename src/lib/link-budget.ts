/**
 * How much film a connection can take.
 *
 * "off" is a poster only: data saver, or a 2G/3G link. "sd" skips 1080p when
 * the downlink is under 5 Mbps. "full" is a fast link, or a browser that does
 * not report a connection (Safari), which still avoids preloading off screen.
 */

export type LinkBudget = "off" | "sd" | "full";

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
  if (c.effectiveType === "slow-2g" || c.effectiveType === "2g" || c.effectiveType === "3g") return "off";
  if (typeof c.downlink === "number" && c.downlink > 0 && c.downlink < 5) return "sd";
  return "full";
}

export function subscribeLink(onChange: () => void) {
  const c = connection();
  c?.addEventListener?.("change", onChange);
  return () => c?.removeEventListener?.("change", onChange);
}
