import { describe, expect, it } from "vitest";
import { imageUrls } from "@/lib/listing-schemas";

describe("imageUrls", () => {
  it("keeps uploads, https links and the site's own photographs when a listing is saved", () => {
    const kept = ["/api/uploads/a.jpg", "https://example.com/b.jpg", "/media/photos/film-lions-akagera.jpg", "/media/photos/volcanoes-trek.jpeg"];
    expect(imageUrls(kept.join("\n"))).toEqual(kept);
  });

  it("drops anything else", () => {
    expect(imageUrls("/media/photos/../secret.jpg\n/media/other/x.jpg\n/admin\njavascript:alert(1)\nhttp://example.com/a.jpg")).toEqual([]);
  });
});
