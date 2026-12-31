import { afterEach, describe, expect, it, vi } from "vitest";
import { linkBudget } from "@/lib/link-budget";

const on = (connection?: object) => {
  vi.stubGlobal("navigator", { connection });
  return linkBudget();
};

describe("how much film a connection can take", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the still on 2G and with data saver, whatever the speed", () => {
    expect(on({ effectiveType: "slow-2g" })).toBe("off");
    expect(on({ effectiveType: "2g" })).toBe("off");
    expect(on({ effectiveType: "3g", saveData: true })).toBe("off");
    expect(on({ effectiveType: "4g", downlink: 10, saveData: true })).toBe("off");
  });

  it("gives 3G the small cut", () => {
    expect(on({ effectiveType: "3g", downlink: 1.3 })).toBe("light");
  });

  it("steps up on 4G, and trusts a browser that reports nothing", () => {
    expect(on({ effectiveType: "4g", downlink: 3 })).toBe("sd");
    expect(on({ effectiveType: "4g", downlink: 10 })).toBe("full");
    expect(on(undefined)).toBe("full");
  });
});
