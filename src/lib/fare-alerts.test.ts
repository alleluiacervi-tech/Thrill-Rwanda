import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/notification-worker", () => ({ sendOutboxEmail: vi.fn() }));
vi.mock("@/lib/fare-board", () => ({ getFareBoard: vi.fn() }));
vi.mock("@/lib/settings", () => ({ getSite: vi.fn() }));

import { alertDecision } from "@/lib/fare-alerts";

const now = new Date("2026-12-21T07:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);

describe("alertDecision", () => {
  it("only records the first fare after confirming", () => {
    expect(alertDecision({ lastFareMinor: null, lastCurrency: null, lastSentAt: null }, { minor: 500000, currency: "RWF" }, now)).toBe("baseline");
  });
  it("re-baselines when the currency changes", () => {
    expect(alertDecision({ lastFareMinor: 40000, lastCurrency: "USD", lastSentAt: null }, { minor: 500000, currency: "RWF" }, now)).toBe("baseline");
  });
  it("writes on a drop of 5% or more", () => {
    expect(alertDecision({ lastFareMinor: 500000, lastCurrency: "RWF", lastSentAt: daysAgo(10) }, { minor: 475000, currency: "RWF" }, now)).toBe("send");
  });
  it("stays quiet on small drops and rises", () => {
    expect(alertDecision({ lastFareMinor: 500000, lastCurrency: "RWF", lastSentAt: null }, { minor: 480000, currency: "RWF" }, now)).toBe("skip");
    expect(alertDecision({ lastFareMinor: 500000, lastCurrency: "RWF", lastSentAt: null }, { minor: 600000, currency: "RWF" }, now)).toBe("skip");
  });
  it("waits three days between emails", () => {
    expect(alertDecision({ lastFareMinor: 500000, lastCurrency: "RWF", lastSentAt: daysAgo(1) }, { minor: 400000, currency: "RWF" }, now)).toBe("skip");
  });
});
