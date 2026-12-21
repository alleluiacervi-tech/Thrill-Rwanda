import { describe, expect, it } from "vitest";
import type { CatalogueTour } from "@/lib/catalogue";
import { groupTourVersions } from "@/lib/tour-versions";

const t = (slug: string, name: string, priceMinor: number, series: string | null, tier: string | null) =>
  ({ slug, name, priceMinor, series, tier }) as CatalogueTour;

describe("groupTourVersions", () => {
  it("puts styles of one trip on one card, cheapest first, keeping list order", () => {
    const list = [
      t("gte-premium", "Gorilla Trek Escape", 590000, "gte", "Premium"),
      t("akagera", "Akagera Big Five Safari", 89000, null, null),
      t("gte-comfort", "Gorilla Trek Escape", 245000, "gte", "Comfort"),
      t("golden", "Gorillas and Golden Monkeys", 295000, "gte", "Comfort"),
    ];
    const grouped = groupTourVersions(list);
    expect(grouped.map((g) => g.slug)).toEqual(["gte-comfort", "akagera", "golden"]);
    expect(grouped[0].versions.map((v) => v.tier)).toEqual(["Comfort", "Premium"]);
    expect(grouped[1].versions).toEqual([]);
  });
});
