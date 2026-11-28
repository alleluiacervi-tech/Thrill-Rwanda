/**
 * Where the public flights board gets its prices. The admin picks one in
 * Admin → Fares; the keys stay in the server environment. Pure: safe to use
 * from the admin page and the tests.
 */
import { duffelAvailability } from "@/lib/duffel/config";

export const FARE_SOURCES = ["off", "manual", "fxport", "travelpayouts", "duffel", "skyscanner"] as const;
export type FareSource = (typeof FARE_SOURCES)[number];

export const isFareSource = (value: unknown): value is FareSource => FARE_SOURCES.includes(value as FareSource);

export const FARE_SOURCE_LABEL: Record<FareSource, string> = {
  off: "Off",
  manual: "Our desk only",
  fxport: "FX-Port",
  travelpayouts: "Travelpayouts",
  duffel: "Duffel",
  skyscanner: "Skyscanner",
};

export type SourceReadiness = { ok: true } | { ok: false; reason: string };

/** Whether a source can run on this server, and if not, what is missing, in words the admin can act on. */
export function sourceReadiness(source: FareSource, env: Record<string, string | undefined> = process.env): SourceReadiness {
  if (source === "off" || source === "manual") return { ok: true };
  if (source === "fxport") {
    // Mirrors src/lib/fxport/config.ts, which is server-only: a live key, and no selector saying otherwise.
    const key = env.FXPORT_API_KEY?.trim() ?? "";
    const environment = env.FXPORT_ENVIRONMENT?.trim();
    if (!key) return { ok: false, reason: "Needs FXPORT_API_KEY in the server settings." };
    if (!key.startsWith("fxp_live_") || (environment && environment !== "production" && environment !== "live")) {
      return { ok: false, reason: "The FX-Port key is a sandbox key. Sandbox fares are never shown publicly." };
    }
    return { ok: true };
  }
  if (source === "travelpayouts") {
    return env.TRAVELPAYOUTS_TOKEN?.trim()
      ? { ok: true }
      : { ok: false, reason: "Needs TRAVELPAYOUTS_TOKEN in the server settings (Travelpayouts dashboard, API token)." };
  }
  if (source === "skyscanner") {
    return env.SKYSCANNER_API_KEY?.trim()
      ? { ok: true }
      : { ok: false, reason: "Needs SKYSCANNER_API_KEY in the server settings, from the Skyscanner partner programme." };
  }
  const duffel = duffelAvailability(env);
  if (!duffel.ok) {
    return duffel.reason === "missing"
      ? { ok: false, reason: "Needs a live DUFFEL_ACCESS_TOKEN in the server settings." }
      : { ok: false, reason: "A live Duffel token is set; it also needs DUFFEL_ALLOW_LIVE=true." };
  }
  // Duffel's sandbox invents its fares: never on a public page.
  if (duffel.config.mode !== "live") return { ok: false, reason: "The Duffel token is a test token. Test fares are never shown publicly." };
  return { ok: true };
}
