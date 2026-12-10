import { describe, expect, it } from "vitest";
import { FACTS, validFact } from "./facts";
import { guideBySlug } from "./guides";
import { parks } from "./national-parks";

describe("national park pages", () => {
  it("take every fee from the facts registry", () => {
    for (const park of parks) {
      for (const fee of park.fees ?? []) {
        const found = FACTS.find((f) => f.key === fee.key);
        expect(found && validFact(found), `${park.id}: ${fee.key}`).toBe(true);
        expect(["USD", "RWF"], `${park.id}: ${fee.key}`).toContain(found!.unit);
      }
      // A park that prints fees links the guide that gives every rate and its source.
      if (park.fees?.length) expect(park.feesGuide, park.id).toBeDefined();
    }
  });

  it("link only to guides that exist", () => {
    for (const park of parks) {
      const hrefs = [...park.links.map((link) => link.href), ...(park.feesGuide ? [park.feesGuide.href] : [])];
      for (const href of hrefs.filter((h) => h.startsWith("/guides/"))) {
        expect(guideBySlug(href.slice("/guides/".length)), `${park.id}: ${href}`).toBeDefined();
      }
    }
  });

  it("state the canopy walkway as the registry does", () => {
    const length = FACTS.find((f) => f.key === "canopy-walkway-length")!;
    const height = FACTS.find((f) => f.key === "canopy-walkway-height")!;
    const walk = parks.find((park) => park.id === "nyungwe")!.facts.find((item) => item.label === "Signature walk")!;
    expect(walk.value).toContain(`${length.value} m long`);
    expect(walk.value).toContain(`${height.value} m high`);
  });
});
