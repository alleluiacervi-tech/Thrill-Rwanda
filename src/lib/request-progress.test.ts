import { describe, expect, it } from "vitest";
import { requestProgress } from "@/lib/request-progress";

describe("requestProgress", () => {
  it("walks the desk's statuses in order", () => {
    const steps = (["NEW", "CONTACTED", "QUOTE_SENT", "AWAITING_PAYMENT", "PARTNER_PROCESSING", "CONFIRMED", "COMPLETED"] as const).map((s) => {
      const p = requestProgress(s);
      return p.closed ? -1 : p.step;
    });
    expect(steps).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("tells the client when it is their turn", () => {
    const p = requestProgress("NEEDS_INFORMATION");
    expect(p.closed).toBe(false);
    if (!p.closed) {
      expect(p.waitingOnYou).toBe(true);
      expect(p.label).toBe("Waiting for you");
    }
  });

  it("closes cancelled, refunded and lost requests", () => {
    for (const s of ["CANCELLED", "REFUNDED", "LOST"] as const) expect(requestProgress(s).closed).toBe(true);
  });
});
