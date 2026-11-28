import "server-only";

export function fxportConfig() {
  const key = process.env.FXPORT_API_KEY?.trim();
  if (!key) return { ok: false, message: "Not configured" } as const;
  const environment = process.env.FXPORT_ENVIRONMENT?.trim();
  const keyMode = key.startsWith("fxp_test_") ? "sandbox" : key.startsWith("fxp_live_") ? "live" : null;
  const mode = environment === "production" ? "live" : environment || keyMode;
  if (!keyMode || mode !== keyMode) {
    return { ok: false, message: "Authentication failed: key and environment do not match" } as const;
  }
  return { ok: true, key, mode } as const;
}
export type FxportConfig = Extract<ReturnType<typeof fxportConfig>, { ok: true }>;
export const selectedFlightProvider = () => process.env.FLIGHT_PROVIDER?.trim().toLowerCase() || "fxport";
export const productionBookingEnabled = () => process.env.FLIGHT_BOOKING_ENABLED === "true";

export function fxportCommission(currency: string, fareMinor: number, factor: number) {
  const type = process.env.FLIGHT_COMMISSION_TYPE || "percentage";
  const value = Number(type === "fixed" ? process.env.FLIGHT_COMMISSION_FIXED_AMOUNT || 0 : process.env.FLIGHT_COMMISSION_PERCENT || 5);
  if (!Number.isFinite(value) || value < 0 || (type !== "fixed" && type !== "percentage")) return null;
  const fee = Math.ceil(type === "fixed" ? value * factor : fareMinor * value / 100);
  return /^[A-Z]{3}$/.test(currency) && Number.isSafeInteger(fee) ? fee : null;
}
