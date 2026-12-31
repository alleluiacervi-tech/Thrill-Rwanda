import { describe, expect, it } from "vitest";
import { ART_KINDS, artSlug, artSubject, isArtStatus, kindLabel } from "@/lib/art";

describe("art gallery", () => {
  it("makes a readable address that stays apart from a piece of the same name", () => {
    expect(artSlug("Imigongo panel, Nyakarambi", "3f2a9c1e-0000-4000-8000-000000000000")).toBe("imigongo-panel-nyakarambi-3f2a9c");
    expect(artSlug("Imigongo panel, Nyakarambi", "77777777-0000-4000-8000-000000000000")).not.toContain("3f2a9c");
    expect(artSlug("Été à Huye", "abcdef12-0000-4000-8000-000000000000")).toBe("ete-a-huye-abcdef");
    expect(artSlug("!!!", "abcdef12-0000-4000-8000-000000000000")).toBe("piece-abcdef");
  });

  it("keeps a long name to a sensible address", () => {
    expect(artSlug("a ".repeat(80), "abcdef12-0000-4000-8000-000000000000").length).toBeLessThanOrEqual(67);
  });

  it("offers imigongo and imitako, and names an unknown kind plainly", () => {
    expect(ART_KINDS.map((k) => k.id)).toEqual(expect.arrayContaining(["imigongo", "imitako"]));
    expect(kindLabel("nonsense")).toBe("Art");
  });

  it("accepts only the three statuses", () => {
    expect(isArtStatus("SOLD")).toBe(true);
    expect(isArtStatus("toString")).toBe(false);
  });

  it("tells the desk which piece was asked about", () => {
    expect(artSubject({ title: "Agaseke", slug: "agaseke-abc123" })).toBe("Art Gallery: Agaseke (agaseke-abc123)");
  });
});
