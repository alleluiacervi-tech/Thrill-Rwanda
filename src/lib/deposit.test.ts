import { describe, expect, it } from "vitest";
import { DEFAULT_DEPOSIT_PERCENT, depositMinor, effectiveInstalments, instalmentPart, nextCharge, paymentSchedule, quotedDepositPercent, quotedInstalments } from "@/lib/deposit";

/**
 * What a customer is charged, and when. A mistake here is money, so these
 * cover the edges: rounding, the 100% case, and part-paid bookings.
 */

const KSH = (shillings: number) => shillings * 100;

describe("depositMinor", () => {
  it("takes the percentage of the total", () => {
    expect(depositMinor(KSH(84_000), 30)).toBe(KSH(25_200));
  });

  it("rounds up to a whole shilling, never leaving stray cents", () => {
    // 30% of 1,001 is 300.30 shillings.
    const deposit = depositMinor(KSH(1_001), 30);
    expect(deposit).toBe(KSH(301));
    expect(deposit % 100).toBe(0);
  });

  it("charges the full total at 100%", () => {
    expect(depositMinor(KSH(84_000), 100)).toBe(KSH(84_000));
  });

  it("never exceeds the total, however the rounding falls", () => {
    expect(depositMinor(KSH(10), 99)).toBeLessThanOrEqual(KSH(10));
  });

  it("asks for at least one shilling", () => {
    expect(depositMinor(KSH(5), 1)).toBeGreaterThanOrEqual(100);
  });
});

describe("nextCharge", () => {
  it("asks for the deposit first", () => {
    expect(nextCharge(KSH(84_000), 0, 30)).toEqual({ amountMinor: KSH(25_200), kind: "deposit" });
  });

  it("asks for the balance once a deposit is paid", () => {
    expect(nextCharge(KSH(84_000), KSH(25_200), 30)).toEqual({
      amountMinor: KSH(58_800),
      kind: "balance",
    });
  });

  it("calls it a full payment when the deposit is the whole total", () => {
    expect(nextCharge(KSH(84_000), 0, 100)).toEqual({ amountMinor: KSH(84_000), kind: "full" });
  });

  it("asks for nothing once the total is covered", () => {
    expect(nextCharge(KSH(84_000), KSH(84_000), 30).amountMinor).toBe(0);
  });

  it("never asks for a negative amount after an overpayment", () => {
    expect(nextCharge(KSH(84_000), KSH(90_000), 30).amountMinor).toBe(0);
  });
});

describe("quotedDepositPercent", () => {
  it("honours the percentage saved on the booking", () => {
    expect(quotedDepositPercent({ depositPercent: 50 }, 30)).toBe(50);
  });

  it("falls back for bookings made before the setting existed", () => {
    expect(quotedDepositPercent({}, 30)).toBe(30);
    expect(quotedDepositPercent(null, 30)).toBe(30);
  });

  it("ignores nonsense in the saved details", () => {
    for (const bad of [0, -5, 101, "30", null, undefined, {}]) {
      expect(quotedDepositPercent({ depositPercent: bad }, DEFAULT_DEPOSIT_PERCENT)).toBe(
        DEFAULT_DEPOSIT_PERCENT,
      );
    }
  });
});

describe("instalments", () => {
  it("splits the balance into equal whole-franc parts after the deposit", () => {
    // 300,000 total, 20% deposit = 60,000; 240,000 left in 3 parts.
    expect(nextCharge(300_000, 60_000, 20, "RWF", 3)).toEqual({ amountMinor: 80_000, kind: "instalment" });
    expect(nextCharge(300_000, 140_000, 20, "RWF", 3)).toEqual({ amountMinor: 80_000, kind: "instalment" });
    expect(nextCharge(300_000, 220_000, 20, "RWF", 3)).toEqual({ amountMinor: 80_000, kind: "balance" });
  });

  it("never asks for more than is left", () => {
    expect(nextCharge(300_000, 250_000, 20, "RWF", 3)).toEqual({ amountMinor: 50_000, kind: "balance" });
  });

  it("charges the whole balance when there is no plan", () => {
    expect(nextCharge(300_000, 60_000, 20, "RWF")).toEqual({ amountMinor: 240_000, kind: "balance" });
  });

  it("splits dollar balances into whole dollars", () => {
    // $1,000.00 total, 20% = $200; $800 in 3 parts = $266.67, rounded up to $267.
    expect(instalmentPart(100_000, 20_000, 3, "USD")).toBe(26_700);
  });

  it("schedules the last payment 14 days before travel and adds up to the total", () => {
    const plan = paymentSchedule({ totalMinor: 300_000, percent: 20, currency: "RWF", instalments: 3, startDate: "2027-06-15", today: "2027-01-10" });
    expect(plan).toHaveLength(4);
    expect(plan.at(-1)?.due).toBe("2027-06-01");
    expect(plan.reduce((sum, p) => sum + p.amountMinor, 0)).toBe(300_000);
  });

  it("cuts the plan when travel is too close to spread payments", () => {
    expect(effectiveInstalments(3, "2027-06-15", "2027-01-10")).toBe(3);
    expect(effectiveInstalments(3, "2027-03-20", "2027-01-10")).toBe(0);
    expect(effectiveInstalments(3, "2027-04-15", "2027-01-10")).toBe(2);
  });

  it("reads the saved instalment count, refusing nonsense", () => {
    expect(quotedInstalments({ instalments: 3 })).toBe(3);
    expect(quotedInstalments({ instalments: 9 })).toBe(0);
    expect(quotedInstalments(null)).toBe(0);
  });
});
